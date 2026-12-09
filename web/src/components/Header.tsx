interface HeaderProps {
  onCompose: () => void;
}

export function Header({ onCompose }: HeaderProps) {
  return (
    <header className="site-header">
      <a className="site-header__brand" href="#top">
        留念 <span>2026</span>
      </a>
      <button className="text-button" type="button" onClick={onCompose}>
        写下来
      </button>
    </header>
  );
}
