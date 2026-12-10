import json
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field, JsonValue
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.wellness import WellnessRecord, WellnessState

router = APIRouter(prefix="/wellness", tags=["Wellness"])
Area = Literal["training", "nutrition"]
Value = dict[str, JsonValue] | float | None
MAX_RECORD_BYTES = 900_000
MAX_PAGE_BYTES = 2_500_000


class RecordChange(BaseModel):
    key: str = Field(min_length=1, max_length=220)
    expected: int = Field(ge=0)
    value: Value


class RecordBatch(BaseModel):
    generation: int = Field(ge=0)
    changes: list[RecordChange] = Field(min_length=1, max_length=50)


def payload_size(value: Value) -> int:
    return len(json.dumps(value, ensure_ascii=False, allow_nan=False).encode())


def serialize(record: WellnessRecord) -> dict:
    return {
        "key": record.key,
        "revision": record.revision,
        "created": record.created_revision,
        "value": record.value,
    }


def area_records(user_id: UUID, area: Area):
    return select(WellnessRecord).where(
        WellnessRecord.user_id == user_id, WellnessRecord.area == area
    )


@router.get("/{account_id}/{area}")
def read_records(
    account_id: UUID,
    area: Area,
    response: Response,
    after: Annotated[int, Query(ge=0)] = 0,
    generation: Annotated[int, Query(ge=0)] = 0,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if account_id != user.id:
        raise HTTPException(404, "Registros não encontrados.")
    response.headers["Cache-Control"] = "private, no-store"
    state = db.get(WellnessState, user.id)
    current_generation = state.generation if state else 0
    high_water_mark = state.revision if state else 0
    if current_generation != generation:
        after = 0
    rows = db.scalars(
        area_records(user.id, area)
        .where(WellnessRecord.revision > after, WellnessRecord.revision <= high_water_mark)
        .order_by(WellnessRecord.revision)
        .limit(51)
    )
    records = []
    size = 0
    for record in rows:
        size += payload_size(record.value) + 512
        if len(records) == 50 or size > MAX_PAGE_BYTES:
            return {"generation": current_generation, "cursor": records[-1]["revision"], "more": True, "records": records}
        records.append(serialize(record))
    return {"generation": current_generation, "cursor": high_water_mark, "more": False, "records": records}


@router.patch("/{account_id}/{area}")
def write_records(
    account_id: UUID,
    area: Area,
    batch: RecordBatch,
    response: Response,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if account_id != user.id:
        raise HTTPException(404, "Registros não encontrados.")
    response.headers["Cache-Control"] = "private, no-store"
    keys = {change.key for change in batch.changes}
    if len(keys) != len(batch.changes):
        raise HTTPException(422, "Existem registros repetidos na atualização.")
    try:
        sizes = [payload_size(change.value) for change in batch.changes]
    except (ValueError, RecursionError) as error:
        raise HTTPException(422, "Há um registro inválido na atualização.") from error
    if max(sizes) > MAX_RECORD_BYTES or sum(sizes) > MAX_PAGE_BYTES:
        raise HTTPException(413, "O registro é grande demais. Tente usar uma foto menor.")
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    state = db.get(WellnessState, user.id)
    if (state.generation if state else 0) != batch.generation:
        raise HTTPException(409, "Os dados da conta foram restaurados em outro dispositivo.")
    current = {record.key: record for record in db.scalars(
        area_records(user.id, area).where(WellnessRecord.key.in_(keys))
    )}
    if any((current[change.key].revision if change.key in current else 0) != change.expected
           for change in batch.changes):
        raise HTTPException(409, "O registro foi atualizado em outro dispositivo.")
    if state is None:
        state = WellnessState(user_id=user.id, generation=0, revision=0)
        db.add(state)
    saved = []
    for change in batch.changes:
        state.revision += 1
        record = current.get(change.key)
        if record is None:
            record = WellnessRecord(user_id=user.id, area=area, key=change.key, created_revision=state.revision)
            db.add(record)
        record.revision = state.revision
        record.value = change.value
        saved.append({"key": record.key, "revision": record.revision, "created": record.created_revision})
    db.commit()
    return {"records": saved}
