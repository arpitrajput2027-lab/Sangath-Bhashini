"""Local, request-scoped PII redaction before any external model call.

Raw values and their placeholder map stay in process memory for one request only.
Regex masking is best-effort and does not guarantee complete anonymity.
"""

from dataclasses import dataclass, field
import re
import secrets


@dataclass
class RedactionResult:
    text: str
    _reverse_map: dict[str, str] = field(default_factory=dict, repr=False)

    def restore(self, text: str) -> str:
        for token, original in self._reverse_map.items():
            text = text.replace(token, original)
        return text


_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("AADHAAR", re.compile(r"(?<!\d)(?:\d[ -]?){11}\d(?!\d)")),
    ("PAN", re.compile(r"(?i)\b[A-Z]{5}\d{4}[A-Z]\b")),
    ("EPIC", re.compile(r"(?i)\b[A-Z]{3}\d{7}\b")),
    ("EMAIL", re.compile(r"(?i)\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b")),
    ("PHONE", re.compile(r"(?<!\w)(?:\+?91[ -]?)?[6-9]\d{9}(?!\w)")),
    ("IFSC", re.compile(r"(?i)\b[A-Z]{4}0[A-Z0-9]{6}\b")),
    ("UPI", re.compile(r"(?i)\b[A-Z0-9._-]+@[A-Z][A-Z0-9]+\b")),
    ("PIN", re.compile(r"(?<!\d)[1-9]\d{5}(?!\d)")),
    ("DOB", re.compile(r"(?i)\b(?:\d{1,2}[/-]){2}\d{2,4}\b|\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b|\b\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}\b")),
)

_LABELLED_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "PERSON",
        re.compile(
            r"(?i)(?:(?:my name is|name is|name\s*[:=]|मेरा नाम|मैं(?:रा)? नाम(?: है)?|नाम\s*[:=])\s*)"
            r"([\w.'’-]+(?:\s+[\w.'’-]+){0,2})"
        ),
    ),
    (
        "ADDRESS",
        re.compile(
            r"(?i)(?:(?:my address is|address\s*[:=]|पता\s*[:=]|मेरा पता(?: है)?\s*)\s*)"
            r"([^\n,;]{4,100})"
        ),
    ),
    (
        "ACCOUNT",
        re.compile(r"(?i)(?:(?:account number|a/c no\.?|खाता संख्या|खाता नंबर)\s*[:#=]?\s*)(\d{8,18})"),
    ),
    (
        "AGE",
        re.compile(r"(?i)(?:(?:i am|i'm|age\s*[:=]|aged|my age is|मेरी उम्र|मेरी आयु)\s*)(\d{1,3}(?:\s*(?:years old|वर्ष|साल))?)"),
    ),
    (
        "INCOME",
        re.compile(r"(?i)(?:(?:monthly income|annual income|income\s*[:=]|pension amount|मासिक आय|वार्षिक आय|पेंशन राशि)\s*[:=]?\s*)((?:₹\s*)?[\d,]+(?:\.\d{1,2})?)"),
    ),
)

_PERSONAL_SENSITIVE_CONTEXT = re.compile(
    r"(?is)(?:\b(?:i have|i take|i was diagnosed|my condition|my symptoms|my treatment)\b.{0,80}"
    r"\b(?:diabetes|cancer|blood pressure|heart disease|stroke|medicine|medication|diagnosis|symptom|treatment)\b)"
    r"|(?:\bmy\s+(?:bank account|account balance|loan|debt|income|salary|pension account|legal case)\b)"
    r"|(?:\b(?:bank statement|account statement|transaction history|medical report|prescription|lab report|discharge summary|legal notice|court order)\b)"
    r"|(?:मुझे.{0,50}(?:मधुमेह|डायबिटीज|ब्लड प्रेशर|हृदय|दवा|दवाई|बीमारी|लक्षण|इलाज))"
    r"|(?:मेरा.{0,35}(?:बैंक खाता|खाता बैलेंस|कर्ज|आय|पेंशन खाता|कानूनी केस|मेडिकल रिपोर्ट))"
    r"|(?:मेरी.{0,35}(?:दवा|रिपोर्ट|बीमारी|पेंशन राशि))"
)


def contains_personal_sensitive_context(text: str) -> bool:
    """Block personal medical/financial/legal details from free-tier model calls."""
    return bool(_PERSONAL_SENSITIVE_CONTEXT.search(text))


def redact_personal_data(text: str) -> RedactionResult:
    """Replace common Indian identity/contact values with one-request opaque tokens.

    Tokens are random for every request. The original-to-token mapping is never
    serialized, logged, or sent to an LLM.
    """
    reverse_map: dict[str, str] = {}
    value_tokens: dict[tuple[str, str], str] = {}

    def replace_value(kind: str, value: str) -> str:
        key = (kind, value.casefold())
        token = value_tokens.get(key)
        if token is None:
            token = f"[PRIVATE_{kind}_{secrets.token_hex(5).upper()}]"
            value_tokens[key] = token
            reverse_map[token] = value
        return token

    redacted = text
    # Labelled fields are processed first so contextual names/addresses are masked
    # without stripping the user's surrounding question.
    for kind, pattern in _LABELLED_PATTERNS:
        def replace_labelled(match: re.Match[str]) -> str:
            value = match.group(match.lastindex) if match.lastindex else match.group(0)
            prefix = match.group(0)[:-len(value)] if match.lastindex and value else ""
            return prefix + replace_value(kind, value)

        redacted = pattern.sub(replace_labelled, redacted)
    for kind, pattern in _PATTERNS:
        redacted = pattern.sub(lambda match: replace_value(kind, match.group(0)), redacted)

    return RedactionResult(text=redacted, _reverse_map=reverse_map)
