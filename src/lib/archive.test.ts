import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Creator } from '../types';
import {
  buildPool,
  countFilters,
  countPools,
  dailyDeck,
  defaultSortFor,
  filterCreators,
  pickRandom,
  sortCreators,
} from './archive';
import { formatDate, formatShortDate } from './format';

function creator(overrides: Partial<Creator> & Pick<Creator, 'id' | 'handle'>): Creator {
  return {
    name: overrides.handle,
    avatar: '',
    cover: '',
    followers: 10_000,
    bio: '',
    verified: false,
    backedUpAt: '2026-08-14T00:00:00.000Z',
    syncedAt: '',
    status: 0,
    clicks: 0,
    clicksCard: 0,
    clicksTimeline: 0,
    clicksPick: 0,
    ...overrides,
  };
}

const sample: Creator[] = [
  creator({
    id: '1',
    handle: 'Alice',
    name: '爱丽丝',
    followers: 900_000,
    verified: true,
    clicks: 500,
    cover: '/media/covers/1.jpg',
    bio: 'Film photography and coffee',
    backedUpAt: '2026-08-10T00:00:00.000Z',
  }),
  creator({
    id: '2',
    handle: 'bob_cos',
    name: 'Bob',
    followers: 250_000,
    clicks: 0,
    bio: 'COSPLAY every weekend',
    backedUpAt: '2026-08-20T00:00:00.000Z',
  }),
  creator({
    id: '3',
    handle: 'rising_star',
    name: '小星',
    followers: 30_000,
    clicks: 20,
    bio: 'daily life',
    backedUpAt: '2026-08-15T00:00:00.000Z',
  }),
  creator({
    id: '4',
    handle: 'gone',
    name: '已注销的号',
    followers: 2_000_000,
    verified: true,
    clicks: 9999,
    status: 2,
    bio: 'cosplay archive',
  }),
];

describe('archive filtering and sorting', () => {
  it('separates the graveyard from active archive views', () => {
    const active = filterCreators(sample, 'all', '', 'followers-desc');
    expect(active.map((item) => item.id)).toEqual(['1', '2', '3']);
    expect(active.some((item) => item.id === '4')).toBe(false);

    const graveyard = filterCreators(sample, 'graveyard', '', 'followers-desc');
    expect(graveyard.map((item) => item.id)).toEqual(['4']);
  });

  it('filters by hot, verified, tier and keyword', () => {
    expect(filterCreators(sample, 'hot', '', 'followers-desc').map((item) => item.id)).toEqual([
      '1',
      '3',
    ]);
    expect(
      filterCreators(sample, 'verified', '', 'followers-desc').map((item) => item.id),
    ).toEqual(['1']);
    expect(filterCreators(sample, 'top', '', 'followers-desc').map((item) => item.id)).toEqual([
      '1',
    ]);
    expect(
      filterCreators(sample, 'tenplus', '', 'followers-desc').map((item) => item.id),
    ).toEqual(['1', '2']);
    expect(filterCreators(sample, 'all', 'cosplay', 'followers-desc').map((item) => item.id)).toEqual([
      '2',
    ]);
    expect(filterCreators(sample, 'all', 'COFFEE', 'followers-desc').map((item) => item.id)).toEqual([
      '1',
    ]);
    expect(filterCreators(sample, 'all', 'nothing-here', 'followers-desc')).toEqual([]);
  });

  it('sorts without mutating the source array', () => {
    const original = [...sample];
    expect(sortCreators(sample, 'followers-desc').map((item) => item.followers)).toEqual([
      2_000_000, 900_000, 250_000, 30_000,
    ]);
    expect(sortCreators(sample, 'popular-asc').slice(0, 3).map((item) => item.clicks)).toEqual([
      0, 20, 500,
    ]);
    expect(sample).toEqual(original);
    expect(defaultSortFor('hot')).toBe('popular-desc');
    expect(defaultSortFor('recent')).toBe('recent');
    expect(defaultSortFor('all')).toBe('followers-desc');
  });

  it('counts overlapping filters correctly', () => {
    expect(countFilters(sample)).toEqual({
      all: 3,
      hot: 2,
      verified: 1,
      top: 1,
      tenplus: 2,
      recent: 3,
      graveyard: 1,
    });
  });
});

describe('picker pools', () => {
  it('never includes graveyard accounts', () => {
    expect(buildPool(sample, 'all').map((item) => item.id)).toEqual(['1', '2', '3']);
    expect(buildPool(sample, 'verified').map((item) => item.id)).toEqual(['1']);
  });

  it('splits top / middle / rising tiers and respects keyword', () => {
    expect(buildPool(sample, 'top').map((item) => item.id)).toEqual(['1']);
    expect(buildPool(sample, 'mid').map((item) => item.id)).toEqual(['2']);
    expect(buildPool(sample, 'rising').map((item) => item.id)).toEqual(['3']);
    expect(buildPool(sample, 'all', 'cosplay').map((item) => item.id)).toEqual(['2']);
    expect(buildPool(sample, 'verified', 'daily')).toEqual([]);
    expect(countPools(sample, 'cosplay')).toEqual({
      all: 1,
      verified: 0,
      top: 0,
      mid: 1,
      rising: 0,
    });
  });

  it('excludes the current creator when choosing the next one', () => {
    const first = pickRandom(sample.slice(0, 3), undefined, () => 0);
    expect(first?.id).toBe('1');
    const next = pickRandom(sample.slice(0, 3), '1', () => 0);
    expect(next?.id).toBe('2');
    expect(pickRandom([], undefined)).toBeNull();
    expect(pickRandom([sample[0]], '1', () => 0.9)?.id).toBe('1');
  });

  it('builds a deterministic, unique daily deck', () => {
    const a = dailyDeck(sample, '2026-12-26');
    const b = dailyDeck(sample, '2026-12-26');
    expect(a.map((item) => item.id)).toEqual(b.map((item) => item.id));
    expect(new Set(a.map((item) => item.id)).size).toBe(a.length);
    expect(a.every((item) => item.status === 0 && item.cover && item.clicks > 0)).toBe(true);
  });
});

describe('shipped archive integrity', () => {
  const root = new URL('../../public/', import.meta.url);
  const creators = JSON.parse(
    readFileSync(new URL('data/creators.json', root), 'utf8'),
  ) as Creator[];
  const meta = JSON.parse(readFileSync(new URL('data/meta.json', root), 'utf8')) as {
    total: number;
    active: number;
    graveyard: number;
    withCovers: number;
    withAvatars: number;
  };

  it('ships a normalized creator archive whose meta counts match the rows', () => {
    expect(creators).toHaveLength(meta.total);
    expect(meta.total).toBeGreaterThan(0);
    const counts = countFilters(creators);
    expect(counts.all).toBe(meta.active);
    expect(counts.graveyard).toBe(meta.graveyard);
    expect(counts.all + counts.graveyard).toBe(meta.total);
    expect(counts.verified).toBeGreaterThan(0);
    expect(counts.verified).toBeLessThanOrEqual(counts.all);
    expect(counts.hot).toBeGreaterThan(0);
    expect(counts.top).toBeGreaterThan(0);
    expect(creators.filter((item) => item.cover).length).toBe(meta.withCovers);
    expect(creators.filter((item) => item.avatar).length).toBe(meta.withAvatars);
    expect(new Set(creators.map((item) => item.handle.toLowerCase())).size).toBe(creators.length);
  });

  it('ships every referenced local avatar and cover file', () => {
    let avatars = 0;
    let covers = 0;
    for (const item of creators) {
      if (item.avatar) {
        expect(item.avatar.startsWith('/media/avatars/')).toBe(true);
        expect(existsSync(new URL(`.${item.avatar}`, root))).toBe(true);
        avatars += 1;
      }
      if (item.cover) {
        expect(item.cover.startsWith('/media/covers/')).toBe(true);
        expect(existsSync(new URL(`.${item.cover}`, root))).toBe(true);
        covers += 1;
      }
    }
    expect(avatars).toBe(meta.withAvatars);
    expect(covers).toBe(meta.withCovers);
    expect(avatars).toBeGreaterThan(0);
    expect(covers).toBeGreaterThan(0);
  });

  it('builds a full, unique, cover-backed daily sample from the real archive', () => {
    const deck = dailyDeck(creators, '2026-12-26');
    expect(deck).toHaveLength(8);
    expect(new Set(deck.map((item) => item.id)).size).toBe(8);
    for (const item of deck) {
      expect(item.status).toBe(0);
      expect(item.cover).toBeTruthy();
      expect(item.avatar).toBeTruthy();
      expect(item.clicks).toBeGreaterThan(0);
    }
  });
});

describe('formatDate and formatShortDate', () => {
  it('formats valid ISO dates in Asia/Shanghai and returns em-dash on invalid input', () => {
    expect(formatDate('2026-12-21T08:32:45.249Z')).toBe('2026/12/21');
    expect(formatShortDate('2026-12-21T08:32:45.249Z')).toBe('12/21');
    expect(formatDate('')).toBe('—');
    expect(formatShortDate('')).toBe('—');
    expect(formatShortDate('not-a-date')).toBe('—');
  });
});
