export function Spinner({ size = 24, className = '' }) {
  return (
    <svg
      className={`spin ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

export function SkeletonLine({ width = '100%', height = 14, style = {} }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: 6, ...style }}
    />
  );
}

export function SkeletonCard({ height = 120 }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <SkeletonLine width="40%" height={12} style={{ marginBottom: 12 }} />
      <SkeletonLine width="70%" height={28} style={{ marginBottom: 10 }} />
      <SkeletonLine width="55%" height={12} />
    </div>
  );
}

export function ChartSkeleton({ height = 300 }) {
  return (
    <div className="card" style={{ padding: 20, height }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <SkeletonLine width="30%" height={18} />
        <SkeletonLine width="20%" height={18} />
      </div>
      <SkeletonLine width="100%" height={height - 100} style={{ borderRadius: 8 }} />
    </div>
  );
}

export default function Loader({ text = 'Loading…' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 40, color: 'var(--text-muted)' }}>
      <Spinner size={32} />
      <span style={{ fontSize: '0.875rem' }}>{text}</span>
    </div>
  );
}
