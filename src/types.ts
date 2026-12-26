export type CreatorStatus = 0 | 1 | 2;

export interface Creator {
  id: string;
  handle: string;
  name: string;
  avatar: string;
  cover: string;
  followers: number;
  bio: string;
  verified: boolean;
  backedUpAt: string;
  syncedAt: string;
  status: CreatorStatus;
  clicks: number;
  clicksCard: number;
  clicksTimeline: number;
  clicksPick: number;
}

export interface ArchiveMeta {
  snapshotAt: string;
  total: number;
  active: number;
  verified: number;
  graveyard: number;
  withCovers: number;
  withAvatars: number;
  source: string;
}

export type ArchiveFilter =
  | 'all'
  | 'hot'
  | 'verified'
  | 'top'
  | 'tenplus'
  | 'recent'
  | 'graveyard';

export type SortKey =
  | 'popular-desc'
  | 'popular-asc'
  | 'followers-desc'
  | 'followers-asc'
  | 'name-asc'
  | 'recent';

export type PoolMode = 'all' | 'verified' | 'top' | 'mid' | 'rising';

export type PickPhase = 'idle' | 'rolling' | 'result';

export type MotionState = 'unavailable' | 'needs-permission' | 'on' | 'denied';
