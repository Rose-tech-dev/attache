export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const parts = name.trim().split(/\s+/);
  const initials = ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  return <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.35 }}>{initials}</span>;
}
