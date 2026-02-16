import type { ApiMessage } from '../types';

const API_BASE = 'http://localhost:8317';
const API_URL = `${API_BASE}/v1/chat/completions`;
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';

const GITHUB_LATEST_RELEASE =
  'https://api.github.com/repos/router-for-me/CLIProxyAPI/releases/latest';

export interface ReleaseInfo {
  tag: string;
  url: string;
}

export async function getLatestRelease(): Promise<ReleaseInfo | null> {
  try {
    const res = await fetch(GITHUB_LATEST_RELEASE, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      tag: data.tag_name as string,
      url: data.html_url as string,
    };
  } catch {
    return null;
  }
}

export async function fetchModels(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE}/v1/models`, {
      headers: { 'Authorization': 'Bearer sk-cliproxy-local-12345' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [DEFAULT_MODEL];
    const data = await res.json();
    const ids: string[] = (data.data ?? []).map((m: { id: string }) => m.id);
    return ids.length > 0 ? ids : [DEFAULT_MODEL];
  } catch {
    return [DEFAULT_MODEL];
  }
}

export function formatModelName(modelId: string): string {
  // New naming: claude-{family}-{version}[-{date}]
  //   claude-opus-4-6 → Opus 4.6
  //   claude-sonnet-4-5-20250929 → Sonnet 4.5
  const newFmt = modelId.match(/^claude-(opus|sonnet|haiku)-([\d-]+)$/);
  if (newFmt) {
    const family = newFmt[1].charAt(0).toUpperCase() + newFmt[1].slice(1);
    const version = newFmt[2].replace(/-?\d{8}$/, '').replace(/-/g, '.').replace(/\.$/, '');
    return `${family} ${version}`;
  }

  // Old naming: claude-{version}-{family}[-{date}]
  //   claude-3-7-sonnet-20250219 → Sonnet 3.7
  //   claude-3-5-haiku-20241022 → Haiku 3.5
  const oldFmt = modelId.match(/^claude-([\d]+(?:-[\d]+)?)-(\w+?)(?:-\d{8})?$/);
  if (oldFmt) {
    const version = oldFmt[1].replace(/-/g, '.');
    const family = oldFmt[2].charAt(0).toUpperCase() + oldFmt[2].slice(1);
    return `${family} ${version}`;
  }

  return modelId;
}

export interface ChatResponse {
  content: string;
  model: string;
}

export async function sendMessage(messages: ApiMessage[], model?: string): Promise<ChatResponse> {
  const useModel = model || DEFAULT_MODEL;
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer sk-cliproxy-local-12345',
    },
    body: JSON.stringify({
      model: useModel,
      messages,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return {
    content: data.choices[0].message.content,
    model: data.model ?? useModel,
  };
}
