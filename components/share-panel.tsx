import { siteOrigin } from '@/lib/site';
import { ShareButtons } from './share-buttons';

export function SharePanel({ path, cards = [] }: { path: string; cards?: { name: string; path: string }[] }) {
  return <section className="entry-editor" aria-label="Sharing">
    <ShareButtons url={new URL(path, siteOrigin()).href} qr />
    {cards.length > 0 && <details><summary>Share cards</summary>
      <ul className="compact-list">{cards.map((card) => <li key={card.path}><span>{card.name}</span>
        <a href={card.path} target="_blank" rel="noreferrer">Landscape</a>
        <a href={`${card.path}?size=story`} target="_blank" rel="noreferrer">Story</a>
      </li>)}</ul>
    </details>}
  </section>;
}
