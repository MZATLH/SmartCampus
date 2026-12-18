import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { assertDb, db } from './supabase';
import { ROLE_DASHBOARDS } from './constants';

export const SESSION_COOKIE = 'scr_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function secretKey() {
  const secret = process.env.AUTH_SECRET || 'smart-campus-development-secret-change-me';
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user, maxAge = SESSION_MAX_AGE) {
  return new SignJWT({
    role: user.role_name,
    username: user.username,
    name: user.name,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAge)
    .sign(secretKey());
}

export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function createSession(user, remember = false) {
  const maxAge = remember ? 60 * 60 * 24 * 30 : SESSION_MAX_AGE;
  const token = await signSessionToken(user, maxAge);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionPayload() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

function shapeUser(row) {
  if (!row) return null;
  return {
    ...row,
    role_name: row.role?.name ?? null,
    role_label: row.role?.name ?? null,
  };
}

export const getCurrentUser = cache(async function getCurrentUser() {
  const payload = await getSessionPayload();
  if (!payload?.sub) return null;

  const { data, error } = await db
    .from('users')
    .select('id, name, username, email, role_id, is_active, created_at, role:roles(id, name, level)')
    .eq('id', payload.sub)
    .maybeSingle();

  assertDb(error, 'Gagal memeriksa akun di Supabase.');
  if (!data || !data.is_active) return null;
  return shapeUser(data);
});

export async function requireUser(role = null) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  if (role && user.role_name !== role) {
    redirect(ROLE_DASHBOARDS[user.role_name] || '/');
  }

  return user;
}

export async function requireGuest() {
  const user = await getCurrentUser();
  if (user) redirect(ROLE_DASHBOARDS[user.role_name] || '/');
  return null;
}

export async function getUserByUsername(username) {
  const { data, error } = await db
    .from('users')
    .select('*, role:roles(id, name, level)')
    .eq('username', String(username || '').trim().toLowerCase())
    .maybeSingle();

  assertDb(error, 'Gagal mencari akun di Supabase.');
  return data;
}
