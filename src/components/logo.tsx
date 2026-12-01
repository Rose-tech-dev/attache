export function Logo({
  size = 40,
  withWordmark = true,
  className = "",
  wordmarkClassName = "",
}: {
  size?: number;
  withWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={"brand " + className}>
      <svg className="brand__mark" width={size} height={Math.round(size * 0.8)} viewBox="0 0 50 40" fill="none" aria-hidden="true">
        <path
          d="M19 13h-5a10 10 0 0 0 0 20h7a10 10 0 0 0 10-10v-3M31 27h5a10 10 0 0 0 0-20h-7a10 10 0 0 0-10 10v3"
          stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
        />
      </svg>
      {withWordmark && <span className={"brand__wordmark " + wordmarkClassName}>Attaché</span>}
    </span>
  );
}

export function LogoLockup({ width = 140, className = "" }: { width?: number; className?: string }) {
  return <Logo size={Math.round(width * 0.28)} className={className} />;
}
