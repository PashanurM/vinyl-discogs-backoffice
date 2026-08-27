const STYLES: Record<string, { bg: string; color: string; ring: string }> = {
  active: { bg: 'rgba(34, 197, 94, 0.18)', color: '#4ade80', ring: 'rgba(74, 222, 128, 0.55)' },
  available: { bg: 'rgba(34, 197, 94, 0.18)', color: '#4ade80', ring: 'rgba(74, 222, 128, 0.55)' },
  published: { bg: 'rgba(34, 197, 94, 0.18)', color: '#4ade80', ring: 'rgba(74, 222, 128, 0.55)' },
  success: { bg: 'rgba(34, 197, 94, 0.18)', color: '#4ade80', ring: 'rgba(74, 222, 128, 0.55)' },
  inactive: { bg: 'rgba(239, 68, 68, 0.18)', color: '#f87171', ring: 'rgba(248, 113, 113, 0.55)' },
  sold: { bg: 'rgba(239, 68, 68, 0.18)', color: '#f87171', ring: 'rgba(248, 113, 113, 0.55)' },
  failed: { bg: 'rgba(239, 68, 68, 0.18)', color: '#f87171', ring: 'rgba(248, 113, 113, 0.55)' },
  sync_error: { bg: 'rgba(239, 68, 68, 0.18)', color: '#f87171', ring: 'rgba(248, 113, 113, 0.55)' },
  out_of_stock: { bg: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', ring: 'rgba(251, 191, 36, 0.55)' },
  pending: { bg: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', ring: 'rgba(251, 191, 36, 0.55)' },
  reserved: { bg: 'rgba(96, 165, 250, 0.18)', color: '#93c5fd', ring: 'rgba(147, 197, 253, 0.55)' },
  not_published: { bg: 'rgba(148, 163, 184, 0.16)', color: '#cbd5e1', ring: 'rgba(148, 163, 184, 0.5)' },
  archived: { bg: 'rgba(148, 163, 184, 0.16)', color: '#cbd5e1', ring: 'rgba(148, 163, 184, 0.5)' },
  removed: { bg: 'rgba(148, 163, 184, 0.16)', color: '#cbd5e1', ring: 'rgba(148, 163, 184, 0.5)' },
  skipped: { bg: 'rgba(148, 163, 184, 0.16)', color: '#cbd5e1', ring: 'rgba(148, 163, 184, 0.5)' },
};

export function StatusBadge({ value }: { value?: string | null }) {
  if (!value) return null;
  const palette = STYLES[value] ?? STYLES.not_published;
  const label = value.replace(/_/g, ' ');

  return (
    <span
      className="vd-badge-wrap"
      style={{ display: 'inline-flex', width: 'fit-content', maxWidth: 'fit-content' }}
    >
      <span
        className="vd-badge"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          width: 'fit-content',
          maxWidth: 'fit-content',
          padding: '5px 10px 5px 8px',
          borderRadius: 999,
          background: palette.bg,
          color: palette.color,
          boxShadow: `inset 0 0 0 1px ${palette.ring}`,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.04em',
          lineHeight: 1,
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        <span
          className="vd-badge-dot"
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: palette.color,
            flexShrink: 0,
          }}
        />
        {label}
      </span>
    </span>
  );
}
