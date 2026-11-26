import Link from "next/link";

type OurQuizBrandProps = {
  compact?: boolean;
  subtitle?: string;
  href?: string;
  className?: string;
};

export function OurQuizLogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="oq-grad" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
        <linearGradient id="oq-bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#101c2e" />
          <stop offset="100%" stopColor="#09111d" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#oq-bg)" stroke="url(#oq-grad)" strokeWidth="2" />
      {/* Stylized Q ring */}
      <circle cx="22.5" cy="22.5" r="10.5" stroke="url(#oq-grad)" strokeWidth="3.6" />
      {/* Adaptive spark tail of Q */}
      <path
        d="M28.5 28.5L36.5 36.5"
        stroke="#22d3ee"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      {/* Inner node dot */}
      <circle cx="22.5" cy="22.5" r="3.2" fill="#22d3ee" />
      {/* Top-right spark */}
      <circle cx="35.5" cy="12.5" r="2.2" fill="#14b8a6" />
    </svg>
  );
}

export function OurQuizBrand({
  compact = false,
  subtitle = "Platform Bank Soal Adaptif",
  href,
  className = "",
}: OurQuizBrandProps) {
  const content = (
    <div className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
      <OurQuizLogoMark size={compact ? 34 : 40} />
      <div className="flex flex-col leading-tight min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-bold tracking-tight text-slate-50 ${
              compact ? "text-base" : "text-lg"
            }`}
          >
            Our<span className="text-cyan-400">Quiz</span>
          </span>
          {!compact ? (
            <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              Adaptif
            </span>
          ) : null}
        </div>
        {!compact ? (
          <span className="mt-0.5 truncate text-[11px] text-slate-400">{subtitle}</span>
        ) : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
