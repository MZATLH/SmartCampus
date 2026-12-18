'use client';

export function LogoMark({ variant = 'light', size = 36, className = '' }) {
  // variant: 'light' (blue S on white), 'dark' (white S on dark), 'app' (white S inside blue rounded square)
  const sColor = variant === 'light' ? '#2342F5' : '#FFFFFF';
  const pillColor = '#9CE314';

  if (variant === 'app') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="12" fill="#2342F5" />
        {/* Top arc of S */}
        <path
          d="M31.5 16.5C30.2 13.8 27.3 12 24 12C19.3 12 15.5 15.6 15.5 20.1C15.5 21.8 16.1 23.4 17.1 24.7"
          stroke="#FFFFFF"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        {/* Bottom arc of S */}
        <path
          d="M16.5 31.5C17.8 34.2 20.7 36 24 36C28.7 36 32.5 32.4 32.5 27.9C32.5 26.2 31.9 24.6 30.9 23.3"
          stroke="#FFFFFF"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        {/* Center lime green tilted pill */}
        <rect
          x="18.2"
          y="21.4"
          width="11.6"
          height="5.2"
          rx="2.6"
          transform="rotate(24 24 24)"
          fill={pillColor}
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top arc of S */}
      <path
        d="M33.5 15.5C31.8 12.2 28.2 10 24 10C18.2 10 13.5 14.5 13.5 20C13.5 22.1 14.2 24.1 15.5 25.7"
        stroke={sColor}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      {/* Bottom arc of S */}
      <path
        d="M14.5 32.5C16.2 35.8 19.8 38 24 38C29.8 38 34.5 33.5 34.5 28C34.5 25.9 33.8 23.9 32.5 22.3"
        stroke={sColor}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      {/* Center lime green tilted pill */}
      <rect
        x="17"
        y="21"
        width="14"
        height="6"
        rx="3"
        transform="rotate(24 24 24)"
        fill={pillColor}
      />
    </svg>
  );
}

export function BrandLogo({ variant = 'dark', subtitle = '', size = 36 }) {
  const textColor = variant === 'light' ? 'text-[#0D122B]' : 'text-white';
  const subColor = variant === 'light' ? 'text-slate-500' : 'text-blue-200/80';

  return (
    <div className="flex items-center gap-3">
      <LogoMark variant={variant === 'light' ? 'light' : 'app'} size={size} className="shrink-0" />
      <div className="min-w-0 leading-tight">
        <div className={`text-sm font-bold tracking-tight ${textColor}`}>
          Smart Campus Reporting
        </div>
        {subtitle ? (
          <div className={`truncate text-[11px] font-medium ${subColor}`}>
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  );
}
