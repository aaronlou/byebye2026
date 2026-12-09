import type { CountdownParts } from '../hooks/useCountdown';

const UNITS = [
  { key: 'days', label: '天' },
  { key: 'hours', label: '小时' },
  { key: 'minutes', label: '分钟' },
  { key: 'seconds', label: '秒' },
] as const;

type UnitKey = (typeof UNITS)[number]['key'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

interface CountdownClockProps {
  value: CountdownParts;
}

/**
 * 复古翻牌钟。
 *
 * 四组数字是核心信息；上方的 60 格刻度像钟表的分钟轨，
 * 当前秒所在的一格会亮起，让静止的纸面有一点机械的呼吸。
 */
export function CountdownClock({ value }: CountdownClockProps) {
  const values: Record<UnitKey, string> = {
    // 天也补到两位，归零时四组数字的节奏才整齐。
    days: value.days < 100 ? pad(value.days) : String(value.days),
    hours: pad(value.hours),
    minutes: pad(value.minutes),
    seconds: pad(value.seconds),
  };

  const spoken = value.isOver
    ? '2026 年已经结束'
    : `距离 2026 年结束还有 ${value.days} 天 ${value.hours} 小时 ${value.minutes} 分 ${value.seconds} 秒`;

  // 时间往前走，刻度从左往右扫：59 秒在最左，0 秒在最右。
  const currentTick = value.seconds === 0 ? 59 : 59 - value.seconds;

  return (
    <div
      className={`clock${value.isOver ? ' is-over' : ''}`}
      role="timer"
      aria-label={spoken}
      aria-live="off"
      title="以北京时间（UTC+8）计算"
    >
      <div className="clock__ticks" aria-hidden="true">
        {Array.from({ length: 60 }, (_, index) => (
          <i className={`clock__tick${index === currentTick ? ' is-now' : ''}`} key={index} />
        ))}
      </div>

      <div className="clock__units" aria-hidden="true">
        {UNITS.map((unit) => {
          const digits = [...values[unit.key]];
          return (
            <div className="clock__unit" key={unit.key} data-unit={unit.key}>
              <div className="clock__card" data-digits={digits.length}>
                {digits.map((digit, index) => (
                  <span className="clock__digit" key={`${index}-${digit}`}>
                    {digit}
                  </span>
                ))}
              </div>
              <span className="clock__label">{unit.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
