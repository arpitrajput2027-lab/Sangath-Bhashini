from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class SchemeDetail(Base):
    """Localized scheme information kept separately from the original scheme table."""

    __tablename__ = "scheme_details"

    scheme_id: Mapped[str] = mapped_column(
        String(80), ForeignKey("schemes.id", ondelete="CASCADE"), primary_key=True
    )
    title_hi: Mapped[str] = mapped_column(String(180), nullable=False)
    region_en: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    region_hi: Mapped[str] = mapped_column(String(100), nullable=False)
    department_en: Mapped[str] = mapped_column(String(180), nullable=False)
    department_hi: Mapped[str] = mapped_column(String(180), nullable=False)
    summary_hi: Mapped[str] = mapped_column(Text, nullable=False)
    eligibility_en: Mapped[str] = mapped_column(Text, nullable=False)
    eligibility_hi: Mapped[str] = mapped_column(Text, nullable=False)
    benefit_en: Mapped[str] = mapped_column(Text, nullable=False)
    benefit_hi: Mapped[str] = mapped_column(Text, nullable=False)
    documents_en: Mapped[str] = mapped_column(Text, nullable=False)
    documents_hi: Mapped[str] = mapped_column(Text, nullable=False)
    application_en: Mapped[str] = mapped_column(Text, nullable=False)
    application_hi: Mapped[str] = mapped_column(Text, nullable=False)
    source_name: Mapped[str] = mapped_column(String(180), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
