import { useEffect, useRef, useState } from 'react';

import { LIMITS } from '../types/memory';
import { countCharacters } from '../utils/format';
import { AuthorField, resolveAuthorName, type AuthorValue } from './AuthorField';

interface BookFormProps {
  isSubmitting: boolean;
  error: string | null;
  onSubmit: (input: {
    title: string;
    bookAuthor?: string;
    content: string;
    authorName?: string;
  }) => void;
}

/** 「一本书」频道：书名 + 书的作者（可选）+ 几句分享的话。 */
export function BookForm({ isSubmitting, error, onSubmit }: BookFormProps) {
  const [title, setTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [content, setContent] = useState('');
  const [author, setAuthor] = useState<AuthorValue>({ isAnonymous: true, name: '' });
  const titleRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const titleLength = countCharacters(title.trim());
  const shareLength = countCharacters(content.trim());
  const isTitleTooLong = titleLength > LIMITS.bookTitleMaxLength;
  const isShareTooLong = shareLength > LIMITS.bookShareMaxLength;
  const canSubmit =
    titleLength > 0 &&
    shareLength > 0 &&
    !isTitleTooLong &&
    !isShareTooLong &&
    !isSubmitting;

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
    titleRef.current?.focus();
  }, []);

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          onSubmit({
            title,
            bookAuthor: bookAuthor.trim() || undefined,
            content,
            authorName: resolveAuthorName(author),
          });
        }
      }}
    >
      <div className="form__intro">
        <p className="form__intro-title">2026 年，你读过最好的一本书</p>
        <p className="form__intro-text">留下书名和几句想说的话，也许会成为别人的下一年。</p>
      </div>

      <label className="field">
        <span className="field__label">书名</span>
        <input
          ref={titleRef}
          className="field__input"
          type="text"
          value={title}
          maxLength={LIMITS.bookTitleMaxLength}
          placeholder="例如：百年孤独"
          disabled={isSubmitting}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <label className="field">
        <span className="field__label">
          书的作者 <span className="field__optional">可不填</span>
        </span>
        <input
          className="field__input"
          type="text"
          value={bookAuthor}
          maxLength={LIMITS.bookAuthorMaxLength}
          placeholder="例如：加西亚·马尔克斯"
          disabled={isSubmitting}
          onChange={(event) => setBookAuthor(event.target.value)}
        />
      </label>

      <label className="field field--bare">
        <span className="field__label">想说的话</span>
        <textarea
          ref={textareaRef}
          className="field__textarea field__textarea--book"
          rows={3}
          value={content}
          placeholder="为什么是它？哪一段让你记到今天？"
          disabled={isSubmitting}
          onChange={(event) => setContent(event.target.value)}
        />
      </label>

      <p className={`form__counter${isShareTooLong ? ' is-over' : ''}`}>
        {shareLength} / {LIMITS.bookShareMaxLength}
      </p>

      <AuthorField value={author} onChange={setAuthor} disabled={isSubmitting} />

      {error ? (
        <p className="form__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form__actions">
        <button className="button button--solid button--block" type="submit" disabled={!canSubmit}>
          {isSubmitting ? '正在留下…' : '留下这本书'}
        </button>
      </div>
    </form>
  );
}
