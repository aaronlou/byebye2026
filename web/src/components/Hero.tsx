import type { MemoryStats } from '../types/memory';

interface HeroProps {
  stats: MemoryStats | null;
  onCompose: () => void;
}

export function Hero({ stats, onCompose }: HeroProps) {
  return (
    <section className="hero" id="top">
      <p className="hero__label">二〇二六 · 留念</p>
      <h1 className="hero__year">2026</h1>
      <p className="hero__line">把这一年，轻轻放下。</p>

      <div className="hero__actions">
        <button className="button" type="button" onClick={onCompose}>
          写下你的留念
        </button>
      </div>

      <p className="hero__stats" aria-live="polite">
        {stats ? (
          <>
            已有 <strong>{stats.notes}</strong> 句话 · <strong>{stats.photoSets}</strong> 组摄影
          </>
        ) : (
          '　'
        )}
      </p>
    </section>
  );
}
