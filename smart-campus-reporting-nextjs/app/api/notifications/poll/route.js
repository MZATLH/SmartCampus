import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { pollNotifications } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ unread: 0, items: [] }, { status: 401 });
  }

  const data = await pollNotifications(user.id);
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
