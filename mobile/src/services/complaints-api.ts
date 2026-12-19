import type { ComplaintCategory, ComplaintRecord } from '@/features/complaints/context';
import { apiBaseUrl } from '@/services/api-config';

export function isComplaintApiConfigured() {
  return Boolean(apiBaseUrl);
}

export async function createComplaintRequest(
  category: ComplaintCategory,
  description: string,
): Promise<ComplaintRecord | null> {
  if (!apiBaseUrl) return null;

  const response = await fetch(`${apiBaseUrl}/complaints`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, description }),
  });
  if (!response.ok) {
    throw new Error(`Complaint API returned ${response.status}`);
  }
  return (await response.json()) as ComplaintRecord;
}

export async function fetchComplaint(id: string): Promise<ComplaintRecord | null> {
  if (!apiBaseUrl) return null;

  const response = await fetch(`${apiBaseUrl}/complaints/${encodeURIComponent(id.trim())}`, {
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Complaint API returned ${response.status}`);
  }
  return (await response.json()) as ComplaintRecord;
}
