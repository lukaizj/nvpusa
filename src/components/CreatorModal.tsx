import {
  ArrowUpRight,
  BadgeCheck,
  X as CloseIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  formatCount,
  formatDate,
  formatFollowers,
  statusLabel,
  tierLabel,
  xProfileUrl,
} from '../lib/format';
import type { Creator } from '../types';
import { AvatarArt, CoverArt } from './CreatorArt';
import { DotWordmark, LedDot, Ruler } from './DotMatrix';

interface CreatorModalProps {
  creator: Creator;
  onClose: () => void;
}

export function CreatorModal({ creator, onClose }: CreatorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const graveyard = creator.status !== 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="creator-modal"
      aria-labelledby="creator-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="creator-modal__panel">
        <div className="creator-modal__stage">
          <div className="creator-modal__cover">
            <CoverArt creator={creator} eager />
            <span className="media-tag">ARCHIVE // {creator.id.slice(-4)}</span>
          </div>
          <div className="creator-modal__avatar-bar">
            <div className="creator-modal__avatar">
              <div className="creator-modal__avatar-circle">
                <AvatarArt creator={creator} eager />
              </div>
              {creator.verified && (
                <span className="verified-bubble" title="X 蓝标认证">
                  <BadgeCheck size={14} aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="creator-modal__stage-meta">
              <div className="creator-modal__pills">
                <span className="pill">{tierLabel(creator.followers)}</span>
                {creator.verified && (
                  <span className="pill pill--verified">
                    <BadgeCheck size={12} aria-hidden="true" />
                    蓝标认证
                  </span>
                )}
                <span className={`pill${graveyard ? ' pill--grave' : ' pill--live'}`}>
                  <LedDot tone={graveyard ? 'off' : 'on'} />
                  {statusLabel(creator.status)}
                </span>
              </div>
              <h2 id="creator-modal-title">{creator.name}</h2>
            </div>
          </div>
        </div>

        <div className="creator-modal__inspector">
          <div className="creator-modal__bar">
            <span className="mono-label">NO.</span>
            <button
              ref={closeRef}
              type="button"
              className="icon-btn creator-modal__close"
              onClick={onClose}
              aria-label="关闭档案"
            >
              <CloseIcon size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="creator-modal__id-row">
            <DotWordmark text={creator.id.slice(-4)} className="creator-modal__dots" />
            <a
              className="creator-modal__handle"
              href={xProfileUrl(creator.handle)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>@{creator.handle}</span>
              <ArrowUpRight size={15} className="arrow-accent" aria-hidden="true" />
            </a>
          </div>

          <Ruler />

          <div className="creator-modal__scroll">
            <dl className="creator-modal__stats">
              <div>
                <dt>FOLLOWERS</dt>
                <dd title={`${formatCount(creator.followers)} 人`}>
                  {formatFollowers(creator.followers)} · {formatCount(creator.followers)}
                </dd>
              </div>
              <div>
                <dt>CLICKS</dt>
                <dd>{formatCount(creator.clicks)}</dd>
              </div>
              <div>
                <dt>ARCHIVED</dt>
                <dd className="creator-modal__stat-date">{formatDate(creator.backedUpAt)}</dd>
              </div>
            </dl>

            {graveyard && (
              <p className="creator-modal__warning">
                <LedDot tone="off" />
                <span>
                  这份档案里的账号已经{creator.status === 1 ? '被封禁' : '注销'}
                  ，X 主页可能无法访问。留在这里，当作互联网考古。
                </span>
              </p>
            )}

            <div className="creator-modal__bio-block">
              <span className="mono-label">BIO</span>
              <p className="creator-modal__bio">
                {creator.bio || '这位没留简介，直接去主页看吧。'}
              </p>
            </div>

            <div className="creator-modal__actions">
              <a
                className="btn btn--primary btn--wide"
                href={xProfileUrl(creator.handle)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>去 X 看她</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <button
                type="button"
                className="btn btn--secondary btn--wide"
                onClick={onClose}
              >
                <span>继续翻档案</span>
              </button>
            </div>

            <p className="creator-modal__foot">
              STATIC SNAPSHOT · 实时动态与账号状态均以 X 官方页面为准。
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
