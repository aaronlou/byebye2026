/**
 * 领域层通用错误。
 *
 * 领域错误只表达「业务规则被违反」，不关心 HTTP 语义；
 * 由 interfaces 层统一翻译成 400 响应。
 */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

/** 去除控制字符（保留换行），并统一换行符。 */
export function stripControlCharacters(input: string, options: { allowNewline: boolean }): string {
  const normalized = input.replace(/\r\n?/g, '\n');
  const pattern = options.allowNewline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return normalized.replace(pattern, '');
}

/** 按 Unicode 码点计数，避免 emoji 被算作两个字符。 */
export function countCharacters(input: string): number {
  return [...input].length;
}
