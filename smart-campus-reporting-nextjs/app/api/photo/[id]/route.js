import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db, storageBucket } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse('Unauthorized', { status: 401 });

  const { id } = await params;
  const { data: report } = await db
    .from('reports')
    .select('id, reporter_id, photo_path')
    .eq('id', id)
    .maybeSingle();

  if (!report?.photo_path) return new NextResponse('Not found', { status: 404 });

  let allowed = ['sarpras', 'superadmin'].includes(user.role_name) || report.reporter_id === user.id;

  if (!allowed) {
    const { data: supporter } = await db
      .from('report_supporters')
      .select('id')
      .eq('report_id', report.id)
      .eq('user_id', user.id)
      .maybeSingle();
    allowed = Boolean(supporter);
  }

  if (!allowed) return new NextResponse('Forbidden', { status: 403 });

  const { data: signed, error } = await db.storage
    .from(storageBucket)
    .createSignedUrl(report.photo_path, 120);

  if (error || !signed?.signedUrl) {
    return new NextResponse('Foto tidak tersedia.', { status: 404 });
  }

  return NextResponse.redirect(signed.signedUrl, {
    headers: { 'Cache-Control': 'private, max-age=60' },
  });
}
