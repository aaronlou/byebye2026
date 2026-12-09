import { useEffect, useState } from 'react';

interface HeaderProps {
  onCompose: () => void;
}

export function Header({ onCompose }: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className={`site-header${isScrolled ? ' is-scrolled' : ''}`}>
      <a className="site-header__brand" href="#top">
        留念 <span>2026</span>
      </a>
      <button className="button button--small button--quiet" type="button" onClick={onCompose}>
        写下来
      </button>
    </header>
  );
}
