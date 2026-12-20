export function StatusBadge({ status }) {
  const slug = String(status || 'submitted')
    .toLowerCase()
    .replace(/\s+/g, '-');

  return (
    <span className={`status-pill ${slug}`} data-testid="project-status-badge">
      {status}
    </span>
  );
}

export function SdgBadge({ tag }) {
  const cls = tag === 'SDG 4' ? 'sdg4' : 'sdg9';
  const label = tag === 'SDG 4' ? 'SDG 4 · Quality Education' : 'SDG 9 · Innovation & Infra';
  return (
    <span className={`sdg-badge ${cls}`} data-testid={`sdg-badge-${tag.replace(/\s+/g, '').toLowerCase()}`}>
      {label}
    </span>
  );
}
