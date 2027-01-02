/** Line icons drawn on a 24 × 24 grid. They take the text colour of their parent. */
const ICONS = {
  "cloud-rain": (
    <path d="M6 14C3 14 2 11 4 8.5 5 7 6.8 7 7.5 7.2c.5-3.6 5.8-4.1 7.9-.8 4.1-.5 6.6 1.9 5.6 5.4-.5 1.5-1.9 2.2-3.5 2.2ZM8 17l-1.3 2.5M13 17l-1.3 2.5M18 17l-1.3 2.5" />
  ),
  route: (
    <>
      <circle cx="5" cy="5.5" r="2.5" />
      <circle cx="19" cy="18.5" r="2.5" />
      <path d="M5 8v6q0 4.5 5 4.5h6.5M19 16v-6q0-4.5-5-4.5H7.5" />
    </>
  ),
  report: <path d="M5 3h10l5 5v13H5ZM15 3v5h5M8 12h9M8 16h7" />,
  bolt: <path d="M13 2.5 5 13h6.2l-.6 8.5 8.4-11h-6.4Z" />,
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5V18a8 3 0 0 0 16 0V5.5M4 9.7a8 3 0 0 0 16 0M4 13.9a8 3 0 0 0 16 0" />
    </>
  ),
  layers: (
    <path d="m12 3 9 4.5-9 4.5-9-4.5ZM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
  ),
  network: (
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="5" cy="5" r="2.5" />
      <circle cx="19" cy="5" r="2.5" />
      <circle cx="5" cy="19" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="m6.8 6.8 3.1 3.1M17.2 6.8l-3.1 3.1M6.8 17.2l3.1-3.1M17.2 17.2l-3.1-3.1" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M12 17v4M8 21h8M6 12l3-3 3 3 5-5" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h17" />
      <rect x="7" y="13" width="3" height="7" rx="1" />
      <rect x="12" y="8" width="3" height="12" rx="1" />
      <rect x="17" y="4" width="3" height="16" rx="1" />
    </>
  ),
  "arrow-right": <path d="M4 12h16M13 5l7 7-7 7" />,
  "arrow-up-right": <path d="M5 19 19 5M10 5h9v9" />,
};

export type IconName = keyof typeof ICONS;

interface PlatformIconProps {
  name: IconName;
  className?: string;
}

/** Decorative only: the text beside an icon carries the meaning. */
export default function PlatformIcon({ name, className }: PlatformIconProps) {
  return (
    <svg
      className={className}
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}
