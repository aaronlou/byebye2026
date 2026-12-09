import { describe, expect, it } from 'vitest';
import request from 'supertest';

import { buildTestApp, createTestImage } from '../helpers/buildTestApp.js';

describe('留念 HTTP 接口', () => {
  it('健康检查', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('匿名写一句话', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/api/memories/note').send({ content: '再见，2026。' });

    expect(response.status).toBe(201);
    expect(response.body.memory).toMatchObject({
      kind: 'note',
      content: '再见，2026。',
      authorName: null,
      photos: [],
    });
  });

  it('署名写一句话', async () => {
    const { app } = buildTestApp();
    const response = await request(app)
      .post('/api/memories/note')
      .send({ content: '谢谢你。', authorName: '小满' });

    expect(response.status).toBe(201);
    expect(response.body.memory.authorName).toBe('小满');
  });

  it('空内容返回 400', async () => {
    const { app } = buildTestApp();
    const response = await request(app).post('/api/memories/note').send({ content: '   ' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('NOTE_EMPTY');
  });

  it('上传 2 张照片并各配一句介绍', async () => {
    const { app, uploadsDirectory } = buildTestApp();
    const image = await createTestImage();

    const response = await request(app)
      .post('/api/memories/photos')
      .field('authorName', '阿树')
      .field('captions', '海边的清晨')
      .field('captions', '傍晚的窗')
      .attach('photos', image, { filename: 'a.png', contentType: 'image/png' })
      .attach('photos', image, { filename: 'b.png', contentType: 'image/png' });

    expect(response.status).toBe(201);
    expect(response.body.memory.kind).toBe('photos');
    expect(response.body.memory.authorName).toBe('阿树');
    expect(response.body.memory.photos).toHaveLength(2);
    expect(response.body.memory.photos[0].caption).toBe('海边的清晨');
    expect(response.body.memory.photos[0].url).toMatch(/^\/uploads\/.+\.webp$/);
    expect(response.body.memory.photos[0].placeholderColor).toMatch(/^#[0-9a-f]{6}$/);

    // 图片可以正常访问
    const imageResponse = await request(app).get(response.body.memory.photos[0].url);
    expect(imageResponse.status).toBe(200);
    expect(imageResponse.headers['content-type']).toContain('image/webp');
    expect(uploadsDirectory).toBeTruthy();
  });

  it('超过 3 张照片返回 400', async () => {
    const { app } = buildTestApp();
    const image = await createTestImage(400, 300);

    const builder = request(app).post('/api/memories/photos');
    for (let index = 0; index < 4; index += 1) {
      builder.field('captions', `第 ${index + 1} 张`).attach('photos', image, {
        filename: `${index}.png`,
        contentType: 'image/png',
      });
    }
    const response = await builder;

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('TOO_MANY_PHOTOS');
  });

  it('照片数量与介绍数量不一致返回 400', async () => {
    const { app } = buildTestApp();
    const image = await createTestImage(400, 300);

    const response = await request(app)
      .post('/api/memories/photos')
      .field('captions', '只有一句')
      .attach('photos', image, { filename: 'a.png', contentType: 'image/png' })
      .attach('photos', image, { filename: 'b.png', contentType: 'image/png' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('CAPTION_COUNT_MISMATCH');
  });

  it('不支持的图片格式返回 415', async () => {
    const { app } = buildTestApp();
    const response = await request(app)
      .post('/api/memories/photos')
      .field('captions', '一段文字')
      .attach('photos', Buffer.from('not an image'), { filename: 'a.txt', contentType: 'text/plain' });

    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_IMAGE');
  });

  it('列表按时间倒序分页，并可按形态筛选', async () => {
    const { app } = buildTestApp();
    const image = await createTestImage(600, 400);

    for (const content of ['第一句', '第二句', '第三句']) {
      await request(app).post('/api/memories/note').send({ content });
    }
    await request(app)
      .post('/api/memories/photos')
      .field('captions', '一张照片')
      .attach('photos', image, { filename: 'a.png', contentType: 'image/png' });

    const firstPage = await request(app).get('/api/memories?limit=2');
    expect(firstPage.status).toBe(200);
    expect(firstPage.body.items).toHaveLength(2);
    expect(firstPage.body.items[0].kind).toBe('photos');
    expect(firstPage.body.nextCursor).toBeTruthy();
    expect(firstPage.body.stats).toEqual({ total: 4, notes: 3, photoSets: 1 });

    const secondPage = await request(app).get(`/api/memories?limit=2&cursor=${firstPage.body.nextCursor}`);
    expect(secondPage.body.items.map((item: { content: string }) => item.content)).toEqual(['第二句', '第一句']);
    expect(secondPage.body.nextCursor).toBeNull();

    const notesOnly = await request(app).get('/api/memories?kind=note');
    expect(notesOnly.body.items).toHaveLength(3);
    expect(notesOnly.body.items.every((item: { kind: string }) => item.kind === 'note')).toBe(true);
  });

  it('未知的形态与游标返回 400', async () => {
    const { app } = buildTestApp();
    expect((await request(app).get('/api/memories?kind=video')).status).toBe(400);
    expect((await request(app).get('/api/memories?cursor=abc')).status).toBe(400);
  });

  it('未知接口返回 404', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/api/unknown');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('不存在的图片返回 404', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/uploads/not-here.webp');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('安全头不包含 upgrade-insecure-requests（避免纯 HTTP 部署下资源被强制升级）', async () => {
    const { app } = buildTestApp();
    const response = await request(app).get('/api/health');
    expect(response.headers['content-security-policy']).toBeDefined();
    expect(response.headers['content-security-policy']).not.toContain('upgrade-insecure-requests');
  });
});
