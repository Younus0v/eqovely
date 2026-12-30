export default function BrandLogo({ size = 30, className = '' }) {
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
        <linearGradient id="eq-cube-bg" x1="4" y1="2" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#eq-cube-bg)" />
      {/* Top diamond facet */}
      <polygon points="32,14 48.5,23 32,32 15.5,23" fill="#FFFFFF" />
      {/* Left facet */}
      <polygon points="14.2,25 30.7,34 30.7,50.5 14.2,41.5" fill="#FFFFFF" fillOpacity="0.86" />
      {/* Right facet */}
      <polygon points="49.8,25 49.8,41.5 33.3,50.5 33.3,34" fill="#FFFFFF" fillOpacity="0.68" />
    </svg>
  );
}
