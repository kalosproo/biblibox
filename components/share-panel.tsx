import { siteOrigin } from '@/lib/site';
import { ShareButtons } from './share-buttons';
import { ChevronDown, Images, Share2 } from 'lucide-react';

export function SharePanel({ path, cards = [] }: { path: string; cards?: { name: string; path: string }[] }) {
  return <section className="entry-editor share-panel" aria-label="Sharing">
    <h2><Share2 aria-hidden size={18} />Sharing</h2>
    <ShareButtons url={new URL(path, siteOrigin()).href} qr />
    {cards.length > 0 && <details><summary><Images aria-hidden size={17} />Share cards<ChevronDown aria-hidden size={16} /></summary>
      <ul className="share-formats">{cards.map((card) => <li key={card.path}><span>{card.name}</span>
        <a href={card.path} target="_blank" rel="noreferrer">Landscape</a>
        <a href={`${card.path}?size=story`} target="_blank" rel="noreferrer">Story</a>
      </li>)}</ul>
    </details>}
  </section>;
}
