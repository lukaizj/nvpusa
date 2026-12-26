import { ArrowDown, ArrowUpRight, BadgeCheck, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { formatCount, formatFollowers, xProfileUrl } from '../lib/format';
import type { ArchiveMeta, Creator } from '../types';
import { AvatarArt, CoverArt } from './CreatorArt';
import { DotWordmark, LedDot, Ruler } from './DotMatrix';

interface HeroProps {
  meta: ArchiveMeta | null;
  deck: Creator[];
  onPick: () => void;
  onOpenCreator: (creator: Creator) => void;
}

function HeroDeck({
  deck,
  onOpenCreator,
}: {
  deck: Creator[];
  onOpenCreator: (creator: Creator) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = deck.length > 0 ? activeIndex % deck.length : 0;
  const main = deck[safeIndex];
  const extras =
    deck.length > 1
      ? [
          { item: deck[(safeIndex + 1) % deck.length], idx: (safeIndex + 1) % deck.length },
          ...(deck.length > 2
            ? [{ item: deck[(safeIndex + 2) % deck.length], idx: (safeIndex + 2) % deck.length }]
            : []),
        ]
      : [];

  const nextSample = () => {
    if (deck.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % deck.length);
  };

  return (
    <div className="win hero-win hero-win--sample" aria-label="今日手气样本卡组">
      <div className="win__bar">
        <span className="win__num">
          02{deck.length > 1 ? ` · ${safeIndex + 1}/${deck.length}` : ''}
        </span>
        <div className="win__bar-right">
          {deck.length > 1 && (
            <button
              type="button"
              className="win__switch"
              onClick={nextSample}
              aria-label="换一个今日样本"
            >
              <RefreshCw size={11} aria-hidden="true" />
              <span>换个样本</span>
            </button>
          )}
          <span className="win__status">
            <span>DAILY // 今日样本</span>
            <LedDot tone="on" />
          </span>
        </div>
      </div>
      <Ruler className="win__ruler" />

      {main ? (
        <div className="hero-sample">
          <button
            type="button"
            className="hero-sample__media"
            onClick={() => onOpenCreator(main)}
            aria-label={`查看 ${main.name} 的完整档案`}
          >
            <CoverArt creator={main} eager />
            <span className="media-tag">NO. {main.id.slice(-4)}</span>
            {main.verified && (
              <span className="media-tag media-tag--right">
                <BadgeCheck size={12} aria-hidden="true" />
                蓝标
              </span>
            )}
          </button>

          <div className="hero-sample__body">
            <div className="hero-sample__profile">
              <button
                type="button"
                className="hero-sample__profile-hit"
                onClick={() => onOpenCreator(main)}
                aria-label={`打开 ${main.name} 的完整档案`}
              >
                <div className="hero-sample__avatar">
                  <AvatarArt creator={main} eager />
                </div>
                <div className="hero-sample__titles">
                  <h2>{main.name}</h2>
                  <p className="hero-sample__handle">@{main.handle}</p>
                </div>
              </button>
              <a
                className="hero-sample__link"
                href={xProfileUrl(main.handle)}
                target="_blank"
                rel="noopener noreferrer"
              >
                先看看她
                <ArrowUpRight size={15} className="arrow-accent" aria-hidden="true" />
              </a>
            </div>
            <p className="hero-sample__bio">{main.bio || '简介留白，主页见真章。'}</p>
          </div>

          <div className="win__spec">
            <div className="meta-row">
              <span>FOLLOWERS</span>
              <span className="meta-row__val">{formatFollowers(main.followers)} 关注</span>
            </div>
            {extras.length > 0 && (
              <div className="meta-row">
                <span>ALSO TODAY</span>
                <span className="meta-row__val hero-sample__also">
                  {extras.map(({ item, idx }) => (
                    <button
                      type="button"
                      className="hero-sample__mini"
                      key={item.id}
                      onClick={() => setActiveIndex(idx)}
                      title={`切换到 ${item.name}`}
                    >
                      <span className="hero-sample__mini-av">
                        <AvatarArt creator={item} />
                      </span>
                      @{item.handle}
                    </button>
                  ))}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="hero-sample hero-sample--loading" aria-label="正在装填今日样本">
          <div className="skeleton skeleton--cover" />
          <div className="hero-sample__loading-body">
            <div className="skeleton skeleton--line skeleton--line-lg" />
            <div className="skeleton skeleton--line skeleton--line-sm" />
            <div className="skeleton skeleton--line" />
          </div>
        </div>
      )}
    </div>
  );
}

function Ticker({ meta }: { meta: ArchiveMeta | null }) {
  const items = [
    '01 // 别翻了，摇一个',
    meta ? `${formatCount(meta.active)} 位在线创作者` : '在线创作者持续营业',
    meta ? `${formatCount(meta.total)} 份本地档案` : '本地档案随取随用',
    meta ? `${formatCount(meta.verified)} 位蓝标认证` : '蓝标认证精选',
    '不合眼缘 · 再摇一次',
    '今天冲哪个？',
  ];
  const group = (hidden: boolean) => (
    <div className="ticker__group" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <span className="ticker__item" key={item}>
          <span>{item}</span>
          <span className="ticker__sep" aria-hidden="true" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="ticker" aria-label="档案速报">
      <div className="ticker__track">
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}

export function Hero({ meta, deck, onPick, onOpenCreator }: HeroProps) {
  return (
    <>
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero__inner">
          <div className="hero__banner">
            <DotWordmark
              text="NVPUSA"
              dense
              className="hero__wordmark"
              label="NVPUSA 点阵徽标"
            />
          </div>

          <div className="hero__entries">
            <div className="win hero-win hero-win--picker">
              <div className="win__bar">
                <span className="win__num">01</span>
                <span className="win__status">
                  <span>PICKER // {meta ? '在线中' : '装填中'}</span>
                  <LedDot tone="on" />
                </span>
              </div>
              <Ruler className="win__ruler" />

              <div className="hero__copy">
                <h1 className="hero__title" id="hero-title">
                  翻到谁，就冲谁。
                </h1>

                <p className="hero__lead">
                  从 <mark className="hl-accent">{meta ? formatCount(meta.active) : '近千'}</mark>{' '}
                  位活跃 X 创作者里，摇一个今晚的答案。不想继续翻页和选择困难？把决定交给手气机。
                </p>

                <div className="hero__actions">
                  <button className="btn btn--primary btn--hero" type="button" onClick={onPick}>
                    <span>今天冲哪个？</span>
                    <ArrowUpRight size={19} aria-hidden="true" />
                  </button>
                  <a className="btn btn--secondary hero__browse" href="#archive">
                    <span>先翻翻 {meta ? formatCount(meta.total) : '全部'} 份档案</span>
                    <span className="btn__tail" aria-hidden="true">
                      <LedDot tone="on" />
                      <ArrowDown size={15} />
                    </span>
                  </a>
                </div>

                <p className="hero__notes">
                  支持手机摇一摇、桌面按 <kbd>R</kbd> 开摇 · 不满意就换，还能回看
                </p>
              </div>

              <div className="win__spec hero__facts" aria-label="档案概况">
                <div className="meta-row">
                  <span>ARCHIVE</span>
                  <span className="meta-row__val">
                    <strong>{meta ? formatCount(meta.total) : '—'}</strong> 份归档
                  </span>
                </div>
                <div className="meta-row">
                  <span>ACTIVE</span>
                  <span className="meta-row__val">
                    <strong>{meta ? formatCount(meta.active) : '—'}</strong> 位在线
                  </span>
                </div>
                <div className="meta-row">
                  <span>VERIFIED</span>
                  <span className="meta-row__val">
                    <strong>{meta ? formatCount(meta.verified) : '—'}</strong> 位蓝标
                  </span>
                </div>
                <div className="meta-row">
                  <span>GRAVEYARD</span>
                  <span className="meta-row__val">
                    <strong>{meta ? formatCount(meta.graveyard) : '—'}</strong> 位已入坟场
                  </span>
                </div>
              </div>
            </div>

            <HeroDeck deck={deck} onOpenCreator={onOpenCreator} />
          </div>
        </div>
      </section>
      <Ticker meta={meta} />
    </>
  );
}
