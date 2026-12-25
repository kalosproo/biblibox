'use client';
import { ArrowUpRight, ChevronDown, Copy, QrCode, Share2 } from 'lucide-react';

import { useEffect, useState } from 'react';

export function ShareButtons({ url, qr }: { url: string; qr: boolean }) {
  const [message, setMessage] = useState('');
  const [native, setNative] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setNative(typeof navigator.share === 'function'));
    return () => clearTimeout(timer);
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Link copied.');
    } catch {
      setMessage('Select and copy the link below.');
    }
  }
  async function share() {
    try {
      await navigator.share({ url });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'AbortError') setMessage('Sharing is unavailable. Copy the link instead.');
    }
  }
  return <div className="form-stack share-options">
    <div className="form-links">
      <button type="button" className="button secondary" onClick={copy}><Copy size={16} aria-hidden />Copy link</button>
      {native && <button type="button" className="button secondary" onClick={share}><Share2 size={16} aria-hidden />Share</button>}
    </div>
    <p role="status">{message}</p>
    <details><summary>{qr && <QrCode aria-hidden size={17} />}{qr ? 'QR code and link' : 'Show link'}<ChevronDown aria-hidden size={16} /></summary>
      <label>Share link<textarea rows={2} className="share-url" readOnly value={url} onFocus={(event) => event.target.select()} /></label>
      {qr && <a href={`/api/qr?path=${encodeURIComponent(new URL(url).pathname)}`} target="_blank" rel="noreferrer">Open QR code<ArrowUpRight size={16} aria-hidden /></a>}
    </details>
  </div>;
}
