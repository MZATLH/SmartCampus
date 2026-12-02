import Topbar from './Topbar';
import Flash from './Flash';

export default function PageShell({
  title,
  subtitle,
  actions,
  success,
  error,
  children,
  wide = false,
}) {
  return (
    <>
      <Topbar title={title} subtitle={subtitle} actions={actions} />
      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className={wide ? '' : ''}>
          <Flash success={success} error={error} />
          {children}
        </div>
      </main>
    </>
  );
}
