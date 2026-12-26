import { ArrowUpRight, BadgeCheck, Flame } from 'lucide-react';
import {
  formatCount,
  formatFollowers,
  statusLabel,
  xProfileUrl,
} from '../lib/format';
import type { Creator } from '../types';
import { AvatarArt, CoverArt } from './CreatorArt';
import { LedDot } from './DotMatrix';

interface CreatorCardProps {
  creator: Creator;
  index: number;
  feature?: boolean;
  onOpen: (creator: Creator) => void;
}

export function CreatorCard({ creator, index, feature = false, onOpen }: CreatorCardProps) {
  const graveyard = creator.status !== 0;
  const seq = String(index + 1).padStart(3, '0');

  return (
    <article
      className={`creator-card${feature ? ' creator-card--feature' : ''}${graveyard ? ' creator-card--graveyard' : ''}`}
      data-handle={creator.handle}
      data-verified={creator.verified ? 'true' : 'false'}
      data-status={creator.status}
    >
      <button
        className="creator-card__hit"
        type="button"
        onClick={() => onOpen(creator)}
        aria-label={`打开 ${creator.name} 的完整档案`}
      >
        <div className="creator-card__media">
          <CoverArt creator={creator} eager={index < 4} />
          <span className="media-tag creator-card__seq" aria-hidden="true">
            {seq}
          </span>
          <div className="creator-card__badges">
            {creator.verified && (
              <span className="media-tag media-tag--verified">
                <BadgeCheck size={12} aria-hidden="true" />
                蓝标
              </span>
            )}
            {creator.clicks > 0 && (
              <span className="media-tag">
                <Flame size={11} aria-hidden="true" />
                {formatCount(creator.clicks)}
              </span>
            )}
            {graveyard && (
              <span className="media-tag media-tag--grave">
                <LedDot tone="off" />
                {statusLabel(creator.status)}
              </span>
            )}
          </div>
        </div>

        <div className="creator-card__body">
          <div className="creator-card__head">
            <span className="creator-card__avatar">
              <AvatarArt creator={creator} eager={index < 4} />
            </span>
            <div className="creator-card__title">
              <h3>{creator.name}</h3>
              <span className="creator-card__handle">@{creator.handle}</span>
            </div>
          </div>
          <p className="creator-card__bio">{creator.bio || '简介留白，主页见真章。'}</p>
        </div>
      </button>

      <div className="creator-card__foot">
        <div className="creator-card__numbers">
          <span>
            <strong>{formatFollowers(creator.followers)}</strong>
            <small>关注</small>
          </span>
          <span>
            <strong>{formatCount(creator.clicks)}</strong>
            <small>人气</small>
          </span>
        </div>
        <a
          className="creator-card__x"
          href={xProfileUrl(creator.handle)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`去 X 看 ${creator.name}`}
        >
          <span>去 X</span>
          <ArrowUpRight size={14} className="arrow-accent" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
