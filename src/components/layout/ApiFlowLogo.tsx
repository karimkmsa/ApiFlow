'use client';

interface ApiFlowLogoProps {
  variant?: 'full' | 'mark';
  height?: number;
  className?: string;
}

export function ApiFlowLogo({
  variant = 'full',
  height = 24,
  className = '',
}: ApiFlowLogoProps) {
  if (variant === 'mark') {
    return (
      <img
        src="/logo-mark.jpeg"
        alt="ApiFlow"
        style={{ height: `${height}px`, width: `${height}px` }}
        className={`inline-block shrink-0 rounded-md object-contain select-none ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 select-none ${className}`}
    >
      <img
        src="/logo-mark.jpeg"
        alt="ApiFlow"
        style={{ height: `${height}px`, width: `${height}px` }}
        className="block shrink-0 rounded-md object-contain"
      />
      <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
        Api<span className="text-sky-400">Flow</span>
      </span>
    </span>
  );
}