import { ArrowUpRight } from 'lucide-react';
import { formatCount } from '../lib/format';
import type { ArchiveMeta } from '../types';
import { BrandMark } from './BrandMark';
import { LedDot } from './DotMatrix';

interface SiteHeaderProps {
  meta: ArchiveMeta | null;
  onPick: () => void;
}

export function SiteHeader({ meta, onPick }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <a className="brand" href="#top" aria-label="女菩萨 NVPUSA 首页">
          <BrandMark size={28} />
          <span className="brand__text">
            <strong>女菩萨</strong>
            <small>NVPUSA // ARCHIVE</small>
          </span>
        </a>

        <nav className="site-nav" aria-label="页面导航">
          <a href="#archive">翻花名册</a>
          <a href="#how">怎么玩</a>
        </nav>

        <div className="site-header__side">
          <span className="site-header__status">
            <LedDot tone="on" />
            <span className="site-header__count">
              {meta ? `${formatCount(meta.active)} 位在线` : '档案搬运中'}
            </span>
          </span>
          <button className="btn btn--primary btn--header" type="button" onClick={onPick}>
            <span>今天冲哪个？</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
