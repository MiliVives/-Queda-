export function WaveDecoration({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ""}`}
      viewBox="0 0 400 160"
      preserveAspectRatio="none"
      fill="none"
    >
      <path
        d="M-20,45 C50,15 90,85 160,55 C230,25 270,95 340,65 C380,48 400,55 420,50"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.22"
      />
      <path
        d="M-20,105 C60,75 110,145 190,115 C270,85 310,140 420,120"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.14"
      />
    </svg>
  );
}
