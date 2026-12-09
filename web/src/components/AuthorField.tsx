import { LIMITS } from '../types/memory';
import { countCharacters } from '../utils/format';

export interface AuthorValue {
  isAnonymous: boolean;
  name: string;
}

interface AuthorFieldProps {
  value: AuthorValue;
  onChange: (value: AuthorValue) => void;
  disabled?: boolean;
}

/** 署名方式：匿名，或留下名字。 */
export function AuthorField({ value, onChange, disabled }: AuthorFieldProps) {
  return (
    <div className="author">
      <div className="author__switch" role="group" aria-label="署名方式">
        <button
          className={`author__option${value.isAnonymous ? ' is-active' : ''}`}
          type="button"
          aria-pressed={value.isAnonymous}
          disabled={disabled}
          onClick={() => onChange({ ...value, isAnonymous: true })}
        >
          匿名
        </button>
        <button
          className={`author__option${!value.isAnonymous ? ' is-active' : ''}`}
          type="button"
          aria-pressed={!value.isAnonymous}
          disabled={disabled}
          onClick={() => onChange({ ...value, isAnonymous: false })}
        >
          署名
        </button>
      </div>

      {value.isAnonymous ? (
        <p className="author__hint">没有人会知道是你写的。</p>
      ) : (
        <label className="field">
          <span className="field__label">你的名字</span>
          <input
            className="field__input"
            type="text"
            value={value.name}
            maxLength={LIMITS.authorNameMaxLength}
            placeholder="怎么称呼你"
            disabled={disabled}
            onChange={(event) => onChange({ ...value, name: event.target.value })}
          />
        </label>
      )}
    </div>
  );
}

export function resolveAuthorName(value: AuthorValue): string | undefined {
  if (value.isAnonymous) {
    return undefined;
  }
  const name = value.name.trim();
  return countCharacters(name) > 0 ? name : undefined;
}
