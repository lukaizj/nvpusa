import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Dices,
  History,
  LoaderCircle,
  RefreshCw,
  Search,
  Smartphone,
  X as CloseIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { POOL_DEFS } from '../lib/archive';
import {
  formatCount,
  formatFollowers,
  formatShortDate,
  tierLabel,
  xProfileUrl,
} from '../lib/format';
import type {
  Creator,
  MotionState,
  PickPhase,
  PoolMode,
} from '../types';
import { BrandMark } from './BrandMark';
import { AvatarArt, CoverArt } from './CreatorArt';
import { DotWordmark, LedDot, Ruler } from './DotMatrix';

interface PickDeckProps {
  open: boolean;
  creators: Creator[];
  poolMode: PoolMode;
  keyword: string;
  poolCounts: Record<PoolMode, number>;
  poolCount: number;
  phase: PickPhase;
  current: Creator | null;
  history: Creator[];
  historyIndex: number;
  motionState: MotionState;
  onModeChange: (mode: PoolMode) => void;
  onKeywordChange: (value: string) => void;
  onRoll: () => void;
  onBack: () => void;
  onForward: () => void;
  onJump: (index: number) => void;
  onEnableMotion: () => void;
  onClose: () => void;
  onGo: (creator: Creator) => void;
  onInspect: (creator: Creator) => void;
}

function PickCard({
  creator,
  phase,
  poolLabel,
}: {
  creator: Creator;
  phase: PickPhase;
  poolLabel: string;
}) {
  const rolling = phase === 'rolling';
  return (
    <article
      className={`pick-card${rolling ? ' pick-card--rolling' : ' pick-card--landed'}`}
      data-handle={creator.handle}
      data-verified={creator.verified ? 'true' : 'false'}
    >
      <div className="pick-card__bar">
        <span className="pick-card__code">NO. {creator.id.slice(-4)}</span>
        <span className="pick-card__state">
          <span>{rolling ? 'ROLLING // 翻牌中' : `LOCKED // ${poolLabel}`}</span>
          <LedDot tone="on" pulse={rolling} />
        </span>
      </div>

      <div className="pick-card__cover">
        <CoverArt creator={creator} eager />
        {creator.verified && (
          <span className="media-tag media-tag--verified pick-card__verified">
            <BadgeCheck size={12} aria-hidden="true" />
            蓝标
          </span>
        )}
      </div>

      <div className="pick-card__body">
        <div className="pick-card__profile">
          <div className="pick-card__avatar">
            <div className="pick-card__avatar-circle">
              <AvatarArt creator={creator} eager />
            </div>
          </div>
          <div className="pick-card__titles">
            <h3>{creator.name}</h3>
            <p>@{creator.handle}</p>
          </div>
          <span className="pick-card__flag">{rolling ? 'SCAN' : 'READY'}</span>
        </div>

        <p className="pick-card__bio">{creator.bio || '简介留白，主页见真章。'}</p>

        <dl className="pick-card__stats">
          <div>
            <dt>FOLLOWERS</dt>
            <dd>{formatFollowers(creator.followers)}</dd>
          </div>
          <div>
            <dt>CLICKS</dt>
            <dd>{formatCount(creator.clicks)}</dd>
          </div>
          <div>
            <dt>TIER</dt>
            <dd>{tierLabel(creator.followers)}</dd>
          </div>
          <div>
            <dt>DATE</dt>
            <dd>{formatShortDate(creator.backedUpAt)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

export function PickDeck({
  open,
  creators,
  poolMode,
  keyword,
  poolCounts,
  poolCount,
  phase,
  current,
  history,
  historyIndex,
  motionState,
  onModeChange,
  onKeywordChange,
  onRoll,
  onBack,
  onForward,
  onJump,
  onEnableMotion,
  onClose,
  onGo,
  onInspect,
}: PickDeckProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLAnchorElement>(null);
  const quickConfirmRef = useRef<HTMLAnchorElement>(null);
  const prevPhaseRef = useRef<PickPhase>('idle');
  const rolling = phase === 'rolling';
  const result = phase === 'result' && current !== null;

  const focusConfirm = () => {
    const desktop = confirmRef.current;
    if (desktop && desktop.offsetParent !== null) {
      desktop.focus({ preventScroll: true });
      return;
    }
    const mobile = quickConfirmRef.current;
    if (mobile && mobile.offsetParent !== null) {
      mobile.focus({ preventScroll: true });
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let rafId: number | null = null;
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        rafId = requestAnimationFrame(() => {
          if (phase === 'result') {
            focusConfirm();
          } else {
            closeRef.current?.focus({ preventScroll: true });
          }
        });
      }
    } else if (dialog.open) {
      dialog.close();
    }
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [open, phase]);

  useEffect(
    () => () => {
      const dialog = dialogRef.current;
      if (dialog?.open) dialog.close();
    },
    [],
  );

  useEffect(() => {
    const landedNow =
      open &&
      phase === 'result' &&
      (prevPhaseRef.current === 'rolling' || prevPhaseRef.current === 'idle');
    if (landedNow) {
      focusConfirm();
    }
    prevPhaseRef.current = open ? phase : 'idle';
  }, [open, phase]);

  const poolLabel = POOL_DEFS.find((item) => item.id === poolMode)?.label ?? '全部在线';
  const canBack = result && historyIndex > 0;
  const canForward = result && historyIndex >= 0 && historyIndex < history.length - 1;
  const historyStart = Math.max(0, history.length - 8);
  const recentHistory = history.slice(historyStart);

  const liveText = rolling
    ? '正在翻牌，稍等一下。'
    : result && current
      ? `手气选好了：${current.name}，账号 ${current.handle}。`
      : poolCount > 0
        ? `候选池里有 ${poolCount} 位。`
        : '候选池里暂时没有人。';

  return (
    <dialog
      ref={dialogRef}
      className="pick-dialog"
      aria-labelledby="pick-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="pick">
        <header className="pick__topbar">
          <div className="pick__brand">
            <BrandMark size={26} />
            <strong>女菩萨</strong>
            <span className="pick__brand-tag">PICKER // 手气现场</span>
            <LedDot tone={poolCount === 0 ? 'off' : 'on'} pulse={rolling} />
          </div>
          <p>不满意就换，手气不负责解释。</p>
          <button
            ref={closeRef}
            type="button"
            className="pick__close"
            onClick={onClose}
            aria-label="关闭抽选现场"
          >
            <span>ESC</span>
            <CloseIcon size={17} aria-hidden="true" />
          </button>
        </header>

        <p className="sr-only" role="status" aria-live="polite">
          {liveText}
        </p>

        <div className="pick__body">
          <section
            className={`pick__stage${rolling ? ' is-rolling' : ''}${result ? ' has-result' : ''}`}
            aria-label="手气舞台"
          >
            <div className="pick__stage-head">
              <div>
                <span className="pick__kicker">POOL // {poolLabel}</span>
                <h2 id="pick-title">今天冲哪个？</h2>
              </div>
              <span className={`pick__pool-chip${poolCount === 0 ? ' is-empty' : ''}`}>
                <LedDot tone={poolCount === 0 ? 'off' : 'on'} pulse={rolling} />
                <span>
                  {rolling ? '正在翻牌' : result ? '已锁定' : `候选池 ${formatCount(poolCount)} 位`}
                </span>
              </span>
            </div>

            <Ruler className="pick__stage-ruler" />

            <div className="pick__card-wrap">
              {current ? (
                <PickCard
                  key={rolling ? 'rolling' : `result-${current.id}`}
                  creator={current}
                  phase={phase}
                  poolLabel={poolLabel}
                />
              ) : (
                <div className="pick-placeholder">
                  <DotWordmark
                    text={poolCount > 0 ? '?' : '000'}
                    className="pick-placeholder__dots"
                  />
                  <strong>{poolCount > 0 ? '池子圈好了，开摇。' : '这个池子空得有点彻底。'}</strong>
                  <p>
                    {poolCount > 0
                      ? '按下右侧按钮，或者直接晃一下手机。'
                      : '把口味词删掉一点，或者换个更宽的池子。'}
                  </p>
                </div>
              )}
            </div>

            {result && current && (
              <div className="pick__quick" aria-label="结果操作">
                <a
                  ref={quickConfirmRef}
                  className="btn btn--primary btn--big pick__quick-go"
                  href={xProfileUrl(current.handle)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onGo(current)}
                >
                  <span>就冲她了</span>
                  <ArrowUpRight size={20} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="btn btn--secondary pick__quick-icon pick__quick-again"
                  onClick={onRoll}
                  disabled={poolCount === 0}
                  title="换一个"
                >
                  <RefreshCw size={17} aria-hidden="true" />
                  <span>换一个</span>
                </button>
                <button
                  type="button"
                  className="btn btn--ghost pick__quick-icon pick__quick-icon--history"
                  onClick={onBack}
                  disabled={!canBack}
                  aria-label="回看"
                  title="回看"
                >
                  <History size={17} aria-hidden="true" />
                </button>
                {canForward && (
                  <button
                    type="button"
                    className="btn btn--ghost pick__quick-icon pick__quick-icon--history"
                    onClick={onForward}
                    aria-label="往前"
                    title="往前"
                  >
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="pick__stage-foot">
              <span className="pick__stage-hint">
                {result
                  ? '停在这一张，就是今晚的答案。'
                  : rolling
                    ? '手气正在快速挑人，别眨眼。'
                    : '圈好池子，按下开摇。'}
              </span>
              <span className="pick__stage-meta">
                {result && current
                  ? `NO. ${current.id.slice(-4)}`
                  : `${formatCount(creators.length)} IN ARCHIVE`}
              </span>
            </div>
          </section>

          <aside className="pick__console" aria-label="手气设置和操作">
            <div className="pick__console-head">
              <span className="mono-label">CONSOLE // 候选池</span>
              <h3>先圈个池子</h3>
              <p>池子不对，手气白费。换池子会清空今晚的回看。</p>
            </div>

            <div className="pick__pool-grid" role="radiogroup" aria-label="抽选范围">
              {POOL_DEFS.map((option) => {
                const selected = option.id === poolMode;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`pool-option${selected ? ' is-selected' : ''}`}
                    disabled={rolling}
                    onClick={() => onModeChange(option.id)}
                    title={option.hint}
                  >
                    <span>{option.label}</span>
                    <b>{formatCount(poolCounts[option.id])}</b>
                  </button>
                );
              })}
            </div>

            <div className="pick__flavor">
              <label htmlFor="pick-keyword">KEYWORD // 再加点口味（选填）</label>
              <div className="pick__flavor-input">
                <Search size={15} aria-hidden="true" />
                <input
                  id="pick-keyword"
                  type="text"
                  placeholder="比如 cos、摄影、日常…"
                  value={keyword}
                  disabled={rolling}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => onKeywordChange(event.target.value)}
                />
                {keyword && (
                  <button
                    type="button"
                    aria-label="清空口味词"
                    disabled={rolling}
                    onClick={() => onKeywordChange('')}
                  >
                    <CloseIcon size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {poolCount === 0 && (
              <p className="pick__pool-empty" role="alert">
                <LedDot tone="off" />
                <span>这个池子里没人。删掉一点口味词，或者换个更宽的池子。</span>
              </p>
            )}

            <div className={`pick__actions${result ? ' pick__actions--result' : ''}`}>
              {result && current ? (
                <>
                  <a
                    ref={confirmRef}
                    className="btn btn--primary btn--big btn--wide pick__confirm"
                    href={xProfileUrl(current.handle)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onGo(current)}
                  >
                    <span>就冲她了</span>
                    <ArrowUpRight size={21} aria-hidden="true" />
                  </a>
                  <div className="pick__secondary">
                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={onRoll}
                      disabled={poolCount === 0}
                    >
                      <RefreshCw size={15} aria-hidden="true" />
                      <span>换一个</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={onBack}
                      disabled={!canBack}
                    >
                      <History size={15} aria-hidden="true" />
                      <span>回看</span>
                    </button>
                    {canForward && (
                      <button type="button" className="btn btn--ghost" onClick={onForward}>
                        <span>往前</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="pick__microcopy">
                    「就冲她了」会打开 @{current.handle} 的 X 主页。按 <kbd>R</kbd> 再摇一次。
                  </p>
                </>
              ) : rolling ? (
                <>
                  <button className="btn btn--primary btn--big btn--wide" type="button" disabled>
                    <LoaderCircle className="spin" size={20} aria-hidden="true" />
                    <span>别催，手气正在翻牌…</span>
                  </button>
                  <p className="pick__microcopy">停在哪位，哪位的档案就会亮出来。</p>
                </>
              ) : (
                <>
                  <button
                    className="btn btn--primary btn--big btn--wide"
                    type="button"
                    onClick={onRoll}
                    disabled={poolCount === 0}
                  >
                    <Dices size={20} aria-hidden="true" />
                    <span>{poolCount > 0 ? '在这个池子里开摇' : '池子空了，先换一个'}</span>
                  </button>
                  <p className="pick__microcopy">
                    点按钮开摇；手机打开时，也可以直接晃一晃。桌面按 <kbd>R</kbd>。
                  </p>
                </>
              )}
            </div>

            {history.length > 0 && (
              <div className="pick__history">
                <span className="mono-label">HISTORY // 今晚翻过</span>
                <div className="pick__history-track">
                  {recentHistory.map((item, offset) => {
                    const actualIndex = historyStart + offset;
                    const active = actualIndex === historyIndex;
                    return (
                      <button
                        key={`${item.id}-${actualIndex}`}
                        type="button"
                        className={`pick__history-item${active ? ' is-active' : ''}`}
                        aria-label={`回看 ${item.name}`}
                        aria-pressed={active}
                        disabled={rolling}
                        onClick={() => onJump(actualIndex)}
                      >
                        <AvatarArt creator={item} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pick__motion">
              <Smartphone size={15} aria-hidden="true" />
              {motionState === 'on' ? (
                <span>
                  <strong>手机摇一摇已开启</strong> · 猛晃一下换人
                </span>
              ) : motionState === 'needs-permission' ? (
                <button type="button" onClick={onEnableMotion}>
                  开启手机摇一摇
                </button>
              ) : motionState === 'denied' ? (
                <span>没拿到体感权限，点按钮或按 R 也能摇。</span>
              ) : (
                <span>
                  手机端打开可直接摇；桌面按 <kbd>R</kbd> 也行。
                </span>
              )}
            </div>

            {result && current && (
              <button
                type="button"
                className="pick__inspect"
                onClick={() => onInspect(current)}
              >
                <span>先看看完整档案</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </aside>
        </div>
      </div>
    </dialog>
  );
}
