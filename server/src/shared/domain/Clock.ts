/** 时钟（端口）：让「现在几点」可被替换，测试里可以固定时间。 */
export interface Clock {
  now(): Date;
}
