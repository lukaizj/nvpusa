import {
  ArrowDown,
  ChevronDown,
  Dices,
  Search,
  X as CloseIcon,
} from 'lucide-react';
import type { RefObject } from 'react';
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  countFilters,
  defaultSortFor,
  FILTER_DEFS,
  filterCreators,
  SORT_DEFS,
} from '../lib/archive';
import { formatCount } from '../lib/format';
import type {
  ArchiveFilter,
  Creator,
  SortKey,
} from '../types';
import { CreatorCard } from './CreatorCard';
import { DotWordmark, LedDot, Ruler } from './DotMatrix';

const PAGE_SIZE = 24;

interface ArchiveSectionProps {
  creators: Creator[];
  total: number;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onOpenCreator: (creator: Creator) => void;
  onPick: () => void;
}

export function ArchiveSection({
  creators,
  total,
  searchInputRef,
  onOpenCreator,
  onPick,
}: ArchiveSectionProps) {
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [sort, setSort] = useState<SortKey>('followers-desc');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(() => countFilters(creators), [creators]);
  const filtered = useMemo(
    () => filterCreators(creators, filter, deferredQuery, sort),
    [creators, filter, deferredQuery, sort],
  );
  const visible = filtered.slice(0, visibleCount);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filter, sort, deferredQuery]);

  const selectFilter = (next: ArchiveFilter) => {
    setFilter(next);
    setSort(defaultSortFor(next));
  };

  const resetAll = () => {
    setFilter('all');
    setSort('followers-desc');
    setQuery('');
  };

  const activeFilterMeta = FILTER_DEFS.find((item) => item.id === filter) ?? FILTER_DEFS[0];
  const activeSortLabel = SORT_DEFS.find((item) => item.value === sort)?.label ?? '默认排序';
  const endShown = Math.min(visibleCount, filtered.length);

  return (
    <section className="archive" id="archive" aria-labelledby="archive-title">
      <div className="archive__inner">
        <div className="archive__masthead">
          <div className="archive__heading">
            <div className="archive__kicker-row">
              <span className="mono-label">03 // DIRECTORY</span>
              <LedDot tone="on" />
            </div>
            <h2 id="archive-title">整本花名册</h2>
            <p className="archive__sub">
              本地收录 {formatCount(total)} 份静态归档。按分类筛，或直接搜昵称、@账号与简介关键词。
            </p>
          </div>

          <div className="archive__search-wrap">
            <label className="search-box" htmlFor="archive-search">
              <Search size={16} aria-hidden="true" />
              <input
                ref={searchInputRef}
                id="archive-search"
                type="search"
                placeholder="搜昵称、@账号或简介关键词…"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className="search-box__clear"
                  onClick={() => {
                    setQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="清空搜索"
                >
                  <CloseIcon size={15} aria-hidden="true" />
                </button>
              ) : (
                <kbd>/</kbd>
              )}
            </label>
            <p className="archive__search-note">按 / 随时回到搜索框</p>
          </div>
        </div>

        <Ruler />

        <div className="archive__toolbar" aria-label="档案筛选与排序">
          <div className="archive__tabs" role="group" aria-label="档案分类">
            {FILTER_DEFS.map((item) => {
              const active = filter === item.id;
              const grave = item.id === 'graveyard';
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`filter-tab${active ? ' is-active' : ''}${grave ? ' filter-tab--grave' : ''}`}
                  aria-pressed={active}
                  title={item.hint}
                  onClick={() => selectFilter(item.id)}
                >
                  <span className="filter-tab__label">{item.label}</span>
                  <span className="filter-tab__count">{formatCount(counts[item.id])}</span>
                </button>
              );
            })}
          </div>

          <div className="archive__tools-right">
            <div className="archive__sort">
              <label htmlFor="archive-sort" className="sr-only">
                排序方式
              </label>
              <div className="select-wrap">
                <select
                  id="archive-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  aria-label={`排序方式，当前为${activeSortLabel}`}
                >
                  {SORT_DEFS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </div>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--compact"
              onClick={onPick}
            >
              <Dices size={14} aria-hidden="true" />
              <span>手气抽选</span>
            </button>
          </div>
        </div>

        <div className="archive__resultbar">
          <div className="archive__result-copy" role="status" aria-live="polite">
            <strong>
              {filtered.length ? `翻到 ${formatCount(filtered.length)} 位` : '这页翻空了'}
            </strong>
            <span>
              {activeFilterMeta.label}
              {deferredQuery.trim() ? ` · 搜「${deferredQuery.trim()}」` : ''}
              {visible.length > 0 ? ` · 已显示 ${endShown}` : ''}
            </span>
          </div>
          <span className="archive__hint">{activeFilterMeta.hint}</span>
        </div>

        {visible.length > 0 ? (
          <>
            <div className="creator-grid">
              {visible.map((creator, index) => (
                <CreatorCard
                  key={creator.id}
                  creator={creator}
                  index={index}
                  feature={(index + 1) % 5 === 0}
                  onOpen={onOpenCreator}
                />
              ))}
            </div>

            <div className="archive__more">
              {visible.length < filtered.length ? (
                <>
                  <button
                    type="button"
                    className="btn btn--secondary btn--load"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    <span>再翻 {Math.min(PAGE_SIZE, filtered.length - visible.length)} 位</span>
                    <ArrowDown size={15} aria-hidden="true" />
                  </button>
                  <p>
                    已翻 {formatCount(visible.length)} / {formatCount(filtered.length)}
                  </p>
                </>
              ) : (
                <p className="archive__end">
                  END OF ARCHIVE · 这 {formatCount(filtered.length)} 位都在这里
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="archive-empty">
            <DotWordmark text="000" className="archive-empty__dots" />
            <h3>这一页，真没人。</h3>
            <p>可能是关键词太窄，也可能这个分类暂时空着。放宽一点，或者干脆让手气来。</p>
            <div className="archive-empty__actions">
              <button type="button" className="btn btn--primary" onClick={resetAll}>
                重置筛选
              </button>
              <button type="button" className="btn btn--secondary" onClick={onPick}>
                今天冲哪个？
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function ArchiveSkeleton() {
  return (
    <section className="archive archive--loading" aria-label="花名册加载中" aria-busy="true">
      <div className="archive__inner">
        <div className="archive__masthead">
          <div className="archive__heading">
            <div className="skeleton skeleton--line skeleton--line-sm" />
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--line" />
          </div>
        </div>
        <div className="creator-grid">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              className={`skeleton-card${index === 4 ? ' skeleton-card--feature' : ''}`}
              key={index}
            >
              <div className="skeleton skeleton--card-cover" />
              <div className="creator-card__body">
                <div className="skeleton skeleton--line skeleton--line-lg" />
                <div className="skeleton skeleton--line" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
