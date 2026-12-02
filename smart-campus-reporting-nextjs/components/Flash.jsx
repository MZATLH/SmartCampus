import Icon from './Icon';

export default function Flash({ success, error }) {
  if (!success && !error) return null;

  if (error) {
    return (
      <div className="alert alert-error mb-5">
        <Icon name="alert" className="h-5 w-5 shrink-0" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="alert alert-success mb-5">
      <Icon name="check" className="h-5 w-5 shrink-0" />
      <p>{success}</p>
    </div>
  );
}
