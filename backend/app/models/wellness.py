from uuid import UUID

from sqlalchemy import JSON, ForeignKey, Index, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class WellnessState(Base):
    __tablename__ = "wellness_states"

    user_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    generation: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class WellnessRecord(Base):
    __tablename__ = "wellness_records"
    __table_args__ = (Index("ix_wellness_records_revision", "user_id", "area", "revision"),)

    user_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    area: Mapped[str] = mapped_column(String(16), primary_key=True)
    key: Mapped[str] = mapped_column(String(220), primary_key=True)
    revision: Mapped[int] = mapped_column(Integer, nullable=False)
    created_revision: Mapped[int] = mapped_column(Integer, nullable=False)
    value: Mapped[dict | float | None] = mapped_column(JSON(none_as_null=True), nullable=True)
