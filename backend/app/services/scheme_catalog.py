from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.scheme import Scheme
from app.models.scheme_detail import SchemeDetail

VERIFIED_AT = datetime(2026, 12, 19, tzinfo=timezone.utc)

SEED_SCHEMES = [
    {
        "scheme": {
            "id": "ignoaps-central",
            "name": "Indira Gandhi National Old Age Pension Scheme (IGNOAPS)",
            "category": "Pension",
            "summary": "A social security pension scheme for older adults from Below Poverty Line (BPL) households.",
            "official_url": "https://www.myscheme.gov.in/search/ministry/Ministry%20Of%20Rural%20Development",
            "last_verified_at": VERIFIED_AT,
        },
        "detail": {
            "title_hi": "इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना (IGNOAPS)",
            "region_en": "Central Government",
            "region_hi": "केंद्र सरकार",
            "department_en": "Ministry of Rural Development",
            "department_hi": "ग्रामीण विकास मंत्रालय",
            "summary_hi": "गरीबी रेखा से नीचे (BPL) परिवारों के वरिष्ठ नागरिकों के लिए सामाजिक सुरक्षा पेंशन योजना।",
            "eligibility_en": "The myScheme listing says applicants must be 60 years or older and belong to a BPL household.",
            "eligibility_hi": "myScheme की सूची के अनुसार आवेदक की आयु 60 वर्ष या उससे अधिक हो और वे BPL परिवार से हों।",
            "benefit_en": "The myScheme listing states ₹200 per month for ages 60–79 and ₹500 per month from age 80. State or Union Territory contributions may affect the total pension.",
            "benefit_hi": "myScheme की सूची में 60–79 वर्ष के लिए ₹200 प्रति माह और 80 वर्ष या उससे अधिक आयु के लिए ₹500 प्रति माह बताया गया है। राज्य या केंद्र शासित प्रदेश का योगदान कुल पेंशन बदल सकता है।",
            "documents_en": "The listing does not provide a complete document checklist. Confirm required documents with the official source or local authority.",
            "documents_hi": "सूची में दस्तावेज़ों की पूरी जानकारी नहीं है। ज़रूरी दस्तावेज़ों की पुष्टि आधिकारिक स्रोत या स्थानीय कार्यालय से करें।",
            "application_en": "Open the official listing to check the current application route for your area. Sangath does not submit applications.",
            "application_hi": "अपने क्षेत्र में आवेदन का मौजूदा तरीका जानने के लिए आधिकारिक सूची खोलें। Sangath आवेदन जमा नहीं करता।",
            "source_name": "myScheme · Ministry of Rural Development",
        },
    },
    {
        "scheme": {
            "id": "ignoaps-maharashtra",
            "name": "Indira Gandhi National Old Age Pension Scheme (Maharashtra)",
            "category": "Pension",
            "summary": "Maharashtra's listing describes monthly pension support for eligible older adults from BPL households.",
            "official_url": "https://www.myscheme.gov.in/search/state/Maharashtra",
            "last_verified_at": VERIFIED_AT,
        },
        "detail": {
            "title_hi": "इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना (महाराष्ट्र)",
            "region_en": "Maharashtra",
            "region_hi": "महाराष्ट्र",
            "department_en": "Social Justice & Special Assistance Department, Government of Maharashtra",
            "department_hi": "सामाजिक न्याय एवं विशेष सहायता विभाग, महाराष्ट्र सरकार",
            "summary_hi": "महाराष्ट्र की सूची में पात्र BPL परिवारों के वरिष्ठ नागरिकों के लिए मासिक पेंशन सहायता बताई गई है।",
            "eligibility_en": "The myScheme Maharashtra listing says applicants must be 65 years or older and from a BPL household.",
            "eligibility_hi": "myScheme महाराष्ट्र सूची के अनुसार आवेदक की आयु 65 वर्ष या उससे अधिक हो और वे BPL परिवार से हों।",
            "benefit_en": "The myScheme Maharashtra listing states ₹600 per month. Confirm the current payable amount with the official source.",
            "benefit_hi": "myScheme महाराष्ट्र सूची में ₹600 प्रति माह बताया गया है। अभी मिलने वाली राशि की पुष्टि आधिकारिक स्रोत से करें।",
            "documents_en": "The listing does not provide a complete document checklist. Confirm required documents with the official source or local authority.",
            "documents_hi": "सूची में दस्तावेज़ों की पूरी जानकारी नहीं है। ज़रूरी दस्तावेज़ों की पुष्टि आधिकारिक स्रोत या स्थानीय कार्यालय से करें।",
            "application_en": "Open the official listing to check the current application route for Maharashtra. Sangath does not submit applications.",
            "application_hi": "महाराष्ट्र में आवेदन का मौजूदा तरीका जानने के लिए आधिकारिक सूची खोलें। Sangath आवेदन जमा नहीं करता।",
            "source_name": "myScheme · Maharashtra",
        },
    },
]


def seed_scheme_catalog(session: Session) -> None:
    """Insert missing starter records without overwriting local edits."""
    changed = False
    for item in SEED_SCHEMES:
        scheme_values = item["scheme"]
        detail_values = item["detail"]
        scheme = session.get(Scheme, scheme_values["id"])
        if scheme is None:
            scheme = Scheme(**scheme_values)
            session.add(scheme)
            changed = True
        if session.get(SchemeDetail, scheme_values["id"]) is None:
            session.add(SchemeDetail(scheme_id=scheme_values["id"], **detail_values))
            changed = True
    if changed:
        session.commit()
