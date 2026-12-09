import path from 'node:path';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  /** 数据目录：SQLite 数据库与上传的图片都放在这里，部署时挂载为卷。 */
  DATA_DIR: z.string().default('./data'),
  /** 前端构建产物目录；存在时由后端一并托管。 */
  WEB_DIST_DIR: z.string().optional(),
  /** 是否信任反向代理的 X-Forwarded-For（部署在 Nginx / Traefik 之后时开启）。 */
  TRUST_PROXY: z
    .enum(['true', 'false', '1', '0'])
    .default('false')
    .transform((value) => value === 'true' || value === '1'),
  /** 每个 IP 每小时最多可发布多少条留念。 */
  WRITE_RATE_LIMIT_PER_HOUR: z.coerce.number().int().positive().default(30),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`环境变量配置有误 —— ${details}`);
  }
  const env = parsed.data;
  return {
    ...env,
    DATA_DIR: path.resolve(env.DATA_DIR),
    WEB_DIST_DIR: env.WEB_DIST_DIR ? path.resolve(env.WEB_DIST_DIR) : undefined,
  };
}
