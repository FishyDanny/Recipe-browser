interface BrandMarkProps {
  size?: number;
  className?: string;
}

/** The mortar-and-pestle mark, drawn inline so the header needs no image request. */
export function BrandMark({ size = 36, className = '' }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="8" fill="#b8472b" />
      <rect x="17.2" y="4.5" width="4.2" height="14" rx="2.1" transform="rotate(28 19.3 11.5)" fill="#faf6f0" />
      <path d="M5.5 15.5h21a10.5 9 0 0 1-21 0z" fill="#faf6f0" />
      <rect x="11" y="24.2" width="10" height="3" rx="1.5" fill="#faf6f0" />
    </svg>
  );
}
