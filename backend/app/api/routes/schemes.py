from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.scheme import Scheme
from app.models.scheme_detail import SchemeDetail
from app.schemas.scheme import LocalizedText, SchemeResponse

router = APIRouter(prefix="/schemes", tags=["schemes"])


def _serialize(scheme: Scheme, detail: SchemeDetail) -> SchemeResponse:
    verified_at = scheme.last_verified_at
    return SchemeResponse(
        id=scheme.id,
        title=LocalizedText(en=scheme.name, hi=detail.title_hi),
        region=LocalizedText(en=detail.region_en, hi=detail.region_hi),
        department=LocalizedText(en=detail.department_en, hi=detail.department_hi),
        summary=LocalizedText(en=scheme.summary, hi=detail.summary_hi),
        eligibility=LocalizedText(en=detail.eligibility_en, hi=detail.eligibility_hi),
        benefit=LocalizedText(en=detail.benefit_en, hi=detail.benefit_hi),
        documents=LocalizedText(en=detail.documents_en, hi=detail.documents_hi),
        application=LocalizedText(en=detail.application_en, hi=detail.application_hi),
        sourceName=detail.source_name,
        sourceUrl=scheme.official_url,
        lastVerifiedAt=verified_at.isoformat() if verified_at else "",
    )


def _statement(search: str | None, region: str | None):
    statement = select(Scheme, SchemeDetail).join(
        SchemeDetail, SchemeDetail.scheme_id == Scheme.id
    )
    if search:
        pattern = f"%{search.strip()}%"
        statement = statement.where(
            or_(
                Scheme.name.ilike(pattern),
                Scheme.summary.ilike(pattern),
                Scheme.category.ilike(pattern),
                SchemeDetail.title_hi.ilike(pattern),
                SchemeDetail.region_en.ilike(pattern),
                SchemeDetail.region_hi.ilike(pattern),
                SchemeDetail.department_en.ilike(pattern),
                SchemeDetail.department_hi.ilike(pattern),
                SchemeDetail.summary_hi.ilike(pattern),
                SchemeDetail.eligibility_en.ilike(pattern),
                SchemeDetail.eligibility_hi.ilike(pattern),
            )
        )
    if region:
        region_pattern = f"%{region.strip()}%"
        statement = statement.where(
            or_(
                SchemeDetail.region_en.ilike(region_pattern),
                SchemeDetail.region_hi.ilike(region_pattern),
            )
        )
    return statement


@router.get("", response_model=list[SchemeResponse])
def list_schemes(
    q: str | None = Query(default=None, max_length=120),
    region: str | None = Query(default=None, max_length=100),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    session: Session = Depends(get_db),
) -> list[SchemeResponse]:
    rows = session.execute(
        _statement(q, region).order_by(Scheme.name).offset(offset).limit(limit)
    ).all()
    return [_serialize(scheme, detail) for scheme, detail in rows]


@router.get("/{scheme_id}", response_model=SchemeResponse)
def get_scheme(scheme_id: str, session: Session = Depends(get_db)) -> SchemeResponse:
    row = session.execute(
        select(Scheme, SchemeDetail)
        .join(SchemeDetail, SchemeDetail.scheme_id == Scheme.id)
        .where(Scheme.id == scheme_id)
    ).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Scheme not found")
    return _serialize(*row)
