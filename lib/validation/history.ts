import { z } from 'zod';

const media=z.object({title:z.string().min(1).max(180),year:z.number().int().optional(),ids:z.object({tmdb:z.union([z.number(),z.string()]).optional()}).optional()});
const record=z.object({
  movie:media.optional(),show:media.optional(),anime:media.optional(),episode:z.unknown().optional(),
  watched_at:z.string().optional(),last_watched_at:z.string().optional(),status:z.string().optional(),user_rating:z.number().optional(),
});

export function historyRows(input:unknown): Record<string,string>[] {
  const groups=Array.isArray(input)?[input]:Object.values(z.object({
    movies:z.array(z.unknown()).optional(),shows:z.array(z.unknown()).optional(),anime:z.array(z.unknown()).optional(),
  }).parse(input));
  const rows: Record<string,string>[]=[];
  for(const raw of groups.flat()) {
    const value=record.parse(raw);
    const title=value.movie ?? value.show ?? value.anime;
    if(!title) throw new Error('Missing title');
    const state=value.status ?? (value.episode?'watching':'completed');
    const status=({plantowatch:'planned',hold:'paused',nottime:'dropped'} as Record<string,string>)[state] ?? state;
    const row:Record<string,string>={title:title.title,year:String(title.year??''),status,is_private:'true',rating:String(value.user_rating??'')};
    if(status==='completed') row.finished_on=(value.watched_at ?? value.last_watched_at ?? '').slice(0,10);
    if(title.ids?.tmdb && !value.anime) Object.assign(row,{source:'tmdb',source_kind:value.movie?'movie':'tv',external_id:String(title.ids.tmdb)});
    if(value.anime) row.type_override='anime';
    rows.push(row);
  }
  return rows;
}
