import type { FilterKind, MemoryStats } from '../types/memory';

interface FilterTabsProps {
  value: FilterKind;
  stats: MemoryStats | null;
  onChange: (value: FilterKind) => void;
}

const TABS: Array<{ value: FilterKind; label: string; count?: (stats: MemoryStats) => number }> = [
  { value: 'all', label: '全部', count: (stats) => stats.total },
  { value: 'note', label: '一句话', count: (stats) => stats.notes },
  { value: 'photos', label: '摄影', count: (stats) => stats.photoSets },
  { value: 'book', label: '一本书', count: (stats) => stats.books },
];

export function FilterTabs({ value, stats, onChange }: FilterTabsProps) {
  return (
    <nav className="tabs" aria-label="留念频道">
      {TABS.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            className={`tabs__tab${isActive ? ' is-active' : ''}`}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(tab.value)}
          >
            {tab.label}
            {stats && tab.count ? <span className="tabs__count">{tab.count(stats)}</span> : null}
          </button>
        );
      })}
    </nav>
  );
}
