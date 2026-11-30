/** Placeholder mark, not a logo: a magnifying glass over one brick. It takes the colour of the
    text beside it, so it never puts copper anywhere but a button. Replace when Peter signs off a mark. */
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="7" stroke="currentColor" strokeWidth="2" />
      <rect x="7.6" y="7.6" width="5.8" height="5.8" rx="1.5" fill="currentColor" />
      <path d="M16 16l5.2 5.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
