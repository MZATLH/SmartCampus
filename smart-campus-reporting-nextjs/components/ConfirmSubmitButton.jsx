'use client';

export default function ConfirmSubmitButton({
  message = 'Lanjutkan tindakan ini?',
  className = 'btn-ghost btn-sm',
  children,
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
