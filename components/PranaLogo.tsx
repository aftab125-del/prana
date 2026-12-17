"use client";

export function PranaLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="16" fill="#14532D" />
      <path
        d="M32 10L49 17.5V31C49 42.3 41.7 51.6 32 54.5C22.3 51.6 15 42.3 15 31V17.5L32 10Z"
        stroke="#ECFDF5"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M32 20C27.5 24.5 25.5 29 25.5 33.5C25.5 37.3 28.4 40 32 40C35.6 40 38.5 37.3 38.5 33.5C38.5 29 36.5 24.5 32 20Z"
        stroke="#F59E0B"
        strokeWidth="2.75"
        strokeLinejoin="round"
      />
      <path
        d="M32 27V39"
        stroke="#ECFDF5"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
