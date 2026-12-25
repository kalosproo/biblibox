import type { MetadataRoute } from 'next';
import { brand } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand, short_name: brand,
    description: 'Collect the movies, anime and series that stay with you.',
    start_url: '/', scope: '/', display: 'standalone',
    background_color: '#101011', theme_color: '#101011',
    icons: [
      { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
