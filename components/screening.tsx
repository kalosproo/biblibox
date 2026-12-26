'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, X } from 'lucide-react';
import type { Kind } from '@/lib/providers/types';

const origin = 'https://embed.vidrift.net';
type Position = { season: number; episode: number; time: number };
const start: Position = { season: 1, episode: 1, time: 0 };
const index = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 10000;
const seconds = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 86400;

export function Screening({kind, id, name, standalone = false}: {
  kind: Kind; id: number; name: string; standalone?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [playing, setPlaying] = useState<Position | null>(null);
  const [saved, setSaved] = useState<Position | null>(null);
  const [notice, setNotice] = useState('');
  const key = 'biblibox-play:' + kind + ':' + id;
  const episodic = kind !== 'movie' && !standalone;
  function open() {
    let last = null;
    try {
      const value = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (index(value?.season) && index(value.episode) && seconds(value.time)) last = value;
    } catch {}
    setSaved(last);
    setNotice('');
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setNotice('If the player is unavailable, go back and try again later.'), 18000);
    function message(event: MessageEvent) {
      if (event.origin !== origin || !frame.current || event.source !== frame.current.contentWindow) return;
      const m = event.data;
      if (!m || typeof m.type !== 'string' || !m.type.startsWith('vidrift:')) return;
      clearTimeout(timer);
      if (m.type === 'vidrift:exit') return dialog.current?.close();
      if (m.type === 'vidrift:unreleased' || m.type === 'vidrift:wont-play') {
        setNotice(m.type === 'vidrift:unreleased' ? 'This title has not been released yet.' : 'This video is unavailable. Try another episode or come back later.');
        return;
      }
      if (m.type === 'vidrift:ended') {
        try { sessionStorage.removeItem(key); } catch {}
        setSaved(null);
        setNotice('Finished watching? Close the player to update your journal.');
        return;
      }
      if (m.type !== 'vidrift:progress' && m.type !== 'vidrift:paused') return;
      if (!seconds(m.currentTime) || m.currentTime < 5) return;
      if (kind === 'anime' ? Number(m.anilist?.id) !== id : Number(m.tmdbId) !== id) return;
      const episode = kind === 'anime' ? m.anilist?.episode : m.episode;
      if (episodic && (!index(episode) || (kind === 'tv' && !index(m.season)))) return;
      const next = {season: kind === 'tv' ? m.season : 1, episode: episodic ? episode : 1, time: Math.floor(m.currentTime)};
      setNotice('');
      setSaved(next);
      try { sessionStorage.setItem(key, JSON.stringify(next)); } catch {}
    }
    window.addEventListener('message', message);
    return () => { clearTimeout(timer); window.removeEventListener('message', message); };
  }, [playing, key, kind, id, episodic]);
  const path = kind === 'movie' ? 'movie/' + id : kind === 'tv'
    ? 'tv/' + id + '/' + playing?.season + '/' + playing?.episode
    : 'anilist/' + id + (episodic ? '/' + playing?.episode : '');
  return <>
    <button className="button screen-open" onClick={open} aria-haspopup="dialog"><Play size={15} fill="currentColor" aria-hidden />Watch</button>
    <dialog ref={dialog} className="screen-room" data-playing={!!playing} aria-label={'Watch ' + name}
      onClose={() => setPlaying(null)} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <section>
        <header><h2>{name}</h2><button type="button" className="sheet-close" aria-label="Close player" onClick={() => dialog.current?.close()}><X size={18} /></button></header>
        {playing ? <>
          <iframe title={'Vidrift player for ' + name} ref={frame}
            src={origin + '/embed/' + path + '?brandColor=d4d1ca&font=Poppins&exit=1&autonext=0&autoplay=0'}
            referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture" allowFullScreen
            onLoad={() => {
              if (playing.time) frame.current?.contentWindow?.postMessage({type:'vidrift:resume',currentTime:playing.time}, origin);
            }} />
          <footer><button className="button secondary" onClick={()=>{setPlaying(null);setNotice('');}}>Back to options</button>
          {notice && <p role="status">{notice}</p>}</footer>
        </> : <form className="form-stack" onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const season = Number(data.get('season') ?? 1);
          const episode = Number(data.get('episode') ?? 1);
          if (index(season) && index(episode)) setPlaying({...start, season, episode});
        }}>
          <p>Playback is provided by Vidrift. Only play titles you have permission to watch. Availability varies.</p>
          {episodic && <div className="episode-choice">
            {kind === 'tv' && <label>Season<input type="number" required min={1} max={10000} name="season" defaultValue={saved?.season ?? 1}/></label>}
            <label>Episode<input type="number" required min={1} max={10000} name="episode" defaultValue={saved?.episode ?? 1}/></label>
          </div>}
          {saved && <button type="button" className="button" onClick={()=>setPlaying(saved)}><RotateCcw size={16} aria-hidden />Resume {episodic && (kind==='tv' ? 'S'+saved.season+' E'+saved.episode : 'E'+saved.episode)} at {Math.floor(saved.time/60)}:{String(saved.time%60).padStart(2,'0')}</button>}
          <button type="submit" className={saved ? 'button secondary' : 'button'}><Play size={15} aria-hidden />{saved?'Play from start':'Open Vidrift player'}</button>
          <small>Resume stays in this tab. Your journal only changes when you edit it.</small>
        </form>}
      </section>
    </dialog>
  </>;
}
