import type { ReactNode } from "react";

// Brand marks drawn as SVG so they sit on the page background without a white box.
const LOGOS: { name: string; svg: ReactNode }[] = [
  {
    name: "Google",
    svg: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z" />
      </svg>
    ),
  },
  {
    name: "Apple",
    svg: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#000" d="M17.05 12.54c-.03-2.7 2.2-4 2.3-4.06a4.94 4.94 0 0 0-3.9-2.11c-1.64-.17-3.22.98-4.06.98-.85 0-2.13-.96-3.51-.93a5.18 5.18 0 0 0-4.37 2.66c-1.88 3.26-.48 8.07 1.33 10.71.9 1.29 1.95 2.74 3.33 2.69 1.34-.05 1.85-.86 3.47-.86 1.61 0 2.07.86 3.49.83 1.44-.02 2.35-1.3 3.22-2.61a10.6 10.6 0 0 0 1.47-2.99 4.64 4.64 0 0 1-2.77-4.31zM14.4 4.6A4.71 4.71 0 0 0 15.48 1.2a4.8 4.8 0 0 0-3.11 1.6 4.48 4.48 0 0 0-1.11 3.28 3.96 3.96 0 0 0 3.14-1.49z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    svg: (
      <svg viewBox="0 0 28 20" aria-hidden="true">
        <path fill="#FF0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.8 0 14 0 14 0S5.2 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.2 20 14 20 14 20s8.8 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5c.6-2.2.6-6.9.6-6.9s0-4.7-.6-6.9z" />
        <path fill="#fff" d="M11.2 14.3 18.5 10l-7.3-4.3z" />
      </svg>
    ),
  },
  {
    name: "Spotify",
    svg: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="12" fill="#1ED760" />
        <g fill="none" stroke="#000" strokeLinecap="round">
          <path d="M5.6 8.6c4.1-1.3 9.4-1 12.9 1.1" strokeWidth="2.1" />
          <path d="M6.2 12.1c3.5-1 7.7-.6 10.9 1.3" strokeWidth="1.8" />
          <path d="M6.8 15.4c2.9-.7 6.1-.4 8.7 1.1" strokeWidth="1.5" />
        </g>
      </svg>
    ),
  },
];

/** A joke strip: everyone has used these, so the claim is true and promises nothing. */
export function UsedBy({ title, note }: { title: string; note: string }) {
  return (
    <div className="used-by">
      <p className="used-by__title">{title}</p>
      <ul className="used-by__list">
        {LOGOS.map((l) => (
          <li key={l.name} className="used-by__item">
            {l.svg}
            <span>{l.name}</span>
          </li>
        ))}
      </ul>
      <p className="used-by__note">{note}</p>
    </div>
  );
}
