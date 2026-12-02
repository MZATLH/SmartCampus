import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  const file = path.join(root, '.env.local');
  const fallback = path.join(root, '.env');
  const target = fs.existsSync(file) ? file : fs.existsSync(fallback) ? fallback : null;
  if (!target) return;

  for (const rawLine of fs.readFileSync(target, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'report-photos';

if (!url || !key) {
  console.error('NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi (.env.local).');
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function upsert(table, rows, conflict) {
  const { error } = await db.from(table).upsert(rows, { onConflict: conflict, ignoreDuplicates: false });
  if (error) throw new Error(`${table}: ${error.message}`);
}

async function seedRoles() {
  await upsert(
    'roles',
    [
      { name: 'pelapor', level: 1 },
      { name: 'sarpras', level: 2 },
      { name: 'superadmin', level: 3 },
    ],
    'name',
  );
  console.log('✓ roles');
}

async function seedPriorities() {
  await upsert(
    'priorities',
    [
      { name: 'Rendah', weight: 1 },
      { name: 'Sedang', weight: 2 },
      { name: 'Tinggi', weight: 3 },
      { name: 'Darurat', weight: 4 },
    ],
    'name',
  );
  console.log('✓ priorities');
}

async function seedMasterData() {
  const categoryNames = [
    'Pendingin Ruangan',
    'Elektronik',
    'Furnitur',
    'Penerangan',
    'Sanitasi',
  ];

  const locationList = [
    { name: 'Ruang 2.3', building: 'Gedung A' },
    { name: 'Ruang 3.2', building: 'Gedung A' },
    { name: 'Ruang 4.1', building: 'Gedung B' },
    { name: 'Lab Komputer 1', building: 'Gedung B' },
    { name: 'Aula Serbaguna', building: 'Gedung C' },
    { name: 'Perpustakaan', building: 'Gedung C' },
  ];

  const facilityMap = {
    'Ruang 2.3': [
      ['Pendingin Ruangan', 'AC'],
      ['Elektronik', 'Proyektor'],
      ['Furnitur', 'Kursi Kuliah'],
      ['Penerangan', 'Lampu TL'],
      ['Furnitur', 'Pintu Ruang'],
    ],
    'Ruang 3.2': [
      ['Pendingin Ruangan', 'AC'],
      ['Elektronik', 'Proyektor'],
      ['Furnitur', 'Meja Dosen'],
      ['Penerangan', 'Lampu TL'],
      ['Elektronik', 'Colokan Listrik'],
    ],
    'Ruang 4.1': [
      ['Pendingin Ruangan', 'AC'],
      ['Elektronik', 'Proyektor'],
      ['Furnitur', 'Kursi Kuliah'],
      ['Penerangan', 'Lampu TL'],
      ['Furnitur', 'Papan Tulis'],
    ],
    'Lab Komputer 1': [
      ['Pendingin Ruangan', 'AC'],
      ['Elektronik', 'Komputer Praktikum'],
      ['Elektronik', 'Proyektor'],
      ['Penerangan', 'Lampu TL'],
      ['Elektronik', 'Switch Jaringan'],
    ],
    'Aula Serbaguna': [
      ['Pendingin Ruangan', 'AC'],
      ['Elektronik', 'Sound System'],
      ['Furnitur', 'Kursi Lipat'],
      ['Penerangan', 'Lampu Sorot'],
      ['Sanitasi', 'Kran Air'],
    ],
    Perpustakaan: [
      ['Pendingin Ruangan', 'AC'],
      ['Furnitur', 'Rak Buku'],
      ['Penerangan', 'Lampu TL'],
      ['Elektronik', 'Komputer Katalog'],
      ['Sanitasi', 'Wastafel'],
    ],
  };

  await upsert('facility_categories', categoryNames.map((name) => ({ name })), 'name');
  await upsert('locations', locationList, 'name');

  const [{ data: categories, error: categoryError }, { data: locations, error: locationError }] =
    await Promise.all([
      db.from('facility_categories').select('id, name'),
      db.from('locations').select('id, name'),
    ]);

  if (categoryError) throw categoryError;
  if (locationError) throw locationError;

  const categoryId = new Map(categories.map((row) => [row.name, row.id]));
  const locationId = new Map(locations.map((row) => [row.name, row.id]));

  const facilities = [];
  for (const [locationName, items] of Object.entries(facilityMap)) {
    for (const [categoryName, facilityName] of items) {
      facilities.push({
        location_id: locationId.get(locationName),
        category_id: categoryId.get(categoryName),
        name: facilityName,
        is_active: true,
      });
    }
  }

  const { error } = await db
    .from('facilities')
    .upsert(facilities, { onConflict: 'location_id,name', ignoreDuplicates: false });
  if (error) throw new Error(`facilities: ${error.message}`);

  console.log('✓ master data');
}

async function seedUsers() {
  const { data: roles, error } = await db.from('roles').select('id, name');
  if (error) throw error;

  const roleId = new Map(roles.map((row) => [row.name, row.id]));
  const superadminPassword = process.env.SUPERADMIN_INITIAL_PASSWORD || 'Superadmin123!';
  const demoPassword = process.env.DEMO_PASSWORD || 'Password123!';

  const users = [
    {
      username: 'superadmin',
      name: 'Superadmin Kampus',
      email: 'superadmin@smartcampus.test',
      password: superadminPassword,
      role: 'superadmin',
    },
    {
      username: 'sarpras',
      name: 'Pak Andri - Sarpras',
      email: 'sarpras@smartcampus.test',
      password: demoPassword,
      role: 'sarpras',
    },
    {
      username: 'pelapor1',
      name: 'Rina Mahasiswa',
      email: 'rina@smartcampus.test',
      password: demoPassword,
      role: 'pelapor',
    },
    {
      username: 'pelapor2',
      name: 'Budi Mahasiswa',
      email: 'budi@smartcampus.test',
      password: demoPassword,
      role: 'pelapor',
    },
  ];

  for (const user of users) {
    const { data: existing } = await db
      .from('users')
      .select('id')
      .eq('username', user.username)
      .maybeSingle();

    if (existing) continue;

    const passwordHash = await bcrypt.hash(user.password, 10);
    const { error: insertError } = await db.from('users').insert({
      username: user.username,
      name: user.name,
      email: user.email,
      password_hash: passwordHash,
      role_id: roleId.get(user.role),
      is_active: true,
      email_verified_at: new Date().toISOString(),
    });

    if (insertError) throw new Error(`users: ${insertError.message}`);
  }

  console.log('✓ users');
}

async function seedBucket() {
  const { data } = await db.storage.getBucket(bucket);
  if (data) {
    console.log(`✓ bucket ${bucket}`);
    return;
  }

  const { error } = await db.storage.createBucket(bucket, { public: false });
  if (error && !/already exists/i.test(error.message)) {
    throw new Error(`bucket: ${error.message}`);
  }
  console.log(`✓ bucket ${bucket}`);
}

async function main() {
  console.log('Seed Smart Campus Reporting →', url);
  await seedRoles();
  await seedPriorities();
  await seedMasterData();
  await seedUsers();
  await seedBucket();
  console.log('\nSelesai. Akun demo:');
  console.log('  superadmin / Superadmin123!  (atau SUPERADMIN_INITIAL_PASSWORD)');
  console.log('  sarpras    / Password123!');
  console.log('  pelapor1   / Password123!');
  console.log('  pelapor2   / Password123!');
}

main().catch((error) => {
  console.error('\nSeed gagal:', error.message);
  process.exit(1);
});
