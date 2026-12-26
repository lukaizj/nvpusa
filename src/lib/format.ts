export function formatCount(value: number): string {
  return Number(value || 0).toLocaleString('zh-CN');
}

export function formatFollowers(value: number): string {
  const n = Number(value || 0);
  if (n >= 1_000_000) {
    const digits = n >= 10_000_000 ? 0 : 1;
    return `${(n / 1_000_000).toFixed(digits).replace(/\.0$/, '')}M`;
  }
  if (n >= 1_000) {
    const digits = n >= 100_000 ? 0 : 1;
    return `${(n / 1_000).toFixed(digits).replace(/\.0$/, '')}K`;
  }
  return String(n);
}

export function formatDate(value: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatShortDate(value: string): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function statusLabel(status: number): string {
  if (status === 1) return '已封禁';
  if (status === 2) return '已注销';
  return '在线';
}

export function tierLabel(followers: number): string {
  if (followers >= 500_000) return '头部创作者';
  if (followers >= 100_000) return '知名创作者';
  return '潜力新人';
}

export function fileNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function hashCode(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function assetUrl(path: string): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

export function xProfileUrl(handle: string): string {
  return `https://x.com/${encodeURIComponent(handle)}`;
}
