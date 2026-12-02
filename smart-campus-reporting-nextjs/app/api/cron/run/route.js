import { NextResponse } from 'next/server';
import { deliverDue } from '@/lib/notifications';
import { cleanupPendingPhotos, recheckFailedChecks } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function authorized(request) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret) return false;
  return request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const notifications = await deliverDue(25);
    const ai = await recheckFailedChecks(5);
    const cleaned = await cleanupPendingPhotos();

    return NextResponse.json({
      ok: true,
      notifications,
      ai,
      cleaned_photos: cleaned,
      ran_at: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: String(error.message || error) },
      { status: 500 },
    );
  }
}
