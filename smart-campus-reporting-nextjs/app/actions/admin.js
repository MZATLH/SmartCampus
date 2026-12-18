'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { db } from '@/lib/supabase';

function text(formData, key) {
  return String(formData.get(key) || '').trim();
}

function bool(formData, key) {
  return ['1', 'true', 'on', 'yes'].includes(String(formData.get(key) || '').toLowerCase());
}

function go(path, key, message) {
  redirect(`${path}?${key}=${encodeURIComponent(message)}`);
}

function fail(error) {
  return error?.message || 'Terjadi kesalahan.';
}

/* -------------------------------------------------------------------------- */
/* Accounts                                                                    */
/* -------------------------------------------------------------------------- */

export async function createAccountAction(formData) {
  await requireUser('superadmin');

  const username = text(formData, 'username').toLowerCase();
  const name = text(formData, 'name');
  const email = text(formData, 'email').toLowerCase();
  const roleId = text(formData, 'role_id');
  const password = String(formData.get('password') || '');
  const confirmation = String(formData.get('password_confirmation') || '');
  const isActive = bool(formData, 'is_active');

  const back = '/superadmin/accounts/create';

  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    go(back, 'error', 'Username 3–30 karakter, hanya huruf, angka, garis bawah, atau tanda hubung.');
  }
  if (!name) go(back, 'error', 'Nama lengkap wajib diisi.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) go(back, 'error', 'Format email tidak valid.');
  if (!roleId) go(back, 'error', 'Peran wajib dipilih.');
  if (password.length < 8) go(back, 'error', 'Kata sandi minimal 8 karakter.');
  if (password !== confirmation) go(back, 'error', 'Konfirmasi kata sandi tidak sama.');

  const { data: duplicate } = await db
    .from('users')
    .select('id')
    .or(`username.eq.${username},email.eq.${email}`)
    .maybeSingle();

  if (duplicate) go(back, 'error', 'Username atau email sudah dipakai.');

  const passwordHash = await bcrypt.hash(password, 12);

  const { error } = await db.from('users').insert({
    username,
    name,
    email,
    password: passwordHash,
    role_id: roleId,
    is_active: isActive,
    created_at: new Date().toISOString(),
  });

  if (error) go(back, 'error', `Akun gagal dibuat: ${fail(error)}`);

  revalidatePath('/', 'layout');
  go('/superadmin/accounts', 'success', 'Akun baru berhasil dibuat.');
}

export async function updateAccountAction(formData) {
  const actor = await requireUser('superadmin');
  const id = text(formData, 'account_id');
  const username = text(formData, 'username').toLowerCase();
  const name = text(formData, 'name');
  const email = text(formData, 'email').toLowerCase();
  const roleId = text(formData, 'role_id');
  const isActive = bool(formData, 'is_active');
  const password = String(formData.get('password') || '');
  const confirmation = String(formData.get('password_confirmation') || '');

  const back = `/superadmin/accounts/${id}/edit`;

  const { data: account } = await db.from('users').select('*').eq('id', id).maybeSingle();
  if (!account) go('/superadmin/accounts', 'error', 'Akun tidak ditemukan.');

  if (!/^[a-z0-9_-]{3,30}$/.test(username)) {
    go(back, 'error', 'Username 3–30 karakter, hanya huruf, angka, garis bawah, atau tanda hubung.');
  }
  if (!name) go(back, 'error', 'Nama lengkap wajib diisi.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) go(back, 'error', 'Format email tidak valid.');
  if (!roleId) go(back, 'error', 'Peran wajib dipilih.');
  if (password && password.length < 8) go(back, 'error', 'Kata sandi minimal 8 karakter.');
  if (password && password !== confirmation) go(back, 'error', 'Konfirmasi kata sandi tidak sama.');

  const self = actor.id === account.id;
  if (self && !isActive) go(back, 'error', 'Anda tidak dapat menonaktifkan akun sendiri.');
  if (self && String(roleId) !== String(account.role_id)) {
    go(back, 'error', 'Anda tidak dapat mengubah peran akun sendiri.');
  }

  const { data: duplicate } = await db
    .from('users')
    .select('id')
    .or(`username.eq.${username},email.eq.${email}`)
    .neq('id', id)
    .maybeSingle();

  if (duplicate) go(back, 'error', 'Username atau email sudah dipakai akun lain.');

  const attributes = {
    username,
    name,
    email,
    role_id: self ? account.role_id : roleId,
    is_active: self ? true : isActive,
  };

  if (password) attributes.password = await bcrypt.hash(password, 12);

  const { error } = await db.from('users').update(attributes).eq('id', id);
  if (error) go(back, 'error', `Akun gagal diperbarui: ${fail(error)}`);

  revalidatePath('/', 'layout');
  go('/superadmin/accounts', 'success', 'Akun berhasil diperbarui.');
}

export async function toggleAccountAction(formData) {
  const actor = await requireUser('superadmin');
  const id = text(formData, 'account_id');

  const { data: account } = await db.from('users').select('*').eq('id', id).maybeSingle();
  if (!account) go('/superadmin/accounts', 'error', 'Akun tidak ditemukan.');
  if (account.id === actor.id) go('/superadmin/accounts', 'error', 'Anda tidak dapat menonaktifkan akun sendiri.');

  const { error } = await db
    .from('users')
    .update({ is_active: !account.is_active })
    .eq('id', id);

  if (error) go('/superadmin/accounts', 'error', `Status akun gagal diubah: ${fail(error)}`);

  revalidatePath('/', 'layout');
  go(
    '/superadmin/accounts',
    'success',
    account.is_active ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.',
  );
}

/* -------------------------------------------------------------------------- */
/* Master data                                                                 */
/* -------------------------------------------------------------------------- */

export async function createCategoryAction(formData) {
  await requireUser('superadmin');
  const name = text(formData, 'name');
  if (!name) go('/superadmin/master', 'error', 'Nama kategori wajib diisi.');

  const { error } = await db.from('facility_categories').insert({ name });
  if (error) go('/superadmin/master', 'error', `Kategori gagal ditambahkan: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Kategori berhasil ditambahkan.');
}

export async function updateCategoryAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'category_id');
  const name = text(formData, 'name');
  if (!name) go('/superadmin/master', 'error', 'Nama kategori wajib diisi.');

  const { error } = await db.from('facility_categories').update({ name }).eq('id', id);
  if (error) go('/superadmin/master', 'error', `Kategori gagal diperbarui: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Kategori berhasil diperbarui.');
}

export async function deleteCategoryAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'category_id');

  const { count } = await db
    .from('facilities')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id);

  if ((count || 0) > 0) {
    go(
      '/superadmin/master',
      'error',
      'Kategori masih dipakai fasilitas. Hapus atau pindahkan fasilitas terlebih dahulu.',
    );
  }

  const { error } = await db.from('facility_categories').delete().eq('id', id);
  if (error) go('/superadmin/master', 'error', `Kategori gagal dihapus: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Kategori berhasil dihapus.');
}

export async function createLocationAction(formData) {
  await requireUser('superadmin');
  const name = text(formData, 'name');
  const building = text(formData, 'building');
  if (!name || !building) go('/superadmin/master', 'error', 'Nama lokasi dan gedung wajib diisi.');

  const { error } = await db.from('locations').insert({ name, building });
  if (error) go('/superadmin/master', 'error', `Lokasi gagal ditambahkan: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Lokasi berhasil ditambahkan.');
}

export async function updateLocationAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'location_id');
  const name = text(formData, 'name');
  const building = text(formData, 'building');
  if (!name || !building) go('/superadmin/master', 'error', 'Nama lokasi dan gedung wajib diisi.');

  const { error } = await db.from('locations').update({ name, building }).eq('id', id);
  if (error) go('/superadmin/master', 'error', `Lokasi gagal diperbarui: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Lokasi berhasil diperbarui.');
}

export async function deleteLocationAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'location_id');

  const { count } = await db
    .from('facilities')
    .select('id', { count: 'exact', head: true })
    .eq('location_id', id);

  if ((count || 0) > 0) {
    go(
      '/superadmin/master',
      'error',
      'Lokasi masih dipakai fasilitas. Nonaktifkan fasilitas terlebih dahulu.',
    );
  }

  const { error } = await db.from('locations').delete().eq('id', id);
  if (error) go('/superadmin/master', 'error', `Lokasi gagal dihapus: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Lokasi berhasil dihapus.');
}

export async function createFacilityAction(formData) {
  await requireUser('superadmin');
  const categoryId = text(formData, 'category_id');
  const locationId = text(formData, 'location_id');
  const name = text(formData, 'name');

  if (!categoryId || !locationId || !name) {
    go('/superadmin/master', 'error', 'Kategori, lokasi, dan nama fasilitas wajib diisi.');
  }

  const { error } = await db.from('facilities').insert({
    category_id: categoryId,
    location_id: locationId,
    name,
    is_active: bool(formData, 'is_active'),
  });

  if (error) go('/superadmin/master', 'error', `Fasilitas gagal ditambahkan: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Fasilitas berhasil ditambahkan.');
}

export async function updateFacilityAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'facility_id');
  const categoryId = text(formData, 'category_id');
  const locationId = text(formData, 'location_id');
  const name = text(formData, 'name');

  if (!categoryId || !locationId || !name) {
    go('/superadmin/master', 'error', 'Kategori, lokasi, dan nama fasilitas wajib diisi.');
  }

  const { error } = await db
    .from('facilities')
    .update({
      category_id: categoryId,
      location_id: locationId,
      name,
      is_active: bool(formData, 'is_active'),
    })
    .eq('id', id);

  if (error) go('/superadmin/master', 'error', `Fasilitas gagal diperbarui: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Fasilitas berhasil diperbarui.');
}

export async function deleteFacilityAction(formData) {
  await requireUser('superadmin');
  const id = text(formData, 'facility_id');

  const { count: activeCount } = await db
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('facility_id', id)
    .filter('status', 'in', '(pending,diproses)');

  if ((activeCount || 0) > 0) {
    go(
      '/superadmin/master',
      'error',
      `Fasilitas masih dipakai ${activeCount} laporan aktif. Gunakan nonaktifkan (is_active = false).`,
    );
  }

  const { count: total } = await db
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('facility_id', id);

  if ((total || 0) > 0) {
    go(
      '/superadmin/master',
      'error',
      'Fasilitas memiliki riwayat laporan. Nonaktifkan saja agar riwayat tetap utuh.',
    );
  }

  const { error } = await db.from('facilities').delete().eq('id', id);
  if (error) go('/superadmin/master', 'error', `Fasilitas gagal dihapus: ${fail(error)}`);

  revalidateTag('master-data');
  revalidatePath('/', 'layout');
  go('/superadmin/master', 'success', 'Fasilitas berhasil dihapus.');
}
