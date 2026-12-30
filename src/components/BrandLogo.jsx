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
      <rect width="64" height="64" rx="16" fill="#111827" />
      <path
        d="M40 18H23.5C20.5 18 19 19.5 19 22.5V41.5C19 44.5 20.5 46 23.5 46H40"
        stroke="#FFFFFF"
        strokeWidth="7.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 32H46"
        stroke="#FFFFFF"
        strokeWidth="7.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
