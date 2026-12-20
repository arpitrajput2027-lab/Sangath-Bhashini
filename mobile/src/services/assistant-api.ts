import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

import { apiBaseUrl } from '@/services/api-config';
import type { AssistantReply, AssistantTurn, PreparedAssistantRequest } from '@/types/assistant';

type JsonResponseLike = {
  ok: boolean;
  json: () => Promise<unknown>;
};

const httpFetch = Platform.OS === 'web' ? fetch : expoFetch;

function requireApiBaseUrl(): string {
  if (!apiBaseUrl) {
    throw new Error('Set EXPO_PUBLIC_API_URL to your Sangath backend address first.');
  }
  return apiBaseUrl;
}

async function readJson<T>(response: JsonResponseLike): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const detail = typeof body.detail === 'string' ? body.detail : 'The Sangath API could not complete this request.';
    throw new Error(detail);
  }
  return body as T;
}

export async function prepareAssistantMessage(
  message: string,
  language: 'en' | 'hi',
  history: AssistantTurn[],
): Promise<PreparedAssistantRequest> {
  const response = await httpFetch(`${requireApiBaseUrl()}/assistant/prepare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language, history: history.slice(-8) }),
  });
  return readJson<PreparedAssistantRequest>(response);
}

export async function prepareAssistantVoice(
  uri: string,
  language: 'en' | 'hi',
): Promise<PreparedAssistantRequest> {
  const form = new FormData();
  form.append('language', language);
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase() ?? 'wav';
  const filename = `recording.${extension}`;
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, filename);
  } else {
    const file = new File(uri);
    form.append('file', file, filename);
  }
  const response = await httpFetch(`${requireApiBaseUrl()}/assistant/voice/prepare`, {
    method: 'POST',
    body: form,
  });
  return readJson<PreparedAssistantRequest>(response);
}

export async function prepareAssistantDocument(
  uri: string,
  name: string,
  _mimeType: string,
  language: 'en' | 'hi',
  question = '',
): Promise<PreparedAssistantRequest> {
  const form = new FormData();
  form.append('language', language);
  form.append('question', question);
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, name);
  } else {
    const file = new File(uri);
    form.append('file', file, name);
  }
  const response = await httpFetch(`${requireApiBaseUrl()}/assistant/document/prepare`, {
    method: 'POST',
    body: form,
  });
  return readJson<PreparedAssistantRequest>(response);
}

export async function synthesizeAssistantSpeech(
  text: string,
  language: 'en' | 'hi',
): Promise<string> {
  const response = await httpFetch(`${requireApiBaseUrl()}/assistant/speech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    const detail = typeof body.detail === 'string' ? body.detail : 'BHASHINI speech is unavailable.';
    throw new Error(detail);
  }
  const audio = new Uint8Array(await response.arrayBuffer());
  const file = new File(Paths.cache, `sangath-speech-${Date.now()}.wav`);
  file.create({ overwrite: true });
  file.write(audio);
  return file.uri;
}

export async function submitAssistantApproval(approvalId: string): Promise<AssistantReply> {
  const response = await httpFetch(`${requireApiBaseUrl()}/assistant/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approval_id: approvalId }),
  });
  return readJson<AssistantReply>(response);
}

export async function discardAssistantApproval(approvalId: string): Promise<void> {
  await httpFetch(`${requireApiBaseUrl()}/assistant/prepare/${encodeURIComponent(approvalId)}`, { method: 'DELETE' });
}
