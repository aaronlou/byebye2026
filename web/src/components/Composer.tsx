import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { createBook, createNote, createPhotoMemory } from '../api/memories';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { ComposerTab } from '../types/composer';
import type { Memory } from '../types/memory';
import { BookForm } from './BookForm';
import { NoteForm } from './NoteForm';
import { PhotoForm } from './PhotoForm';

interface ComposerProps {
  isOpen: boolean;
  initialTab: ComposerTab;
  onClose: () => void;
  onPublished: (memory: Memory) => void;
}

const TABS: Array<{ value: ComposerTab; label: string }> = [
  { value: 'note', label: '一句话' },
  { value: 'photos', label: '摄影' },
  { value: 'book', label: '一本书' },
];

/** 发布弹层：三种形态共用一个容器，各自的表单互不干扰。 */
export function Composer({ isOpen, initialTab, onClose, onPublished }: ComposerProps) {
  const [tab, setTab] = useState<ComposerTab>(initialTab);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setError(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const submit = useCallback(
    async (action: () => Promise<{ memory: Memory }>) => {
      setIsSubmitting(true);
      setError(null);
      try {
        const { memory } = await action();
        onPublished(memory);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : '发布失败，请稍后再试');
      } finally {
        setIsSubmitting(false);
      }
    },
    [onPublished],
  );

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="modal__panel">
        <header className="modal__header">
          <h2 className="modal__title" id="composer-title">
            写下留念
          </h2>
          <button className="button button--small button--quiet modal__close" type="button" disabled={isSubmitting} onClick={onClose}>
            关闭
          </button>
        </header>

        <div className="modal__tabs" role="tablist" aria-label="留念形态">
          {TABS.map((item) => (
            <button
              key={item.value}
              className={`modal__tab${tab === item.value ? ' is-active' : ''}`}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              disabled={isSubmitting}
              onClick={() => {
                setTab(item.value);
                setError(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="modal__body">
          {tab === 'note' ? (
            <NoteForm
              key="note"
              isSubmitting={isSubmitting}
              error={error}
              onSubmit={(input) => void submit(() => createNote(input))}
            />
          ) : tab === 'photos' ? (
            <PhotoForm
              key="photos"
              isSubmitting={isSubmitting}
              error={error}
              onSubmit={(input) => void submit(() => createPhotoMemory(input))}
            />
          ) : (
            <BookForm
              key="book"
              isSubmitting={isSubmitting}
              error={error}
              onSubmit={(input) => void submit(() => createBook(input))}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
