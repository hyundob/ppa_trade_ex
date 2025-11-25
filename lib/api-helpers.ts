import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';

export async function getSessionUserId(): Promise<number | null> {
  try {
    const cookieStore = await cookies();
    const userId = cookieStore.get('user_id')?.value;
    return userId ? parseInt(userId, 10) : null;
  } catch {
    return null;
  }
}

export async function getJsonBody<T>(req: NextRequest): Promise<T> {
  return req.json();
}

