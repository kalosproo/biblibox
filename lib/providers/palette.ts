import 'server-only';
import sharp from 'sharp';
import { artwork } from '@/lib/artwork';
import type { TitleSummary } from './types';

export async function extractPalette(title: TitleSummary) {
  const src = artwork(title.source, title.poster_path);
  if (!src) return null;
  try {
    const poster = await fetch(src, { cache: 'no-store', signal: AbortSignal.timeout(3500), redirect: 'error' });
    if (!poster.ok) return null;
    const bytes = Buffer.from(await poster.arrayBuffer());
    if (bytes.length > 5_000_000) return null;
    const pixels = await sharp(bytes, { limitInputPixels: 8_000_000 }).resize(28, 42, { fit: 'fill' }).toBuffer();
    const { dominant } = await sharp(pixels).stats();
    const hex = (multiplier: number) => '#' + [dominant.r, dominant.g, dominant.b]
      .map((value) => Math.round(value * multiplier).toString(16).padStart(2, '0')).join('');
    return { dominant: hex(1), dark: hex(.28) };
  } catch {
    return null;
  }
}
