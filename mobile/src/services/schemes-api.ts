import type { GovernmentScheme } from '@/features/schemes/data';
import { apiBaseUrl } from '@/services/api-config';

export function isSchemeApiConfigured() {
  return Boolean(apiBaseUrl);
}

async function readSchemeResponse(response: Response): Promise<GovernmentScheme> {
  if (!response.ok) {
    throw new Error(`Scheme API returned ${response.status}`);
  }
  return (await response.json()) as GovernmentScheme;
}

export async function fetchSchemes(query: string, region: string | null): Promise<GovernmentScheme[] | null> {
  if (!apiBaseUrl) return null;

  const params = [
    query.trim() ? `q=${encodeURIComponent(query.trim())}` : '',
    region ? `region=${encodeURIComponent(region)}` : '',
  ].filter(Boolean).join('&');
  const url = `${apiBaseUrl}/schemes${params ? `?${params}` : ''}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Scheme API returned ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('Scheme API returned an invalid response');
  }
  return payload as GovernmentScheme[];
}

export async function fetchScheme(schemeId: string): Promise<GovernmentScheme | null> {
  if (!apiBaseUrl) return null;
  const response = await fetch(`${apiBaseUrl}/schemes/${encodeURIComponent(schemeId)}`, {
    headers: { Accept: 'application/json' },
  });
  return readSchemeResponse(response);
}
