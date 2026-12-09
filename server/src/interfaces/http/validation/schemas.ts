import { z } from 'zod';

/**
 * 接口层校验：只负责「请求形状」是否合法（类型、粗粒度长度），
 * 业务规则（字数上限、照片数量等）仍然由领域层把关。
 */
export const createNoteSchema = z.object({
  content: z.string().min(1, '写下一句话吧').max(4000),
  authorName: z.string().max(200).nullish(),
});

export const createBookSchema = z.object({
  title: z.string().min(1, '写下书名吧').max(4000),
  bookAuthor: z.string().max(200).nullish(),
  content: z.string().min(1, '写几句分享的话吧').max(4000),
  authorName: z.string().max(200).nullish(),
});

export const listMemoriesQuerySchema = z.object({
  kind: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().optional(),
});

export type CreateNoteRequest = z.infer<typeof createNoteSchema>;
export type CreateBookRequest = z.infer<typeof createBookSchema>;
export type ListMemoriesQuery = z.infer<typeof listMemoriesQuerySchema>;

/** multipart 表单里的字段既可能是字符串，也可能是字符串数组。 */
export function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }
  if (typeof value === 'string') {
    return [value];
  }
  return [];
}

export function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
