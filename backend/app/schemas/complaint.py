from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ComplaintCategory(str, Enum):
    pension = "pension"
    healthcare = "healthcare"
    public_services = "publicServices"
    other = "other"


class ComplaintCreate(BaseModel):
    category: ComplaintCategory
    description: str = Field(min_length=1, max_length=1000)

    @field_validator("description")
    @classmethod
    def trim_and_reject_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Description cannot be blank")
        return cleaned


class ComplaintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    category: ComplaintCategory
    description: str
    status: str
    createdAt: datetime
    updatedAt: datetime
