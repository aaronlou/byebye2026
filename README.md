# 留念 2026

把这一年轻轻放下：写一句话（可匿名，可署名），或分享 1~3 张你最想留下的摄影作品，并为每张写一句介绍。

极简、温暖的一页纸式站点。前端 React + Vite，后端 Node.js + TypeScript，后端按 DDD 分层。

## 目录

```
server/   后端：领域 / 应用 / 基础设施 / 接口 四层
web/      前端：React 19 + Vite
Dockerfile            多阶段构建（前端产物 + 后端服务合成一个镜像）
docker-compose.yml    单容器 + 数据卷
.github/workflows/    构建镜像并通过 SSH 部署
```

### 后端分层

| 层 | 位置 | 职责 |
| --- | --- | --- |
| 领域层 | `server/src/domain/memory` | `Memory` 聚合根（两种形态）、`Author` / `NoteContent` / `PhotoCaption` / `ImageAsset` 值对象、`Photo` 实体、仓储端口 `MemoryRepository`、分页游标 `MemoryCursor`。所有业务规则只在这里。 |
| 应用层 | `server/src/application/memory` | 用例：`CreateNoteUseCase`、`CreatePhotoMemoryUseCase`、`ListMemoriesUseCase`；端口：`ImageProcessor`、`ImageStorage`。 |
| 基础设施层 | `server/src/infrastructure` | SQLite 仓储、本地磁盘图片存储、sharp 图片处理、系统时钟。 |
| 接口层 | `server/src/interfaces/http` | Express 路由、请求校验、限流、错误翻译、静态资源托管。 |
| 组合根 | `server/src/main.ts` | 唯一把接口与实现接在一起的地方。 |

领域规则：一句话 1~200 字；署名最多 24 字；摄影 1~3 张且每张必须有介绍（最多 80 字）；图片单张不超过 12 MB，仅支持 JPG / PNG / WebP / AVIF。

## 本地开发

要求 Node.js >= 22。

```bash
npm run install:all     # 安装前后端依赖

npm run dev:server      # 后端 http://localhost:4000
npm run dev:web         # 前端 http://localhost:5173（/api 与 /uploads 已代理到后端）
```

可选：写入演示数据（已有数据时自动跳过）。

```bash
npm run seed
```

数据默认保存在 `server/data/`（SQLite 数据库与上传的图片），已在 `.gitignore` 中。

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `4000` | 监听端口 |
| `DATA_DIR` | `./data` | 数据库与图片目录 |
| `WEB_DIST_DIR` | 自动探测 `../web/dist` | 前端构建产物目录 |
| `TRUST_PROXY` | `false` | 在反向代理之后设为 `true`，限流才能拿到真实 IP |
| `WRITE_RATE_LIMIT_PER_HOUR` | `30` | 每个 IP 每小时可发布的条数 |

## 测试与构建

```bash
npm test                # 后端领域与接口测试
npm run typecheck       # 前后端类型检查
npm run build           # 构建前端与后端
npm start               # 以生产模式启动：后端同时托管前端产物
```

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查 |
| `GET` | `/api/memories?kind=&cursor=&limit=` | 按时间倒序分页；`kind` 可选 `note` / `photos` |
| `POST` | `/api/memories/note` | JSON：`{ content, authorName? }` |
| `POST` | `/api/memories/photos` | multipart：`photos`（1~3 个文件）、`captions`（与照片顺序一一对应）、`authorName?` |
| `GET` | `/uploads/:file` | 图片（文件名随机，长期缓存） |

错误统一返回 `{ error: { code, message, field? } }`。

## 部署（GitHub Actions + Docker）

推送到 `main` 后，工作流会构建镜像并推送到 GHCR，再通过 SSH 在服务器上更新容器。

准备：

1. 服务器安装 Docker 与 Docker Compose，并放置 `docker-compose.yml`。
2. 服务器登录 GHCR（镜像为私有时）：
   ```bash
   echo "$GHCR_TOKEN" | docker login ghcr.io -u <github用户名> --password-stdin
   ```
3. 在仓库 Settings → Secrets and variables → Actions 中配置：

   | Secret | 说明 |
   | --- | --- |
   | `SSH_HOST` | 服务器地址 |
   | `SSH_USER` | SSH 用户名 |
   | `SSH_KEY` | SSH 私钥 |
   | `SSH_PORT` | SSH 端口（可选，默认 22） |
   | `DEPLOY_PATH` | 服务器上存放 `docker-compose.yml` 的目录 |

数据持久化在名为 `byebye2026-data` 的卷里（容器内 `/data`），重新部署不会丢失留念与图片。

本地也可以直接用 Docker 跑：

```bash
docker compose up --build
# 访问 http://localhost:4000
```
