from typing import Literal

from pydantic import BaseModel, Field


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1200)


class PrepareChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=6000)
    language: Literal["en", "hi"] = "en"
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)


class PreparedChatResponse(BaseModel):
    approval_id: str
    message_preview: str
    history_preview: list[ChatTurn]
    transcript: str | None = None
    was_redacted: bool = False
    expires_in_seconds: int = 300
    notice: str


class SubmitPreparedChatRequest(BaseModel):
    approval_id: str = Field(min_length=20, max_length=80)


class AssistantSource(BaseModel):
    title: str
    url: str


class AssistantResponse(BaseModel):
    reply: str
    intent: Literal["scheme_search", "general", "complaint_help", "wellbeing", "emergency", "unclear"]
    language: Literal["en", "hi"]
    transcript: str | None = None
    sources: list[AssistantSource] = Field(default_factory=list)
    notice: str


class AssistantSpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=3000)
    language: Literal["en", "hi"] = "en"
