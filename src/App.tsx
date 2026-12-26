import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveSection, ArchiveSkeleton } from './components/ArchiveSection';
import { CreatorModal } from './components/CreatorModal';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { PickDeck } from './components/PickDeck';
import { SiteHeader } from './components/SiteHeader';
import {
  buildPool,
  countPools,
  dailyDeck,
  pickRandom,
} from './lib/archive';
import { assetUrl } from './lib/format';
import { createShakeDetector } from './lib/shake';
import type {
  ArchiveMeta,
  Creator,
  MotionState,
  PickPhase,
  PoolMode,
} from './types';

interface MotionEventStatic {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface HistoryState {
  items: Creator[];
  index: number;
}

const EMPTY_HISTORY: HistoryState = { items: [], index: -1 };
const POOL_MODES: PoolMode[] = ['all', 'verified', 'top', 'mid', 'rising'];
const ROLL_DURATION_MS = 1500;

function readStoredPoolMode(): PoolMode {
  try {
    const stored = window.localStorage.getItem('nvpusa:pool-mode');
    if (stored && POOL_MODES.includes(stored as PoolMode)) return stored as PoolMode;
  } catch {
    // localStorage can be unavailable in privacy modes; the picker still works.
  }
  return 'all';
}

function deriveMeta(creators: Creator[], rawMeta: ArchiveMeta | null): ArchiveMeta | null {
  if (rawMeta) return rawMeta;
  if (!creators.length) return null;
  return {
    snapshotAt: '',
    total: creators.length,
    active: creators.filter((item) => item.status === 0).length,
    verified: creators.filter((item) => item.verified).length,
    graveyard: creators.filter((item) => item.status !== 0).length,
    withCovers: creators.filter((item) => item.cover).length,
    withAvatars: creators.filter((item) => item.avatar).length,
    source: 'nv-pu-sa.pages.dev',
  };
}

export default function App() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [rawMeta, setRawMeta] = useState<ArchiveMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [poolMode, setPoolMode] = useState<PoolMode>(readStoredPoolMode);
  const [pickKeyword, setPickKeyword] = useState('');
  const [phase, setPhase] = useState<PickPhase>('idle');
  const [current, setCurrent] = useState<Creator | null>(null);
  const [historyState, setHistoryState] = useState<HistoryState>(EMPTY_HISTORY);
  const [modalCreator, setModalCreator] = useState<Creator | null>(null);
  const [toast, setToast] = useState('');
  const [motionState, setMotionState] = useState<MotionState>('unavailable');

  const rollSessionRef = useRef(0);
  const rollTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const modalTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pendingFocusSearchRef = useRef(false);
  const loadingRef = useRef(true);
  const loadErrorRef = useRef<string | null>(null);
  const creatorsCountRef = useRef(0);
  const phaseRef = useRef<PickPhase>('idle');
  const currentRef = useRef<Creator | null>(null);
  const pickerOpenRef = useRef(false);
  const historyRef = useRef<HistoryState>(EMPTY_HISTORY);
  const poolRef = useRef<Creator[]>([]);
  const rollRef = useRef<(resetHistory?: boolean) => void>(() => undefined);
  const openPickerRef = useRef<() => void>(() => undefined);

  const motionAttachedRef = useRef(false);
  const motionDetectorRef = useRef<ReturnType<typeof createShakeDetector> | null>(null);
  const motionHandlerRef = useRef<((event: DeviceMotionEvent) => void) | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [creatorsResponse, metaResponse] = await Promise.all([
        fetch(assetUrl('data/creators.json')),
        fetch(assetUrl('data/meta.json')),
      ]);
      if (!creatorsResponse.ok) {
        throw new Error(`creators.json 返回 HTTP ${creatorsResponse.status}`);
      }
      const data: unknown = await creatorsResponse.json();
      if (!Array.isArray(data)) throw new Error('creators.json 的数据格式不正确');
      let meta: ArchiveMeta | null = null;
      if (metaResponse.ok) {
        try {
          meta = (await metaResponse.json()) as ArchiveMeta;
        } catch {
          meta = null;
        }
      }
      setCreators(data as Creator[]);
      setRawMeta(meta);
    } catch (error) {
      setCreators([]);
      setRawMeta(null);
      setLoadError(error instanceof Error ? error.message : '未知加载错误');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const meta = useMemo(() => deriveMeta(creators, rawMeta), [creators, rawMeta]);
  const dateKey = useMemo(
    () =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date()),
    [],
  );
  const deck = useMemo(() => dailyDeck(creators, dateKey), [creators, dateKey]);

  const pool = useMemo(
    () => buildPool(creators, poolMode, pickKeyword),
    [creators, poolMode, pickKeyword],
  );
  const poolCounts = useMemo(
    () => countPools(creators, pickKeyword),
    [creators, pickKeyword],
  );
  const poolCount = poolCounts[poolMode];
  loadingRef.current = loading;
  loadErrorRef.current = loadError;
  creatorsCountRef.current = creators.length;
  poolRef.current = pool;
  pickerOpenRef.current = pickerOpen;
  phaseRef.current = phase;
  currentRef.current = current;
  historyRef.current = historyState;

  const stopRoll = useCallback(() => {
    rollSessionRef.current += 1;
    if (rollTimerRef.current !== null) {
      window.clearTimeout(rollTimerRef.current);
      rollTimerRef.current = null;
    }
  }, []);

  const resetToIdle = useCallback(() => {
    stopRoll();
    phaseRef.current = 'idle';
    currentRef.current = null;
    historyRef.current = EMPTY_HISTORY;
    setPhase('idle');
    setCurrent(null);
    setHistoryState(EMPTY_HISTORY);
  }, [stopRoll]);

  const finalizePick = useCallback((target: Creator, resetHistory: boolean) => {
    currentRef.current = target;
    phaseRef.current = 'result';
    setCurrent(target);
    setPhase('result');
    setHistoryState((previous) => {
      const base = resetHistory ? [] : previous.items.slice(0, previous.index + 1);
      const items = [...base, target];
      const next = { items, index: items.length - 1 };
      historyRef.current = next;
      return next;
    });
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(35);
    }
  }, []);

  const roll = useCallback(
    (resetHistory = false) => {
      const candidates = poolRef.current;
      if (!candidates.length || phaseRef.current === 'rolling') return;
      const target = pickRandom(candidates, currentRef.current?.id ?? undefined);
      if (!target) return;

      stopRoll();
      const session = rollSessionRef.current;
      if (resetHistory) {
        historyRef.current = EMPTY_HISTORY;
        setHistoryState(EMPTY_HISTORY);
      }

      const finish = () => {
        if (session !== rollSessionRef.current) return;
        rollTimerRef.current = null;
        finalizePick(target, resetHistory);
      };

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion || candidates.length === 1) {
        finish();
        return;
      }

      // Warm the final image while the reel is spinning so the landing is instant.
      if (target.cover) {
        const cover = new Image();
        cover.src = assetUrl(target.cover);
      }
      if (target.avatar) {
        const avatar = new Image();
        avatar.src = assetUrl(target.avatar);
      }

      const first = pickRandom(candidates, currentRef.current?.id ?? undefined) ?? target;
      currentRef.current = first;
      phaseRef.current = 'rolling';
      setCurrent(first);
      setPhase('rolling');

      const startedAt = performance.now();
      const step = () => {
        if (session !== rollSessionRef.current) return;
        const elapsed = performance.now() - startedAt;
        if (elapsed >= ROLL_DURATION_MS) {
          finish();
          return;
        }
        const upcoming = pickRandom(candidates, currentRef.current?.id ?? undefined) ?? target;
        currentRef.current = upcoming;
        setCurrent(upcoming);
        const progress = Math.min(elapsed / ROLL_DURATION_MS, 1);
        const delay = Math.round(55 + 135 * Math.pow(progress, 2.2));
        rollTimerRef.current = window.setTimeout(step, delay);
      };
      step();
    },
    [finalizePick, stopRoll],
  );
  rollRef.current = roll;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const cancelPendingModal = useCallback(() => {
    if (modalTimerRef.current !== null) {
      window.clearTimeout(modalTimerRef.current);
      modalTimerRef.current = null;
    }
  }, []);

  const closePicker = useCallback(() => {
    stopRoll();
    pickerOpenRef.current = false;
    phaseRef.current = 'idle';
    setPickerOpen(false);
    setPhase('idle');
  }, [stopRoll]);

  const openPicker = useCallback(() => {
    if (loadingRef.current) {
      showToast('档案还在搬运中，稍等一下再摇');
      return;
    }
    if (loadErrorRef.current || creatorsCountRef.current === 0) {
      showToast('档案还没加载出来，先点一下重试');
      return;
    }
    cancelPendingModal();
    pickerOpenRef.current = true;
    setPickerOpen(true);
    resetToIdle();
    roll(true);
  }, [cancelPendingModal, resetToIdle, roll, showToast]);
  openPickerRef.current = openPicker;

  const handleModeChange = useCallback(
    (mode: PoolMode) => {
      if (phaseRef.current === 'rolling') return;
      setPoolMode(mode);
      resetToIdle();
    },
    [resetToIdle],
  );

  const handleKeywordChange = useCallback(
    (value: string) => {
      if (phaseRef.current === 'rolling') return;
      setPickKeyword(value);
      resetToIdle();
    },
    [resetToIdle],
  );

  const selectHistory = useCallback((index: number) => {
    if (phaseRef.current === 'rolling') return;
    const state = historyRef.current;
    if (index < 0 || index >= state.items.length) return;
    const item = state.items[index];
    const next = { ...state, index };
    historyRef.current = next;
    currentRef.current = item;
    phaseRef.current = 'result';
    setCurrent(item);
    setPhase('result');
    setHistoryState(next);
  }, []);

  const handleBack = useCallback(() => {
    selectHistory(historyRef.current.index - 1);
  }, [selectHistory]);

  const handleForward = useCallback(() => {
    selectHistory(historyRef.current.index + 1);
  }, [selectHistory]);

  const handleGo = useCallback(
    (creator: Creator) => {
      cancelPendingModal();
      showToast(`手气已出发，正在打开 @${creator.handle} 的 X`);
      closePicker();
    },
    [cancelPendingModal, closePicker, showToast],
  );

  const handleInspect = useCallback(
    (creator: Creator) => {
      closePicker();
      cancelPendingModal();
      modalTimerRef.current = window.setTimeout(() => {
        setModalCreator(creator);
        modalTimerRef.current = null;
      }, 140);
    },
    [cancelPendingModal, closePicker],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem('nvpusa:pool-mode', poolMode);
    } catch {
      // Non-fatal: prefer in-memory selection when storage is blocked.
    }
  }, [poolMode]);

  useEffect(() => {
    const locked = pickerOpen || modalCreator !== null;
    const previous = document.body.style.overflow;
    if (locked) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [pickerOpen, modalCreator]);

  useEffect(() => {
    if (!loading && !loadError && pendingFocusSearchRef.current) {
      pendingFocusSearchRef.current = false;
      const input = searchInputRef.current;
      if (input) {
        input.focus();
        input.scrollIntoView({ block: 'center' });
      }
    }
  }, [loading, loadError]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (event.key === '/') {
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        const input = searchInputRef.current;
        if (!input) {
          if (loadingRef.current) pendingFocusSearchRef.current = true;
          return;
        }
        input.focus();
        input.scrollIntoView({ block: 'center' });
        return;
      }
      if (event.key.toLowerCase() !== 'r') return;
      if (document.querySelector('.creator-modal[open]')) return;
      event.preventDefault();
      if (pickerOpenRef.current) {
        if (phaseRef.current !== 'rolling') rollRef.current(false);
      } else {
        openPickerRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const attachMotion = useCallback(() => {
    if (
      motionAttachedRef.current ||
      typeof window === 'undefined' ||
      !('DeviceMotionEvent' in window)
    ) {
      return false;
    }
    const detector = createShakeDetector(() => {
      if (pickerOpenRef.current && phaseRef.current !== 'rolling' && poolRef.current.length > 0) {
        rollRef.current(false);
      }
    });
    const handler = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity;
      if (
        !acceleration ||
        acceleration.x == null ||
        acceleration.y == null ||
        acceleration.z == null
      ) {
        return;
      }
      detector.push({
        x: acceleration.x,
        y: acceleration.y,
        z: acceleration.z,
        time: performance.now(),
      });
    };
    motionDetectorRef.current = detector;
    motionHandlerRef.current = handler;
    motionAttachedRef.current = true;
    window.addEventListener('devicemotion', handler, { passive: true });
    return true;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceMotionEvent' in window)) {
      setMotionState('unavailable');
      return;
    }
    const motionEvent = window.DeviceMotionEvent as unknown as MotionEventStatic;
    if (typeof motionEvent.requestPermission === 'function') {
      setMotionState('needs-permission');
      return;
    }
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;
    if (!hasTouch) {
      setMotionState('unavailable');
      return;
    }
    if (attachMotion()) {
      setMotionState('on');
      return () => {
        if (motionHandlerRef.current) {
          window.removeEventListener('devicemotion', motionHandlerRef.current);
          motionHandlerRef.current = null;
        }
        motionDetectorRef.current = null;
        motionAttachedRef.current = false;
      };
    }
  }, [attachMotion]);

  const enableMotion = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setMotionState('unavailable');
      return;
    }
    const motionEvent = window.DeviceMotionEvent as unknown as MotionEventStatic;
    try {
      if (typeof motionEvent.requestPermission === 'function') {
        const permission = await motionEvent.requestPermission();
        if (permission !== 'granted') {
          setMotionState('denied');
          return;
        }
      }
      if (attachMotion() || motionAttachedRef.current) setMotionState('on');
    } catch {
      setMotionState('denied');
    }
  }, [attachMotion]);

  useEffect(() => {
    motionDetectorRef.current?.reset();
  }, [pickerOpen]);

  useEffect(
    () => () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (modalTimerRef.current !== null) window.clearTimeout(modalTimerRef.current);
      if (motionHandlerRef.current) {
        window.removeEventListener('devicemotion', motionHandlerRef.current);
        motionHandlerRef.current = null;
      }
    },
    [],
  );

  return (
    <div className="site" id="app">
      <a className="skip-link" href="#archive">
        跳到花名册
      </a>
      <SiteHeader meta={meta} onPick={openPicker} />

      <main>
        <Hero meta={meta} deck={deck} onPick={openPicker} onOpenCreator={setModalCreator} />

        {loading ? (
          <ArchiveSkeleton />
        ) : loadError ? (
          <section className="load-error" role="alert">
            <div className="load-error__panel">
              <span className="load-error__mark" aria-hidden="true">
                !
              </span>
              <div>
                <p className="load-error__label">档案没搬进来</p>
                <h2>本地归档读取失败</h2>
                <p>
                  {loadError}。确认本地数据文件存在后，再试一次；手气机需要花名册才能开工。
                </p>
                <button type="button" className="btn btn--ink" onClick={() => void loadData()}>
                  再搬一次
                </button>
              </div>
            </div>
          </section>
        ) : (
          <ArchiveSection
            creators={creators}
            total={meta?.total ?? creators.length}
            searchInputRef={searchInputRef}
            onOpenCreator={setModalCreator}
            onPick={openPicker}
          />
        )}

        <HowItWorks />
      </main>

      <Footer meta={meta} />

      <PickDeck
        open={pickerOpen}
        creators={creators}
        poolMode={poolMode}
        keyword={pickKeyword}
        poolCounts={poolCounts}
        poolCount={poolCount}
        phase={phase}
        current={current}
        history={historyState.items}
        historyIndex={historyState.index}
        motionState={motionState}
        onModeChange={handleModeChange}
        onKeywordChange={handleKeywordChange}
        onRoll={() => roll(false)}
        onBack={handleBack}
        onForward={handleForward}
        onJump={selectHistory}
        onEnableMotion={() => void enableMotion()}
        onClose={closePicker}
        onGo={handleGo}
        onInspect={handleInspect}
      />

      {modalCreator && (
        <CreatorModal creator={modalCreator} onClose={() => setModalCreator(null)} />
      )}

      <div className={`toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
