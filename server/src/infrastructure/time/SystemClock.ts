import type { Clock } from '../../shared/domain/Clock.js';

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
