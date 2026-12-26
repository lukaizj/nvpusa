import type {
  ArchiveFilter,
  Creator,
  PoolMode,
  SortKey,
} from '../types';

export interface FilterDef {
  id: ArchiveFilter;
  label: string;
  hint: string;
}

export const FILTER_DEFS: FilterDef[] = [
  { id: 'all', label: '全部在线', hint: '当季还在营业的档案' },
  { id: 'hot', label: '人气榜', hint: '被点开次数最多的一批' },
  { id: 'verified', label: '蓝标认证', hint: '在线且带官方蓝标的账号' },
  { id: 'top', label: '50万+', hint: '五百万粉级头部也不少见' },
  { id: 'tenplus', label: '10万+', hint: '十万关注起步的熟面孔' },
  { id: 'recent', label: '最近归档', hint: '按归档时间从新到旧' },
  { id: 'graveyard', label: '赛博坟场', hint: '已封禁或注销的旧档案' },
];

export const SORT_DEFS: { value: SortKey; label: string }[] = [
  { value: 'followers-desc', label: '关注者从多到少' },
  { value: 'followers-asc', label: '关注者从少到多' },
  { value: 'name-asc', label: '昵称 A → Z' },
  { value: 'recent', label: '归档时间最近' },
  { value: 'popular-desc', label: '人气从高到低' },
  { value: 'popular-asc', label: '人气从低到高' },
];

export interface PoolDef {
  id: PoolMode;
  label: string;
  hint: string;
}

export const POOL_DEFS: PoolDef[] = [
  { id: 'all', label: '全部在线', hint: '全部在线创作者，手气全开' },
  { id: 'verified', label: '蓝标认证', hint: '只摇带蓝标的账号' },
  { id: 'top', label: '50万+', hint: '只摇头部大号' },
  { id: 'mid', label: '10–50万', hint: '中间梯队，宝藏密度高' },
  { id: 'rising', label: '10万以下', hint: '小体量，新鲜感优先' },
];

function haystack(creator: Creator): string {
  return `${creator.name} ${creator.handle} ${creator.bio}`.toLocaleLowerCase();
}

function matchesKeyword(creator: Creator, keyword: string): boolean {
  const q = keyword.trim().toLocaleLowerCase();
  if (!q) return true;
  return haystack(creator).includes(q);
}

export function sortCreators(list: Creator[], sort: SortKey): Creator[] {
  const out = [...list];
  out.sort((a, b) => {
    switch (sort) {
      case 'popular-desc':
        return b.clicks - a.clicks || b.followers - a.followers;
      case 'popular-asc':
        return a.clicks - b.clicks || a.followers - b.followers;
      case 'followers-asc':
        return a.followers - b.followers || a.name.localeCompare(b.name, 'zh-CN');
      case 'name-asc':
        return a.name.localeCompare(b.name, 'zh-CN') || a.handle.localeCompare(b.handle);
      case 'recent':
        return (
          (Date.parse(b.backedUpAt) || 0) - (Date.parse(a.backedUpAt) || 0) ||
          b.id.localeCompare(a.id)
        );
      case 'followers-desc':
      default:
        return b.followers - a.followers || b.clicks - a.clicks;
    }
  });
  return out;
}

export function filterCreators(
  creators: Creator[],
  filter: ArchiveFilter,
  query: string,
  sort: SortKey,
): Creator[] {
  const q = query.trim().toLocaleLowerCase();
  const filtered = creators.filter((creator) => {
    const active = creator.status === 0;
    switch (filter) {
      case 'all':
        if (!active) return false;
        break;
      case 'hot':
        if (!active || creator.clicks <= 0) return false;
        break;
      case 'verified':
        if (!active || !creator.verified) return false;
        break;
      case 'top':
        if (!active || creator.followers < 500_000) return false;
        break;
      case 'tenplus':
        if (!active || creator.followers < 100_000) return false;
        break;
      case 'recent':
        if (!active) return false;
        break;
      case 'graveyard':
        if (active) return false;
        break;
    }
    if (q && !haystack(creator).includes(q)) return false;
    return true;
  });
  return sortCreators(filtered, sort);
}

export function countFilters(creators: Creator[]): Record<ArchiveFilter, number> {
  const counts: Record<ArchiveFilter, number> = {
    all: 0,
    hot: 0,
    verified: 0,
    top: 0,
    tenplus: 0,
    recent: 0,
    graveyard: 0,
  };
  for (const creator of creators) {
    const active = creator.status === 0;
    if (!active) {
      counts.graveyard += 1;
      continue;
    }
    counts.all += 1;
    counts.recent += 1;
    if (creator.clicks > 0) counts.hot += 1;
    if (creator.verified) counts.verified += 1;
    if (creator.followers >= 500_000) counts.top += 1;
    if (creator.followers >= 100_000) counts.tenplus += 1;
  }
  return counts;
}

export function defaultSortFor(filter: ArchiveFilter): SortKey {
  if (filter === 'hot') return 'popular-desc';
  if (filter === 'recent') return 'recent';
  if (filter === 'graveyard') return 'followers-desc';
  return 'followers-desc';
}

export function buildPool(
  creators: Creator[],
  mode: PoolMode,
  keyword = '',
): Creator[] {
  return creators.filter((creator) => {
    if (creator.status !== 0) return false;
    if (!matchesKeyword(creator, keyword)) return false;
    switch (mode) {
      case 'verified':
        return creator.verified;
      case 'top':
        return creator.followers >= 500_000;
      case 'mid':
        return creator.followers >= 100_000 && creator.followers < 500_000;
      case 'rising':
        return creator.followers >= 0 && creator.followers < 100_000;
      case 'all':
      default:
        return true;
    }
  });
}

export function countPools(
  creators: Creator[],
  keyword = '',
): Record<PoolMode, number> {
  const counts: Record<PoolMode, number> = {
    all: 0,
    verified: 0,
    top: 0,
    mid: 0,
    rising: 0,
  };
  for (const creator of creators) {
    if (creator.status !== 0 || !matchesKeyword(creator, keyword)) continue;
    counts.all += 1;
    if (creator.verified) counts.verified += 1;
    if (creator.followers >= 500_000) counts.top += 1;
    else if (creator.followers >= 100_000) counts.mid += 1;
    else counts.rising += 1;
  }
  return counts;
}

export function pickRandom(
  pool: Creator[],
  excludeId?: string,
  rng: () => number = Math.random,
): Creator | null {
  if (!pool.length) return null;
  const candidates =
    pool.length > 1 && excludeId ? pool.filter((item) => item.id !== excludeId) : pool;
  const available = candidates.length ? candidates : pool;
  const index = Math.min(Math.floor(rng() * available.length), available.length - 1);
  return available[index];
}

const CURATED_SAMPLE_HANDLES = new Set([
  'yum_707',
  'acupsluttt',
  'anaimiya',
  'kiri_amari',
  'hkgirlkris',
  'xmeow7',
  'vasileva1122',
  'sexcat07',
  'svj798ds',
  'dognine_',
  'silkysuki_',
  'kittyovo133',
]);

const SAMPLE_EXCLUDE_PATTERN =
  /口令|外围|原味|女摄|约拍|自助入群|自助机器人|vx|zfb|微信|原创女主|\bdom\b|wanimal|高端|私人订制|推广|代拍|寄拍|接定制|预览群|淘宝店铺|付费|🚪|分身版/i;

export function dailyDeck(creators: Creator[], dateKey: string, size = 8): Creator[] {
  const handpicked = creators
    .filter(
      (creator) =>
        creator.status === 0 &&
        creator.cover &&
        creator.avatar &&
        creator.clicks > 0 &&
        CURATED_SAMPLE_HANDLES.has(creator.handle.toLowerCase()),
    )
    .sort((a, b) => b.clicks - a.clicks || b.followers - a.followers);

  const curated = creators
    .filter(
      (creator) =>
        creator.status === 0 &&
        creator.verified &&
        creator.cover &&
        creator.avatar &&
        creator.clicks > 0 &&
        !SAMPLE_EXCLUDE_PATTERN.test(`${creator.name} ${creator.bio}`),
    )
    .sort((a, b) => b.clicks - a.clicks || b.followers - a.followers)
    .slice(0, 36);

  const eligible =
    handpicked.length >= 3
      ? handpicked
      : curated.length >= 3
        ? curated
        : creators
            .filter((creator) => creator.status === 0 && creator.cover && creator.clicks > 0)
            .sort((a, b) => b.clicks - a.clicks || b.followers - a.followers)
            .slice(0, 48);

  if (!eligible.length) return creators.filter((c) => c.status === 0 && c.cover).slice(0, size);
  let seed = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    seed ^= dateKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const start = Math.abs(seed) % eligible.length;
  const targetSize = Math.min(size, eligible.length);
  const deck = [eligible[start]];
  for (const offset of [5, 11, 17, 23, 29, 31, 3, 7, 13, 19]) {
    if (deck.length >= targetSize) break;
    const candidate = eligible[(start + offset) % eligible.length];
    if (candidate && deck.every((item) => item.id !== candidate.id)) deck.push(candidate);
  }
  for (const candidate of eligible) {
    if (deck.length >= targetSize) break;
    if (deck.every((item) => item.id !== candidate.id)) deck.push(candidate);
  }
  return deck.slice(0, targetSize);
}
