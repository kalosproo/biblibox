import { Library } from 'lucide-react';
import { JournalDepth } from './journal-depth';

export function JournalCover() {
  return <JournalDepth className="book-stage">
    <div className="bound-volume">
      <div className="volume-leaves" />
      <div className="volume-ribbon" />
      <div className="volume-cover">
        <div className="volume-frame">
          <Library size={26} strokeWidth={1.4} />
          <span>Watch journal</span>
          <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" className="volume-plate">
            <circle cx="100" cy="100" r="95" strokeDasharray="1 4" />
            <circle cx="100" cy="100" r="88" />
            {Array.from({length: 32}, (_, i) => <ellipse key={i} cx="100" cy="100" rx="35" ry="83" strokeWidth=".65" transform={'rotate(' + i * 5.625 + ' 100 100)'} />)}
            <circle cx="100" cy="100" r="28" />
            <path fill="currentColor" d="M100 78Q102 98 122 100Q102 102 100 122Q98 102 78 100Q98 98 100 78Z" />
          </svg>
          <strong>biblibox.</strong>
        </div>
      </div>
    </div>
  </JournalDepth>;
}
