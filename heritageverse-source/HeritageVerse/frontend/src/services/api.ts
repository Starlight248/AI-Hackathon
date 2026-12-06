import type { GuideReply } from '../types/museum';

export async function askMuseumGuide(
  question: string,
  context: { exhibitId?: string; gallery?: string; previousTopic: string | null },
  signal: AbortSignal,
): Promise<GuideReply> {
  const response = await fetch('/api/guide', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, ...context }),
    signal,
  });
  if (!response.ok) throw new Error('The guide could not reply. Please try again.');
  return response.json();
}
