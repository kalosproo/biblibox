'use client';

import { useEffect, useRef } from 'react';
import { TitleSearch } from './title-search';

export function SearchPalette() {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) {
          dialog.current?.showModal();
          dialog.current?.querySelector('input')?.focus();
        }
      }
    };
    window.addEventListener('keydown', open);
    return () => window.removeEventListener('keydown', open);
  }, []);

  return <dialog ref={dialog} className="search-palette" aria-labelledby="palette-heading"
    onClick={(event) => { if (event.target instanceof Element && event.target.closest('a[href]')) dialog.current?.close(); }}>
    <div className="entry-editor">
      <div className="form-links"><h2 id="palette-heading">Find a title</h2><button type="button" className="button secondary" onClick={() => dialog.current?.close()}>Close</button></div>
      <TitleSearch />
    </div>
  </dialog>;
}
