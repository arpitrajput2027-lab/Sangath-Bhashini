import { Platform } from 'react-native';
import { File, Paths, UploadType } from 'expo-file-system';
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

function parseUploadJson<T>(status: number, rawBody: string): T {
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    body = {};
  }
  if (status < 200 || status >= 300) {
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
  const url = `${requireApiBaseUrl()}/assistant/voice/prepare`;
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase() ?? 'wav';
  const mimeType = extension === 'wav' ? 'audio/wav' : extension === 'webm' ? 'audio/webm' : 'audio/m4a';

  if (Platform.OS === 'web') {
    const form = new FormData();
    form.append('language', language);
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, `recording.${extension}`);
    const response = await fetch(url, { method: 'POST', body: form });
    return readJson<PreparedAssistantRequest>(response);
  }

  const file = new File(uri);
  const uploadResult = await file.upload(url, {
    httpMethod: 'POST',
    uploadType: UploadType.MULTIPART,
    fieldName: 'file',
    mimeType,
    parameters: { language },
  });
  return parseUploadJson<PreparedAssistantRequest>(uploadResult.status, uploadResult.body);
}

export async function prepareAssistantDocument(
  source: File | string,
  name: string,
  mimeType: string,
  language: 'en' | 'hi',
  question = '',
): Promise<PreparedAssistantRequest> {
  const url = `${requireApiBaseUrl()}/assistant/document/prepare`;

  if (Platform.OS === 'web') {
    const uri = typeof source === 'string' ? source : source.uri;
    const form = new FormData();
    form.append('language', language);
    form.append('question', question);
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, name);
    const response = await fetch(url, { method: 'POST', body: form });
    return readJson<PreparedAssistantRequest>(response);
  }

  const file = typeof source === 'string' ? new File(source) : source;
  const uploadResult = await file.upload(url, {
    httpMethod: 'POST',
    uploadType: UploadType.MULTIPART,
    fieldName: 'file',
    mimeType,
    parameters: { language, question },
  });
  return parseUploadJson<PreparedAssistantRequest>(uploadResult.status, uploadResult.body);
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
