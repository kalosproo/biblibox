import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/site';
export default function robots(): MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:'/',disallow:['/auth/','/api/','/settings','/wrapped','/insights']},sitemap:new URL('/sitemap.xml',siteOrigin()).href};
}
