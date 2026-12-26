import { useState } from 'react';
import { assetUrl } from '../lib/format';
import type { Creator } from '../types';

function firstGlyph(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '?';
  return Array.from(trimmed)[0]?.toUpperCase() ?? '?';
}

interface ArtProps {
  creator: Creator;
  className?: string;
  eager?: boolean;
}

export function CoverArt({ creator, className = '', eager = false }: ArtProps) {
  const src = creator.cover ? assetUrl(creator.cover) : '';
  const [failedSrc, setFailedSrc] = useState('');
  const failed = Boolean(src) && failedSrc === src;

  if (src && !failed) {
    return (
      <img
        className={className}
        src={src}
        alt={`${creator.name} 的封面`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div
      className={`cover-fallback ${className}`}
      role="img"
      aria-label={`${creator.name} 暂无封面，以点阵首字母海报代替`}
    >
      <span className="cover-fallback__handle" aria-hidden="true">
        @{creator.handle}
      </span>
      <span className="cover-fallback__initial" aria-hidden="true">
        {firstGlyph(creator.name)}
      </span>
      <span className="cover-fallback__stamp" aria-hidden="true">
        NO COVER // DOT MATRIX
      </span>
    </div>
  );
}

export function AvatarArt({ creator, className = '', eager = false }: ArtProps) {
  const src = creator.avatar ? assetUrl(creator.avatar) : '';
  const [failedSrc, setFailedSrc] = useState('');
  const failed = Boolean(src) && failedSrc === src;

  if (src && !failed) {
    return (
      <img
        className={`avatar-art ${className}`}
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span className={`avatar-art avatar-fallback ${className}`} aria-hidden="true">
      {firstGlyph(creator.name)}
    </span>
  );
}
