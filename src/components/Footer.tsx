import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDate } from '../lib/format';
import type { ArchiveMeta } from '../types';
import { Ruler } from './DotMatrix';

export function Footer({ meta }: { meta: ArchiveMeta | null }) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const threshold = window.innerWidth <= 820 ? 1400 : 900;
      setShowTop(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <Ruler />
          <div className="site-footer__top">
            <div className="site-footer__left">
              <span>© 2026 NVPUSA // STATIC ARCHIVE</span>
              <span className="site-footer__sep">·</span>
              <span>SNAPSHOT {meta?.snapshotAt ? formatDate(meta.snapshotAt) : 'LOCAL'}</span>
            </div>
            <div className="site-footer__right">
              <a
                href="https://nv-pu-sa.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>SOURCE NV-PU-SA.PAGES.DEV</span>
                <ArrowUpRight size={13} className="arrow-accent" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="site-footer__meta">
            <p>
              本站是公开资料的静态归档与随机索引，不存储第三方动态内容。头像、封面与简介版权归原作者，点击将跳转至
              X 官方平台。本页面向 18 岁以上成年用户。
            </p>
            <p className="site-footer__keys">
              快捷键：<kbd>/</kbd> 搜档案 <kbd>R</kbd> 摇一摇 <kbd>Esc</kbd> 关闭弹层
            </p>
          </div>
        </div>
      </footer>

      <button
        type="button"
        className={`totop${showTop ? ' is-visible' : ''}`}
        aria-label="回到顶部"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={17} aria-hidden="true" />
      </button>
    </>
  );
}
