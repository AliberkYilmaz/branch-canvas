import type { ApiMessage } from '../types';

const API_URL = 'http://localhost:8317/v1/chat/completions';
const MODEL = 'claude-sonnet-4-20250514';

export async function sendMessage(messages: ApiMessage[]): Promise<string> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer sk-cliproxy-local-12345',
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
