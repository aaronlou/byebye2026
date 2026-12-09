import { useEffect, useRef } from 'react';

import type { Memory, PhotoView } from '../types/memory';
import { NoteEntry } from './NoteEntry';
import { PhotoEntry } from './PhotoEntry';

interface MemoryStreamProps {
  items: Memory[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
  onCompose: () => void;
  onOpenPhotos: (photos: PhotoView[], index: number) => void;
}

export function MemoryStream({
  items,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  onLoadMore,
  onRetry,
  onCompose,
  onOpenPhotos,
}: MemoryStreamProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '480px 0px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, onLoadMore, items.length]);

  if (isLoading) {
    return (
      <div className="stream__status" role="status">
        <span className="stream__pulse" aria-hidden="true" />
        正在翻开这一年的记忆…
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="stream__status">
        <p>{error}</p>
        <button className="text-button" type="button" onClick={onRetry}>
          再试一次
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="stream__status">
        <p>这里还空着。</p>
        <button className="text-button" type="button" onClick={onCompose}>
          成为第一个写下的人
        </button>
      </div>
    );
  }

  return (
    <div className="stream">
      {items.map((memory) =>
        memory.kind === 'note' ? (
          <NoteEntry key={memory.id} memory={memory} />
        ) : (
          <PhotoEntry key={memory.id} memory={memory} onOpen={onOpenPhotos} />
        ),
      )}

      <div className="stream__footer" ref={sentinelRef}>
        {isLoadingMore ? (
          <span className="stream__status stream__status--inline">加载中…</span>
        ) : hasMore ? (
          <button className="text-button text-button--faint" type="button" onClick={onLoadMore}>
            看更早的留念
          </button>
        ) : (
          <span className="stream__end" aria-label="已经到底了">
            <i aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );
}
