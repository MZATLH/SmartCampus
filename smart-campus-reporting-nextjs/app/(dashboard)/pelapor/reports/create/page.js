import Link from 'next/link';
import PageShell from '@/components/PageShell';
import Icon from '@/components/Icon';
import CreateReportForm from '@/components/CreateReportForm';
import { requireUser } from '@/lib/auth';
import { getFacilities } from '@/lib/data';

export const metadata = { title: 'Buat Laporan' };

export default async function CreateReportPage({ searchParams }) {
  await requireUser('pelapor');
  const params = (await searchParams) || {};
  const facilities = await getFacilities({ activeOnly: true });

  const sorted = [...facilities].sort((a, b) => {
    const left = `${a.category?.name || ''} ${a.location?.name || ''} ${a.name}`;
    const right = `${b.category?.name || ''} ${b.location?.name || ''} ${b.name}`;
    return left.localeCompare(right);
  });

  const groupMap = new Map();
  for (const facility of sorted) {
    const key = facility.category?.name || 'Lainnya';
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(facility);
  }

  const groups = [...groupMap.entries()].map(([name, items]) => ({ name, items }));
  const facilityTypes = [...new Set(facilities.map((facility) => facility.name).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b),
  );
  const maxPhotoMb = Math.round((Number(process.env.REPORT_MAX_PHOTO_KB || 5120) / 1024) * 10) / 10;
  const idempotencyKey = globalThis.crypto.randomUUID();

  return (
    <PageShell
      title="Buat Laporan"
      success={params.success}
      error={params.error}
      actions={
        <Link href="/laporan" className="btn-secondary btn-sm">
          <Icon name="list" className="h-4 w-4" /> Laporan Publik
        </Link>
      }
    >
      <div className="mx-auto max-w-3xl">
        <CreateReportForm
          groups={groups}
          facilityTypes={facilityTypes}
          idempotencyKey={idempotencyKey}
          maxPhotoMb={maxPhotoMb}
        />
      </div>
    </PageShell>
  );
}
