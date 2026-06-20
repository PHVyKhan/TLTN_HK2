export const parseAnyDate = (dateStr?: string | null): Date | null => {
  if (!dateStr) return null;
  const parts = dateStr.split(' ');
  if (parts.length === 2 && parts[0].includes('/')) {
    const [d, m, y] = parts[0].split('/');
    const [hr, min, sec] = parts[1].split(':');
    return new Date(Number(y), Number(m) - 1, Number(d), Number(hr) || 0, Number(min) || 0, Number(sec) || 0);
  }
  return new Date(dateStr);
};

export const formatDateTime = (iso?: string | null): string => {
  const d = parseAnyDate(iso);
  if (!d || isNaN(d.getTime())) return '--';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatDateOnly = (iso?: string | null): string => {
  const d = parseAnyDate(iso);
  if (!d || isNaN(d.getTime())) return '--';
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
