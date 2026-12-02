import Sidebar from '@/components/Sidebar';
import { requireUser } from '@/lib/auth';
import { getUnreadCount } from '@/lib/data';

export default async function DashboardLayout({ children }) {
  const user = await requireUser();
  const unread = await getUnreadCount(user.id);

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar user={user} unread={unread} />
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <footer className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-400">
          Smart Campus Reporting · {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
}
