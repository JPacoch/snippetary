interface AppLogoProps {
  size?: number;
  className?: string;
}

export function AppLogo({ size = 24, className = "" }: AppLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="snippetary-logo-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6C79E6" />
          <stop offset="52%" stopColor="#5562CE" />
          <stop offset="100%" stopColor="#3B45A8" />
        </linearGradient>
        <linearGradient id="snippetary-logo-rim" x1="32" y1="2" x2="32" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#snippetary-logo-bg)" />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="url(#snippetary-logo-rim)" strokeWidth="1.5" />
      <path
        d="M38.5 16.5L25.5 47.5"
        stroke="#FFFFFF"
        strokeWidth="6.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
