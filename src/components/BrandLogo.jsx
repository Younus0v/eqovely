export default function BrandLogo({ size = 34, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="eq-mark-bg" x1="4" y1="2" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#116B55" />
          <stop offset="100%" stopColor="#083B2E" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill="url(#eq-mark-bg)" />
      {/* Subtle inner highlight for crisp depth */}
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="16"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />
      {/* Interlocking left bridge-link */}
      <path
        d="M35.5 23.2C32.7 19.8 28.4 17.8 23.7 18.2C16.7 18.8 11.4 24.8 11.6 32C11.8 39.2 17.7 45.2 25 45.2C27.5 45.2 29.8 44.6 31.8 43.4"
        stroke="#FFFFFF"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M29 27.6C27.6 25.8 25.4 24.8 23 25.2C19.8 25.7 17.6 28.6 17.8 32C18 35.4 20.8 38.2 24.2 38.2"
        stroke="#A7F3D0"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Interlocking right bridge-link */}
      <path
        d="M28.5 40.8C31.3 44.2 35.6 46.2 40.3 45.8C47.3 45.2 52.6 39.2 52.4 32C52.2 24.8 46.3 18.8 39 18.8C36.5 18.8 34.2 19.4 32.2 20.6"
        stroke="#FFFFFF"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M35 36.4C36.4 38.2 38.6 39.2 41 38.8C44.2 38.3 46.4 35.4 46.2 32C46 28.6 43.2 25.8 39.8 25.8"
        stroke="#FCD34D"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Central exchange node */}
      <circle cx="32" cy="32" r="4.2" fill="#34D399" />
    </svg>
  );
}
