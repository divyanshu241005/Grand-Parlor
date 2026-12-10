export type AuthProvider = 'gmail' | 'email' | 'instagram' | 'facebook';

export interface UserProfile {
  id: string;
  displayName: string;
  primaryProvider: AuthProvider;
  primaryIdentifier: string;
  linkedIds: {
    gmail?: string;
    email?: string;
    instagram?: string;
    facebook?: string;
  };
  equippedEmblemSvg: string | null;
  stats: {
    played: number;
    wins: number;
    losses: number;
    draws: number;
    byGame: Record<string, { wins: number; played: number }>;
  };
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function registerAccount(payload: {
  provider: AuthProvider;
  identifier: string;
  displayName: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<AuthResponse>(res);
}

export async function loginAccount(payload: {
  provider: AuthProvider;
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson<AuthResponse>(res);
}

export async function logoutAccount(token: string): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function updateAccountProfile(
  token: string,
  patch: {
    displayName?: string;
    linkedIds?: Partial<Record<AuthProvider, string>>;
    equippedEmblemSvg?: string;
  }
): Promise<{ user: UserProfile }> {
  const res = await fetch('/api/auth/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(patch),
  });
  return parseJson<{ user: UserProfile }>(res);
}

export async function recordMatchResult(
  token: string,
  gameId: string,
  outcome: 'win' | 'loss' | 'draw'
): Promise<{ user: UserProfile }> {
  const res = await fetch('/api/auth/record-match', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ gameId, outcome }),
  });
  return parseJson<{ user: UserProfile }>(res);
}

export async function deleteAccountPermanently(token: string): Promise<{ deleted: boolean; message: string }> {
  const res = await fetch('/api/auth/account', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ confirmDelete: true }),
  });
  return parseJson<{ deleted: boolean; message: string }>(res);
}

export async function generateLayeredSvg(prompt: string): Promise<{
  svg: string;
  previewDataUrl: string | null;
}> {
  const res = await fetch('/api/layers/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  return parseJson<{ svg: string; previewDataUrl: string | null }>(res);
}
