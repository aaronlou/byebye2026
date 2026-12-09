import { useEffect, useRef } from 'react';

import type { ComposerTab } from '../types/composer';
import type { FilterKind, Memory, PhotoView } from '../types/memory';
import { BookEntry } from './BookEntry';
import { NoteEntry } from './NoteEntry';
import { PhotoEntry } from './PhotoEntry';

interface MemoryStreamProps {
  kind: FilterKind;
  items: Memory[];
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
  onCompose: (tab: ComposerTab) => void;
  onOpenPhotos: (photos: PhotoView[], index: number) => void;
}

const EMPTY_STATES: Record<FilterKind, { message: string; action: string; tab: ComposerTab }> = {
  all: { message: '这里还空着。', action: '写下第一句话', tab: 'note' },
  note: { message: '还没有人留下一句话。', action: '写下第一句话', tab: 'note' },
  photos: { message: '还没有人分享照片。', action: '分享第一组照片', tab: 'photos' },
  book: { message: '还没有人把一本书留在这里。', action: '留下第一本书', tab: 'book' },
};

export function MemoryStream({
  kind,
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
        <button className="button button--small button--quiet" type="button" onClick={onRetry}>
          再试一次
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    const empty = EMPTY_STATES[kind];
    return (
      <div className="stream__status">
        <p>{empty.message}</p>
        {kind === 'book' ? null : (
          <button className="button button--compact button--quiet" type="button" onClick={() => onCompose(empty.tab)}>
            {empty.action}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="stream">
      {items.map((memory) =>
        memory.kind === 'note' ? (
          <NoteEntry key={memory.id} memory={memory} />
        ) : memory.kind === 'photos' ? (
          <PhotoEntry key={memory.id} memory={memory} onOpen={onOpenPhotos} />
        ) : (
          <BookEntry key={memory.id} memory={memory} />
        ),
      )}

      <div className="stream__footer" ref={sentinelRef}>
        {isLoadingMore ? (
          <span className="stream__status stream__status--inline">加载中…</span>
        ) : hasMore ? (
          <button className="button button--small button--quiet" type="button" onClick={onLoadMore}>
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
