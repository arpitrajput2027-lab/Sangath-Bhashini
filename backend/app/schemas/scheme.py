from pydantic import BaseModel, ConfigDict


class LocalizedText(BaseModel):
    en: str
    hi: str


class SchemeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: LocalizedText
    region: LocalizedText
    department: LocalizedText
    summary: LocalizedText
    eligibility: LocalizedText
    benefit: LocalizedText
    documents: LocalizedText
    application: LocalizedText
    sourceName: str
    sourceUrl: str
    lastVerifiedAt: str
