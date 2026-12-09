/**
 * 本地演示数据：写入几句留念和几组摄影作品（图片由 SVG 现场生成）。
 *
 *   npm run seed          已有数据时跳过
 *   npm run seed -- --force   无论如何都写入
 */
import path from 'node:path';

import sharp from 'sharp';

import { CreateBookUseCase } from '../src/application/memory/useCases/CreateBookUseCase.js';
import { CreateNoteUseCase } from '../src/application/memory/useCases/CreateNoteUseCase.js';
import { CreatePhotoMemoryUseCase } from '../src/application/memory/useCases/CreatePhotoMemoryUseCase.js';
import { loadEnv } from '../src/infrastructure/config/env.js';
import { SharpImageProcessor } from '../src/infrastructure/imaging/SharpImageProcessor.js';
import { openDatabase } from '../src/infrastructure/persistence/sqlite/openDatabase.js';
import { SqliteMemoryRepository } from '../src/infrastructure/persistence/sqlite/SqliteMemoryRepository.js';
import { LocalImageStorage } from '../src/infrastructure/storage/LocalImageStorage.js';
import { SystemClock } from '../src/infrastructure/time/SystemClock.js';

const NOTES: Array<{ content: string; authorName?: string }> = [
  { content: '今年学会了慢下来。\n原来很多事，等一等就会有答案。', authorName: '林夕' },
  { content: '搬了两次家，换了一份工作，养活了一盆绿萝。', authorName: '阿树' },
  { content: '谢谢那个在雨里替我撑伞的人。' },
  { content: '再见啦，2026。我会记得你。' },
  { content: '去了很远的地方，也回到了最想回的地方。', authorName: '小满' },
];

const BOOKS: Array<{
  title: string;
  bookAuthor: string;
  content: string;
  authorName?: string;
}> = [
  {
    title: '百年孤独',
    bookAuthor: '加西亚·马尔克斯',
    content: '读完之后，好像能听懂雨声了。孤独不是身边没有人，而是没有人真正看见你。',
    authorName: '林夕',
  },
  {
    title: '克拉拉与太阳',
    bookAuthor: '石黑一雄',
    content: '一个机器孩子眼里的爱，比很多人都更接近爱本身。合上书之后，我看了很久窗外。',
    authorName: '小满',
  },
  {
    title: '我与地坛',
    bookAuthor: '史铁生',
    content: '他把轮椅停在园子里，也把日子重新过了一遍。读它的时候，我不再急着赶路。',
  },
];

const PHOTO_SETS: Array<{ authorName?: string; photos: Array<{ caption: string; svg: string }> }> = [
  {
    authorName: '阿树',
    photos: [
      {
        caption: '海边的清晨，风很大，心很静。',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1066">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#f3d9c0"/><stop offset="0.55" stop-color="#eab896"/><stop offset="1" stop-color="#c98f7a"/>
            </linearGradient>
            <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#8fa3ad"/><stop offset="1" stop-color="#4f6672"/>
            </linearGradient>
          </defs>
          <rect width="1600" height="640" fill="url(#sky)"/>
          <circle cx="1080" cy="560" r="90" fill="#fff3e2" opacity="0.9"/>
          <rect y="620" width="1600" height="446" fill="url(#sea)"/>
          <rect y="620" width="1600" height="3" fill="#f7e6d4" opacity="0.7"/>
        </svg>`,
      },
      {
        caption: '傍晚的窗，把一天切成两半。',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500">
          <defs><linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9dcc8"/><stop offset="1" stop-color="#b89f84"/></linearGradient></defs>
          <rect width="1200" height="1500" fill="url(#wall)"/>
          <rect x="260" y="220" width="680" height="900" fill="#fbf2e1"/>
          <rect x="596" y="220" width="8" height="900" fill="#b89f84"/>
          <rect x="260" y="660" width="680" height="8" fill="#b89f84"/>
          <polygon points="260,1120 940,1120 1200,1500 0,1500" fill="#f7e9d2" opacity="0.55"/>
        </svg>`,
      },
    ],
  },
  {
    photos: [
      {
        caption: '山与雾，一层又一层。',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
          <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6da"/><stop offset="1" stop-color="#d9cbb9"/></linearGradient></defs>
          <rect width="1600" height="900" fill="url(#g)"/>
          <path d="M0 520 Q400 380 800 500 T1600 460 V900 H0Z" fill="#b9ab9c"/>
          <path d="M0 620 Q380 520 760 620 T1600 580 V900 H0Z" fill="#9a8b7d"/>
          <path d="M0 740 Q420 660 820 740 T1600 700 V900 H0Z" fill="#77695d"/>
        </svg>`,
      },
      {
        caption: '街角那盏灯，亮了一整年。',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200">
          <defs><radialGradient id="glow" cx="0.5" cy="0.38" r="0.5"><stop offset="0" stop-color="#f6c98f" stop-opacity="0.95"/><stop offset="1" stop-color="#2b2622" stop-opacity="0"/></radialGradient></defs>
          <rect width="1200" height="1200" fill="#2b2622"/>
          <rect width="1200" height="1200" fill="url(#glow)"/>
          <rect x="594" y="460" width="12" height="740" fill="#1a1715"/>
          <circle cx="600" cy="450" r="26" fill="#fff1d6"/>
        </svg>`,
      },
      {
        caption: '午后的一束光，落在旧木桌上。',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600">
          <rect width="1200" height="1600" fill="#d8c7b0"/>
          <polygon points="0,0 760,0 1200,700 1200,1600 300,1600 0,900" fill="#f3e7d3" opacity="0.85"/>
          <rect x="0" y="1180" width="1200" height="420" fill="#8d7560"/>
          <rect x="0" y="1180" width="1200" height="6" fill="#6d5847"/>
        </svg>`,
      },
    ],
  },
];

async function main() {
  const env = loadEnv();
  const force = process.argv.includes('--force');
  const database = openDatabase(path.join(env.DATA_DIR, 'byebye2026.sqlite'));
  const repository = new SqliteMemoryRepository(database);

  const stats = repository.countByKind();
  const shouldWriteNotes = force || stats.notes === 0;
  const shouldWritePhotos = force || stats.photoSets === 0;
  const shouldWriteBooks = force || stats.books === 0;

  if (!shouldWriteNotes && !shouldWritePhotos && !shouldWriteBooks) {
    console.log('数据库里三种留念都已经有了，跳过。需要重复写入请使用：npm run seed -- --force');
    database.close();
    return;
  }

  const clock = new SystemClock();
  const createNote = new CreateNoteUseCase(repository, clock);
  const createBook = new CreateBookUseCase(repository, clock);
  const createPhotos = new CreatePhotoMemoryUseCase(
    repository,
    new SharpImageProcessor(),
    new LocalImageStorage(path.join(env.DATA_DIR, 'uploads')),
    clock,
  );

  let noteCount = 0;
  let photoCount = 0;
  let bookCount = 0;

  if (shouldWriteNotes) {
    for (const note of NOTES) {
      createNote.execute(note);
    }
    noteCount = NOTES.length;
  }

  if (shouldWriteBooks) {
    for (const book of BOOKS) {
      createBook.execute(book);
    }
    bookCount = BOOKS.length;
  }

  if (shouldWritePhotos) {
    for (const set of PHOTO_SETS) {
      const photos = await Promise.all(
        set.photos.map(async (photo) => ({
          caption: photo.caption,
          file: {
            originalName: 'seed.svg',
            mimeType: 'image/png',
            buffer: await sharp(Buffer.from(photo.svg)).png().toBuffer(),
          },
        })),
      );
      await createPhotos.execute({ authorName: set.authorName, photos });
    }
    photoCount = PHOTO_SETS.length;
  }

  console.log(`已写入 ${noteCount} 句话、${photoCount} 组摄影、${bookCount} 本书。`);
  database.close();
}

await main();
