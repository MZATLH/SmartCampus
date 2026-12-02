'use server';

import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/lib/supabase';
import { createSession, destroySession, getUserByUsername } from '@/lib/auth';
import { ROLE_DASHBOARDS } from '@/lib/constants';

function text(formData, key) {
  return String(formData.get(key) || '').trim();
}

const ATTEMPTS = (globalThis.__scrLoginAttempts ||= new Map());
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60 * 1000;
const INVALID = 'Username atau kata sandi salah, atau akun tidak aktif.';

async function attemptKey(username) {
  const store = await headers();
  const ip =
    (store.get('x-forwarded-for') || '').split(',')[0].trim() ||
    store.get('x-real-ip') ||
    'local';
  return `login|${username}|${ip}`;
}

function recentAttempts(key) {
  const now = Date.now();
  const list = (ATTEMPTS.get(key) || []).filter((time) => now - time < WINDOW_MS);
  if (list.length) ATTEMPTS.set(key, list);
  else ATTEMPTS.delete(key);
  return list;
}

function hitAttempt(key) {
  const list = recentAttempts(key);
  list.push(Date.now());
  ATTEMPTS.set(key, list);
}

function fail(message, target = '/login') {
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

export async function loginAction(formData) {
  const username = text(formData, 'username').toLowerCase();
  const password = String(formData.get('password') || '');

  if (!username || !password) {
    fail('Username dan kata sandi wajib diisi.');
  }

  const throttleKey = await attemptKey(username);
  const attempts = recentAttempts(throttleKey);

  if (attempts.length >= MAX_ATTEMPTS) {
    const wait = Math.max(
      1,
      Math.ceil((WINDOW_MS - (Date.now() - attempts[0])) / 1000),
    );
    fail(`Terlalu banyak percobaan masuk. Coba lagi dalam ${wait} detik.`);
  }

  const user = await getUserByUsername(username);

  if (!user) {
    hitAttempt(throttleKey);
    fail(INVALID);
  }

  const valid = await bcrypt.compare(password, user.password_hash || '');
  if (!valid) {
    hitAttempt(throttleKey);
    fail(INVALID);
  }

  if (!user.is_active) {
    hitAttempt(throttleKey);
    fail(INVALID);
  }

  ATTEMPTS.delete(throttleKey);
  await createSession(
    { ...user, role_name: user.role?.name },
    ['1', 'true', 'on', 'yes'].includes(String(formData.get('remember') || '').toLowerCase()),
  );

  redirect(
    `${ROLE_DASHBOARDS[user.role?.name] || '/'}?success=` +
      encodeURIComponent(`Selamat datang, ${user.name}.`),
  );
}

export async function registerAction(formData) {
  const name = text(formData, 'name');
  const username = text(formData, 'username').toLowerCase();
  const email = text(formData, 'email').toLowerCase();
  const password = String(formData.get('password') || '');
  const confirmation = String(formData.get('password_confirmation') || '');

  const back = '/register';

  if (!name || name.length < 2) fail('Nama lengkap minimal 2 karakter.', back);
  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    fail('Username 3–30 karakter, hanya huruf, angka, garis bawah, atau tanda hubung.', back);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Format email tidak valid.', back);
  if (password.length < 8) fail('Kata sandi minimal 8 karakter.', back);
  if (password !== confirmation) fail('Konfirmasi kata sandi tidak sama.', back);

  const { data: existingUsername } = await db
    .from('users')
    .select('id')
    .eq('username', username)
    .maybeSingle();

  if (existingUsername) fail('Username sudah dipakai. Pilih username lain.', back);

  const { data: existingEmail } = await db
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingEmail) fail('Email sudah terdaftar. Gunakan email lain.', back);

  const { data: role } = await db
    .from('roles')
    .select('id, name')
    .eq('name', 'pelapor')
    .maybeSingle();

  if (!role) fail('Peran Pelapor belum tersedia. Jalankan seed database terlebih dahulu.', back);

  const passwordHash = await bcrypt.hash(password, 10);

  const { data: created, error } = await db
    .from('users')
    .insert({
      name,
      username,
      email,
      password_hash: passwordHash,
      role_id: role.id,
      is_active: true,
      created_at: new Date().toISOString(),
    })
    .select('*, role:roles(id, name, level)')
    .single();

  if (error || !created) {
    fail(`Pendaftaran gagal: ${error?.message || 'coba lagi.'}`, back);
  }

  await createSession({ ...created, role_name: created.role?.name });

  redirect('/pelapor?success=' + encodeURIComponent('Akun berhasil dibuat. Selamat datang!'));
}

export async function logoutAction() {
  await destroySession();
  redirect('/login?success=' + encodeURIComponent('Anda sudah keluar.'));
}
