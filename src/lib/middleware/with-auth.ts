import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export interface AuthContext {
  userId: string;
  messId: string;
  role: 'admin' | 'member';
}

export async function getAuthContext(req: NextRequest): Promise<AuthContext | null> {
  const session = await auth();
  if (!session?.user?.id || !session?.user?.messId) return null;
  return {
    userId: session.user.id,
    messId: session.user.messId,
    role: session.user.role ?? 'member',
  };
}

export function unauthorized(message = 'Unauthorized') {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = 'Forbidden') {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function badRequest(message = 'Bad Request') {
  return NextResponse.json({ error: message }, { status: 400 });
}

export function notFound(message = 'Not found') {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function serverError(message = 'Internal server error') {
  return NextResponse.json({ error: message }, { status: 500 });
}
