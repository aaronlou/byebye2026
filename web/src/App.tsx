import { useCallback, useEffect, useState } from 'react';

import { Composer, type ComposerTab } from './components/Composer';
import { FilterTabs } from './components/FilterTabs';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Lightbox } from './components/Lightbox';
import { MemoryStream } from './components/MemoryStream';
import { useMemories } from './hooks/useMemories';
import type { FilterKind, Memory, PhotoView } from './types/memory';

interface LightboxState {
  photos: PhotoView[];
  index: number;
}

export default function App() {
  const [filter, setFilter] = useState<FilterKind>('all');
  const { items, stats, isLoading, isLoadingMore, hasMore, error, loadMore, prepend, reload } =
    useMemories(filter);
  const [composer, setComposer] = useState<{ isOpen: boolean; tab: ComposerTab }>({
    isOpen: false,
    tab: 'note',
  });
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openComposer = useCallback((tab: ComposerTab) => {
    setComposer({ isOpen: true, tab });
  }, []);

  const closeComposer = useCallback(() => {
    setComposer((previous) => ({ ...previous, isOpen: false }));
  }, []);

  const handlePublished = useCallback(
    (memory: Memory) => {
      // 当前筛选与新留念形态不一致时，切回「全部」以免它被隐藏。
      if (filter !== 'all' && filter !== memory.kind) {
        setFilter('all');
      }
      prepend(memory);
      closeComposer();
      setNotice('已留下。');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeComposer, filter, prepend],
  );

  const openPhotos = useCallback((photos: PhotoView[], index: number) => {
    setLightbox({ photos, index });
  }, []);

  return (
    <div className="page">
      <Header onCompose={() => openComposer('note')} />

      <main>
        <Hero stats={stats} onCompose={() => openComposer('note')} />

        <section className="memories" aria-label="留念">
          <FilterTabs value={filter} stats={stats} onChange={setFilter} />
          <MemoryStream
            items={items}
            isLoading={isLoading}
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            error={error}
            onLoadMore={() => void loadMore()}
            onRetry={reload}
            onCompose={() => openComposer('note')}
            onOpenPhotos={openPhotos}
          />
        </section>
      </main>

      <Footer />

      <Composer
        isOpen={composer.isOpen}
        initialTab={composer.tab}
        onClose={closeComposer}
        onPublished={handlePublished}
      />

      {lightbox ? (
        <Lightbox
          photos={lightbox.photos}
          index={lightbox.index}
          onIndexChange={(index) => setLightbox((previous) => (previous ? { ...previous, index } : null))}
          onClose={() => setLightbox(null)}
        />
      ) : null}

      <div className={`notice${notice ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {notice}
      </div>
    </div>
  );
}
