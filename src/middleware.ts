import { BACKEND } from './lib/backend';
import { NextRequest, NextResponse } from 'next/server';

const expired = (jwt: string) => {
  try {
    return (
      JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000 <
      Date.now() + 10_000
    );
  } catch {
    return true;
  }
};

// ao abrir uma página com o acesso vencido, renova antes de renderizar no servidor
export async function middleware(req: NextRequest) {
  if (req.headers.get('sec-fetch-dest') !== 'document') return NextResponse.next(); // só no carregamento, para não renovar em paralelo
  let s: { accessToken: string; refreshToken: string } | null = null;
  try {
    s = JSON.parse(req.cookies.get('classia')?.value ?? 'null');
  } catch {
    /* cookie inválido */
  }
  if (!s || !expired(s.accessToken)) return NextResponse.next();
  const r = await fetch(`${BACKEND}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: s.refreshToken }),
  }).catch(() => null);
  if (!r?.ok) return NextResponse.next(); // o navegador decide se a sessão acabou
  const value = JSON.stringify(await r.json());
  req.cookies.set('classia', value);
  const res = NextResponse.next({ request: { headers: req.headers } });
  res.cookies.set('classia', value, {
    path: '/',
    maxAge: 604800,
    sameSite: 'lax',
    secure: req.nextUrl.protocol === 'https:',
  });
  return res;
}

export const config = { matcher: ['/((?!api|_next|.*\\.).*)'] };
