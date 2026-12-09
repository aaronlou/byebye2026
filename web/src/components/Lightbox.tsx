import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { PhotoView } from '../types/memory';

interface LightboxProps {
  photos: PhotoView[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/** 摄影作品的全屏预览：左右切换、键盘操作、点击空白处关闭。 */
export function Lightbox({ photos, index, onIndexChange, onClose }: LightboxProps) {
  useBodyScrollLock(true);

  const photo = photos[index] ?? photos[0];
  const hasMultiple = photos.length > 1;

  const goPrevious = useCallback(() => {
    onIndexChange((index - 1 + photos.length) % photos.length);
  }, [index, onIndexChange, photos.length]);

  const goNext = useCallback(() => {
    onIndexChange((index + 1) % photos.length);
  }, [index, onIndexChange, photos.length]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        goPrevious();
      } else if (event.key === 'ArrowRight') {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrevious, onClose]);

  if (!photo) {
    return null;
  }

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="照片预览" onClick={onClose}>
      <button className="lightbox__close" type="button" onClick={onClose}>
        关闭
      </button>

      <div className="lightbox__stage">
        {hasMultiple ? (
          <button
            className="lightbox__nav lightbox__nav--previous"
            type="button"
            aria-label="上一张"
            onClick={(event) => {
              event.stopPropagation();
              goPrevious();
            }}
          >
            ‹
          </button>
        ) : null}

        <figure className="lightbox__figure" onClick={(event) => event.stopPropagation()}>
          <div className="lightbox__image-wrap">
            <img
              className="lightbox__image"
              src={photo.url}
              alt={photo.caption}
              style={{ backgroundColor: photo.placeholderColor }}
            />
          </div>
          <figcaption className="lightbox__caption">
            <p>{photo.caption}</p>
            {hasMultiple ? (
              <p className="lightbox__counter">
                {index + 1} / {photos.length}
              </p>
            ) : null}
          </figcaption>
        </figure>

        {hasMultiple ? (
          <button
            className="lightbox__nav lightbox__nav--next"
            type="button"
            aria-label="下一张"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
          >
            ›
          </button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
