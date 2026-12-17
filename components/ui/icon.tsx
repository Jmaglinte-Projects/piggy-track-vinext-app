import type { SVGProps } from "react";

export type IconName =
  | "farm"
  | "viewer"
  | "weight"
  | "overdue"
  | "paid"
  | "medicine"
  | "vitamins"
  | "vaccines"
  | "search"
  | "dashboard"
  | "batches"
  | "pigs"
  | "expenses"
  | "feed"
  | "sales"
  | "buyers"
  | "reports"
  | "settings"
  | "menu"
  | "chevron"
  | "trend"
  | "wallet"
  | "receipt"
  | "calendar"
  | "plus"
  | "arrow"
  | "close";

const paths: Record<IconName, React.ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  batches: <path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5" />,
  farm: <path d="M3 21V8l9-5 9 5v13H3ZM7 21V11h10v10M7 15h10M7 18h10" />,
  viewer: (
    <>
      <path d="M2 12Q12-4 22 12Q12 28 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  weight: (
    <>
      <path d="M6 8h12l3 13H3Z" />
      <circle cx="12" cy="5" r="3" />
    </>
  ),
  overdue: (
    <>
      <path d="M9 20H3V5h17v4M7 3v4m9-4v4M3 10h9m5 4v3l2 1" />
      <circle cx="17" cy="17" r="5" />
    </>
  ),
  paid: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  medicine: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
  vitamins: <path d="M4 13 13 4a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7ZM9 9l6 6" />,
  vaccines: <path d="m3 21 5-5m-3-3 9-9 6 6-9 9zM12 2l10 10M17 7l4-4m-2-2 4 4M9 9l2 2" />,
  search: (
    <>
      <circle cx="10" cy="10" r="7" />
      <path d="m15 15 6 6" />
    </>
  ),
  pigs: (
    <>
      <path d="M7 6Q9 5 12 5T17 6L21 3Q23 8 20 10Q21 12 21 14C21 19 17 21 12 21S3 19 3 14Q3 12 4 10Q1 8 3 3Z" />
      <path d="M8 10.5v.4m8-.4v.4" />
      <rect x="7.5" y="13" width="9" height="5.5" rx="2.75" />
      <path d="M10.5 15.5v.5m3-.5v.5" />
    </>
  ),
  expenses: (
    <>
      <path d="M4 3h16v18H4z" />
      <path d="M8 7h8M8 11h8M8 15h4" />
    </>
  ),
  feed: (
    <path d="M3 21 18 6m-4 4q-1-7 7-7 0 8-7 7Zm-4 4q-6-3-3-10 6 4 3 10Zm0 0q3 6 10 3-4-6-10-3Zm-4 4q-5-2-4-8 5 2 4 8Zm0 0q2 5 8 4-2-5-8-4Z" />
  ),
  sales: (
    <>
      <circle cx="15" cy="6" r="4" />
      <path d="M2 12h4v9H2zM6 13h5l3 2h4a2 2 0 0 1 0 4l-7 2-5-2m5-3 3-1" />
    </>
  ),
  buyers: (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0M16 11a4 4 0 0 1 4 4v6" />
    </>
  ),
  reports: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  trend: <path d="m3 17 6-6 4 4 8-9M15 6h6v6" />,
  wallet: (
    <>
      <path d="M3 6h15a3 3 0 0 1 3 3v10H5a2 2 0 0 1-2-2V6Z" />
      <path d="M3 6a3 3 0 0 1 3-3h11v3M16 12h5" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3v18l3-2 4 2 4-2 3 2V3l-3 2-4-2-4 2-3-2Z" />
      <path d="M9 9h6M9 13h6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
};

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
