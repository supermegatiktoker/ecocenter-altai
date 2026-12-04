export default function EcoMark({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 52 52" fill="none" aria-hidden="true">
    <rect width="52" height="52" rx="14" fill="currentColor" />
    <path d="M10 34 22 17l7 9 5-7 9 15H10Z" stroke="var(--mark-line,#122b21)" strokeWidth="1.7" strokeLinejoin="round" />
    <path d="M22 17c0-5 4-8 9-8-1 6-4 9-9 10m-9 20h26" stroke="var(--mark-line,#122b21)" strokeWidth="1.7" strokeLinecap="round" />
  </svg>;
}

