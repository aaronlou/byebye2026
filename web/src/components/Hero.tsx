import { useCountdown } from '../hooks/useCountdown';
import type { ComposerTab } from '../types/composer';
import type { MemoryStats } from '../types/memory';
import { CountdownClock } from './CountdownClock';

interface HeroProps {
  stats: MemoryStats | null;
  onCompose: (tab: ComposerTab) => void;
}

export function Hero({ stats, onCompose }: HeroProps) {
  const countdown = useCountdown();

  return (
    <section className="hero" id="top">
      <h1 className="visually-hidden">留念 2026 · 2026 年结束倒计时</h1>

      <p className="hero__eyebrow">{countdown.isOver ? '2026 已经结束' : '距 2026 结束'}</p>

      <CountdownClock value={countdown} />

      <p className="hero__line">
        {countdown.isOver ? '谢谢你，把这一年的光留在这里。' : '把这一年，轻轻放下。'}
      </p>
      <p className="hero__channels">一句话 · 一组照片 · 一本读过的书</p>

      <div className="hero__actions">
        <button
          className="hero__cta"
          type="button"
          aria-haspopup="dialog"
          onClick={() => onCompose('note')}
        >
          <span className="hero__cta-label">写下你的留念</span>
          <span className="hero__cta-icon" aria-hidden="true">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
              <path d="M8 3v10M3 8h10" />
            </svg>
          </span>
        </button>
      </div>

      <p className="hero__stats" aria-live="polite">
        {stats ? (
          <>
            已有 <strong>{stats.notes}</strong> 句话 · <strong>{stats.photoSets}</strong> 组摄影 ·{' '}
            <strong>{stats.books}</strong> 本书
          </>
        ) : (
          '　'
        )}
      </p>
    </section>
  );
}
