
from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    ConfigDict,
    model_validator,
)


class ProfileResponse(BaseModel):
    id: str
    name: str
    email: EmailStr
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None

    @model_validator(mode="before")
    @classmethod
    def normalize_name(cls, values):
        if isinstance(values, dict) and isinstance(values.get("name"), str):
            values = values.copy()
            values["name"] = values["name"].strip()

        return values

    @model_validator(mode="after")
    def validate_update(self):
        if self.name is None and self.email is None:
            raise ValueError(
                "Informe pelo menos um campo para atualizar."
            )

        if self.name is not None and not self.name:
            raise ValueError("O nome não pode ficar vazio.")

        return self


class PasswordUpdate(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class WorkspaceReset(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)


class PreferencesUpdate(BaseModel):
    notifications: bool
    email_notifications: bool
    compact_mode: bool
    confirm_actions: bool


class PreferencesResponse(BaseModel):
    notifications: bool
    email_notifications: bool
    compact_mode: bool
    confirm_actions: bool

    model_config = ConfigDict(from_attributes=True)
