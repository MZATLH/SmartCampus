'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/supabase';

const BACK = '/profile';

function go(key, message) {
  redirect(`${BACK}?${key}=${encodeURIComponent(message)}`);
}

export async function updateProfileAction(formData) {
  const user = await requireUser();
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();

  if (!name) go('error', 'Nama lengkap wajib diisi.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) go('error', 'Format email tidak valid.');

  const { data: duplicate } = await db
    .from('users')
    .select('id')
    .eq('email', email)
    .neq('id', user.id)
    .maybeSingle();

  if (duplicate) go('error', 'Email sudah dipakai akun lain.');

  const { error } = await db.from('users').update({ name, email }).eq('id', user.id);
  if (error) go('error', `Profil gagal diperbarui: ${error.message}`);

  revalidatePath('/', 'layout');
  go('success', 'Profil berhasil diperbarui.');
}

export async function updatePasswordAction(formData) {
  const user = await requireUser();
  const current = String(formData.get('current_password') || '');
  const password = String(formData.get('password') || '');
  const confirmation = String(formData.get('password_confirmation') || '');

  if (password.length < 8) go('error', 'Kata sandi baru minimal 8 karakter.');
  if (password !== confirmation) go('error', 'Konfirmasi kata sandi tidak sama.');

  const { data: row } = await db
    .from('users')
    .select('password_hash')
    .eq('id', user.id)
    .maybeSingle();

  const valid = await bcrypt.compare(current, row?.password_hash || '');
  if (!valid) go('error', 'Kata sandi saat ini salah.');

  const passwordHash = await bcrypt.hash(password, 10);
  const { error } = await db
    .from('users')
    .update({ password_hash: passwordHash })
    .eq('id', user.id);

  if (error) go('error', `Kata sandi gagal diperbarui: ${error.message}`);

  go('success', 'Kata sandi berhasil diperbarui.');
}
