import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const ROLE_DASHBOARDS = {
  pelapor: '/pelapor',
  sarpras: '/sarpras',
  superadmin: '/superadmin',
};

const PROTECTED = [
  { prefix: '/pelapor', role: 'pelapor' },
  { prefix: '/sarpras', role: 'sarpras' },
  { prefix: '/superadmin', role: 'superadmin' },
  { prefix: '/notifications', role: null },
  { prefix: '/profile', role: null },
];

function secretKey() {
  const secret = process.env.AUTH_SECRET || 'smart-campus-development-secret-change-me';
  return new TextEncoder().encode(secret);
}

async function readSession(request) {
  const token = request.cookies.get('scr_session')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request);

  if ((pathname === '/login' || pathname === '/register') && session?.role) {
    return NextResponse.redirect(
      new URL(ROLE_DASHBOARDS[session.role] || '/', request.url),
    );
  }

  const matched = PROTECTED.find(
    (entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`),
  );

  if (matched) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (matched.role && session.role !== matched.role) {
      return NextResponse.redirect(
        new URL(ROLE_DASHBOARDS[session.role] || '/', request.url),
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
