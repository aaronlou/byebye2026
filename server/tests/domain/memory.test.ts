import { describe, expect, it } from 'vitest';

import { Author } from '../../src/domain/memory/Author.js';
import { Book } from '../../src/domain/memory/Book.js';
import { BookShare } from '../../src/domain/memory/BookShare.js';
import { ImageAsset } from '../../src/domain/memory/ImageAsset.js';
import { Memory } from '../../src/domain/memory/Memory.js';
import { NoteContent } from '../../src/domain/memory/NoteContent.js';
import { Photo } from '../../src/domain/memory/Photo.js';
import { DomainError } from '../../src/shared/domain/DomainError.js';

const now = new Date('2026-12-09T10:00:00.000Z');

function asset() {
  return ImageAsset.of({
    url: '/uploads/a.webp',
    width: 1200,
    height: 800,
    placeholderColor: '#d8c9b8',
    sizeBytes: 1024,
  });
}

function photo(position: number, caption = '一张照片') {
  return Photo.create({ position, asset: asset(), caption });
}

describe('Memory 聚合', () => {
  it('一句话：可以匿名', () => {
    const memory = Memory.createNote({
      author: Author.anonymous(),
      content: NoteContent.of('  再见，2026。  '),
      createdAt: now,
    });

    expect(memory.kind).toBe('note');
    expect(memory.content).toBe('再见，2026。');
    expect(memory.authorName).toBeNull();
    expect(memory.isAnonymous).toBe(true);
    expect(memory.photos).toHaveLength(0);
  });

  it('一句话：可以署名', () => {
    const memory = Memory.createNote({
      author: Author.of('  林 夕 '),
      content: NoteContent.of('谢谢这一年。'),
      createdAt: now,
    });

    expect(memory.authorName).toBe('林 夕');
    expect(memory.isAnonymous).toBe(false);
  });

  it('一句话：空内容与超长内容都被拒绝', () => {
    expect(() => NoteContent.of('   ')).toThrowError(DomainError);
    expect(() => NoteContent.of('字'.repeat(201))).toThrowError(DomainError);
  });

  it('署名超过 24 个字被拒绝', () => {
    expect(() => Author.of('字'.repeat(25))).toThrowError(DomainError);
  });

  it('摄影：1~3 张，每张都有介绍', () => {
    const memory = Memory.createPhotos({
      author: Author.of('阿树'),
      photos: [photo(0, '海边的清晨'), photo(1, '傍晚的窗')],
      createdAt: now,
    });

    expect(memory.kind).toBe('photos');
    expect(memory.content).toBeNull();
    expect(memory.photos.map((item) => item.caption.value)).toEqual(['海边的清晨', '傍晚的窗']);
  });

  it('摄影：列表预览图与灯箱高清图各自保留', () => {
    const preview = ImageAsset.of({
      url: '/uploads/a-preview.webp',
      width: 1200,
      height: 800,
      placeholderColor: '#d8c9b8',
      sizeBytes: 512,
    });
    const memory = Memory.createPhotos({
      author: Author.anonymous(),
      photos: [Photo.create({ position: 0, asset: asset(), preview, caption: '一张照片' })],
      createdAt: now,
    });

    const item = memory.toPrimitives().photos[0];
    expect(item?.url).toBe('/uploads/a.webp');
    expect(item?.previewUrl).toBe('/uploads/a-preview.webp');
    expect(item?.previewWidth).toBe(1200);
    expect(item?.previewHeight).toBe(800);
    expect(item?.previewSizeBytes).toBe(512);
  });

  it('摄影：旧数据没有预览图时回退到高清图', () => {
    const memory = Memory.createPhotos({
      author: Author.anonymous(),
      photos: [photo(0)],
      createdAt: now,
    });

    const item = memory.toPrimitives().photos[0];
    expect(item?.previewUrl).toBe(item?.url);
    expect(item?.previewWidth).toBe(item?.width);
    expect(item?.previewHeight).toBe(item?.height);
  });

  it('摄影：超过 3 张或没有照片都被拒绝', () => {
    expect(() => Memory.createPhotos({ author: Author.anonymous(), photos: [], createdAt: now })).toThrowError(
      DomainError,
    );
    expect(() =>
      Memory.createPhotos({
        author: Author.anonymous(),
        photos: [photo(0), photo(1), photo(2), photo(3)],
        createdAt: now,
      }),
    ).toThrowError(DomainError);
  });

  it('摄影：照片顺序必须连续', () => {
    expect(() =>
      Memory.createPhotos({ author: Author.anonymous(), photos: [photo(0), photo(2)], createdAt: now }),
    ).toThrowError(DomainError);
  });

  it('摄影：缺少介绍被拒绝，并指出是第几张', () => {
    try {
      Photo.create({ position: 1, asset: asset(), caption: '  ' });
      expect.unreachable('应当抛出领域错误');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect((error as DomainError).field).toBe('captions.1');
    }
  });

  it('restore 保持原有标识与时间', () => {
    const primitives = Memory.createNote({
      author: Author.of('小满'),
      content: NoteContent.of('明年见。'),
      createdAt: now,
    }).toPrimitives();

    const restored = Memory.restore({
      id: primitives.id,
      kind: primitives.kind,
      authorName: primitives.authorName,
      content: primitives.content,
      book: primitives.book,
      photos: [],
      createdAt: new Date(primitives.createdAt),
    });

    expect(restored.toPrimitives()).toEqual(primitives);
  });
});


describe('一本书', () => {
  it('书名必填，书的作者可以留空', () => {
    const book = Book.of({ title: '  百年孤独  ' });
    expect(book.title).toBe('百年孤独');
    expect(book.author).toBeNull();
    expect(() => Book.of({ title: '   ' })).toThrowError(DomainError);
  });

  it('书名与书的作者都有长度上限', () => {
    expect(() => Book.of({ title: '书'.repeat(61) })).toThrowError(DomainError);
    expect(() => Book.of({ title: '百年孤独', author: '人'.repeat(41) })).toThrowError(DomainError);
  });

  it('分享语必填', () => {
    expect(() => BookShare.of('   ')).toThrowError(DomainError);
    expect(BookShare.of('  读了很多遍。  ').value).toBe('读了很多遍。');
  });

  it('聚合同时保留书名、书的作者与分享语', () => {
    const memory = Memory.createBook({
      author: Author.of('小满'),
      book: Book.of({ title: '克拉拉与太阳', author: '石黑一雄' }),
      share: BookShare.of('原来爱也可以是一种信仰。'),
      createdAt: now,
    });

    expect(memory.kind).toBe('book');
    expect(memory.authorName).toBe('小满');
    expect(memory.book).toEqual({ title: '克拉拉与太阳', author: '石黑一雄' });
    expect(memory.content).toBe('原来爱也可以是一种信仰。');
    expect(memory.photos).toHaveLength(0);
  });

  it('restore 保持一本书的内容', () => {
    const primitives = Memory.createBook({
      author: Author.anonymous(),
      book: Book.of({ title: '我与地坛' }),
      share: BookShare.of('把日子过成自己的。'),
      createdAt: now,
    }).toPrimitives();

    const restored = Memory.restore({
      id: primitives.id,
      kind: primitives.kind,
      authorName: primitives.authorName,
      content: primitives.content,
      book: primitives.book,
      photos: [],
      createdAt: new Date(primitives.createdAt),
    });

    expect(restored.toPrimitives()).toEqual(primitives);
  });
});
