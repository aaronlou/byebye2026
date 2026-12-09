import type { Memory, PhotoView } from '../types/memory';
import { formatDateTime } from '../utils/format';
import { PhotoImage } from './PhotoImage';

interface PhotoEntryProps {
  memory: Memory;
  onOpen: (photos: PhotoView[], index: number) => void;
}

export function PhotoEntry({ memory, onOpen }: PhotoEntryProps) {
  return (
    <article className="entry entry--photos">
      <div className="photos" data-count={memory.photos.length}>
        {memory.photos.map((photo, index) => (
          <figure className="photo" key={photo.id}>
            <button
              className="photo__trigger"
              type="button"
              aria-label={`查看照片：${photo.caption}`}
              onClick={() => onOpen(memory.photos, index)}
            >
              <PhotoImage
                url={photo.previewUrl}
                alt={photo.caption}
                width={photo.previewWidth}
                height={photo.previewHeight}
                placeholderColor={photo.placeholderColor}
              />
              <span className="photo__open" aria-hidden="true">
                查看
              </span>
            </button>
            <figcaption className="photo__caption">
              <span className="photo__index" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              {photo.caption}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="entry__meta">
        <span>{memory.authorName ?? '匿名'}</span>
        <span className="entry__dot" aria-hidden="true">
          ·
        </span>
        <time dateTime={memory.createdAt}>{formatDateTime(memory.createdAt)}</time>
      </p>
    </article>
  );
}
