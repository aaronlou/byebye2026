import { useEffect, useRef, useState } from 'react';

import { LIMITS } from '../types/memory';
import { countCharacters } from '../utils/format';
import { AuthorField, resolveAuthorName, type AuthorValue } from './AuthorField';

interface NoteFormProps {
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (input: { content: string; authorName?: string }) => void;
}

export function NoteForm({ isSubmitting, error, onSubmit }: NoteFormProps) {
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState<AuthorValue>({ isAnonymous: true, name: '' });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const length = countCharacters(content.trim());
  const isTooLong = length > LIMITS.noteMaxLength;
  const canSubmit = length > 0 && !isTooLong && !isSubmitting;

  // 随内容自动撑高文本框。
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [content]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          onSubmit({ content, authorName: resolveAuthorName(author) });
        }
      }}
    >
      <label className="field field--bare">
        <span className="visually-hidden">想说的话</span>
        <textarea
          ref={textareaRef}
          className="field__textarea"
          rows={3}
          value={content}
          placeholder="这一年，想说的一句话…"
          disabled={isSubmitting}
          onChange={(event) => setContent(event.target.value)}
        />
      </label>

      <p className={`form__counter${isTooLong ? ' is-over' : ''}`}>
        {length} / {LIMITS.noteMaxLength}
      </p>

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
