import { useEffect, useRef, useState } from 'react';

import { LIMITS } from '../types/memory';
import { countCharacters, formatBytes } from '../utils/format';
import { AuthorField, resolveAuthorName, type AuthorValue } from './AuthorField';

interface Draft {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
}

interface PhotoFormProps {
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (input: { photos: File[]; captions: string[]; authorName?: string }) => void;
}

export function PhotoForm({ isSubmitting, error, onSubmit }: PhotoFormProps) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [author, setAuthor] = useState<AuthorValue>({ isAnonymous: true, name: '' });
  const inputRef = useRef<HTMLInputElement>(null);
  const draftsRef = useRef<Draft[]>([]);

  useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);

  useEffect(
    () => () => {
      for (const draft of draftsRef.current) {
        URL.revokeObjectURL(draft.previewUrl);
      }
    },
    [],
  );

  const addFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files);
    const remaining = LIMITS.maxPhotos - drafts.length;
    if (remaining <= 0) {
      setLocalError(`最多上传 ${LIMITS.maxPhotos} 张照片`);
      return;
    }

    const accepted: Draft[] = [];
    const rejected: string[] = [];
    for (const file of incoming) {
      if (accepted.length >= remaining) {
        rejected.push(`最多上传 ${LIMITS.maxPhotos} 张照片`);
        break;
      }
      if (!(LIMITS.acceptedImageTypes as readonly string[]).includes(file.type)) {
        rejected.push(`「${file.name}」不是支持的图片格式`);
        continue;
      }
      if (file.size > LIMITS.maxPhotoBytes) {
        rejected.push(`「${file.name}」超过 ${formatBytes(LIMITS.maxPhotoBytes)}`);
        continue;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        previewUrl: URL.createObjectURL(file),
        caption: '',
      });
    }

    if (accepted.length > 0) {
      setDrafts((previous) => [...previous, ...accepted]);
    }
    setLocalError(rejected[0] ?? null);
  };

  const removeDraft = (id: string) => {
    setDrafts((previous) => {
      const target = previous.find((draft) => draft.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return previous.filter((draft) => draft.id !== id);
    });
    setLocalError(null);
  };

  const updateCaption = (id: string, caption: string) => {
    setDrafts((previous) => previous.map((draft) => (draft.id === id ? { ...draft, caption } : draft)));
  };

  const captionsReady = drafts.every((draft) => {
    const length = countCharacters(draft.caption.trim());
    return length > 0 && length <= LIMITS.captionMaxLength;
  });
  const canSubmit = drafts.length > 0 && captionsReady && !isSubmitting;
  const isFull = drafts.length >= LIMITS.maxPhotos;

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          onSubmit({
            photos: drafts.map((draft) => draft.file),
            captions: drafts.map((draft) => draft.caption.trim()),
            authorName: resolveAuthorName(author),
          });
        }
      }}
    >
      {isFull ? null : (
        <div
          className={`dropzone${isDragging ? ' is-dragging' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="选择照片"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setIsDragging(false);
            if (event.dataTransfer.files.length > 0) {
              addFiles(event.dataTransfer.files);
            }
          }}
        >
          <p className="dropzone__title">点击选择，或把照片拖到这里</p>
          <p className="dropzone__hint">
            {LIMITS.maxPhotos} 张以内 · JPG / PNG / WebP · 单张不超过 {formatBytes(LIMITS.maxPhotoBytes)}
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept={LIMITS.acceptedImageTypes.join(',')}
        multiple
        onChange={(event) => {
          if (event.target.files && event.target.files.length > 0) {
            addFiles(event.target.files);
          }
          event.target.value = '';
        }}
      />

      {drafts.length > 0 ? (
        <ul className="drafts">
          {drafts.map((draft, index) => (
            <li className="draft" key={draft.id}>
              <img className="draft__thumb" src={draft.previewUrl} alt="" />
              <label className="field field--bare draft__field">
                <span className="visually-hidden">第 {index + 1} 张照片的介绍</span>
                <input
                  className="field__input"
                  type="text"
                  value={draft.caption}
                  maxLength={LIMITS.captionMaxLength}
                  placeholder="为这张照片写一句话…"
                  disabled={isSubmitting}
                  onChange={(event) => updateCaption(draft.id, event.target.value)}
                />
              </label>
              <button
                className="draft__remove"
                type="button"
                aria-label={`移除第 ${index + 1} 张照片`}
                disabled={isSubmitting}
                onClick={() => removeDraft(draft.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {localError ? (
        <p className="form__error" role="alert">
          {localError}
        </p>
      ) : null}

      <AuthorField value={author} onChange={setAuthor} disabled={isSubmitting} />

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form__actions">
        <button className="button button--solid button--block" type="submit" disabled={!canSubmit}>
          {isSubmitting ? '正在留下…' : '留下'}
        </button>
      </div>
    </form>
  );
}
