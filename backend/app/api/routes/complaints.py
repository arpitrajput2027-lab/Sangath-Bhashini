from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.complaint import Complaint
from app.schemas.complaint import ComplaintCreate, ComplaintResponse

router = APIRouter(prefix="/complaints", tags=["complaints"])


def _to_response(record: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        id=record.id,
        category=record.category,
        description=record.description,
        status=record.status,
        createdAt=record.created_at,
        updatedAt=record.updated_at or record.created_at,
    )


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: ComplaintCreate,
    session: Session = Depends(get_db),
) -> ComplaintResponse:
    record = Complaint(
        id=f"SGT-CMP-{uuid4().hex[:24].upper()}",
        category=payload.category.value,
        description=payload.description,
        status="demo_received",
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return _to_response(record)


@router.get("/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(
    complaint_id: str,
    session: Session = Depends(get_db),
) -> ComplaintResponse:
    record = session.get(Complaint, complaint_id.strip().upper())
    if record is None:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return _to_response(record)
