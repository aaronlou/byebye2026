import { useEffect, useState } from 'react';

/**
 * 2026 结束的那一刻：2027-01-01 00:00:00（北京时间，UTC+8）。
 * 用时间戳而不是 Date 对象，避免每次渲染都产生新的引用。
 */
export const END_OF_2026_MS = Date.UTC(2026, 11, 31, 16, 0, 0);

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isOver: boolean;
}

/** 把剩余毫秒拆成天、时、分、秒；最后一秒内保持显示 1 秒，归零才真正结束。 */
export function splitCountdown(targetMs: number, nowMs: number): CountdownParts {
  const remainingMs = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.ceil(remainingMs / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isOver: remainingMs <= 0,
  };
}

/**
 * 每秒更新一次的倒计时。
 * 采用「对齐到下一整秒」的 setTimeout，而不是固定间隔，
 * 这样切回标签页或系统卡顿之后也不会累积误差。
 */
export function useCountdown(targetMs: number = END_OF_2026_MS): CountdownParts {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: number | undefined;

    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < targetMs) {
        timer = window.setTimeout(tick, 1000 - (current % 1000) + 8);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        return;
      }
      window.clearTimeout(timer);
      tick();
    };

    tick();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [targetMs]);

  return splitCountdown(targetMs, now);
}
