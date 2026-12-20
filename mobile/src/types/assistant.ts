export type AssistantRole = 'user' | 'assistant';

export type AssistantTurn = {
  role: AssistantRole;
  content: string;
};

export type AssistantSource = {
  title: string;
  url: string;
};

export type PreparedAssistantRequest = {
  approval_id: string;
  message_preview: string;
  history_preview: AssistantTurn[];
  transcript?: string | null;
  was_redacted?: boolean;
  expires_in_seconds: number;
  notice: string;
};

export type AssistantReply = {
  reply: string;
  intent: 'scheme_search' | 'general' | 'complaint_help' | 'wellbeing' | 'emergency' | 'unclear';
  language: 'en' | 'hi';
  transcript?: string | null;
  sources: AssistantSource[];
  notice: string;
};
