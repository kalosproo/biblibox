import { expect, it } from 'vitest';
import { historyRows } from '../lib/validation/history';

it('keeps Trakt movie identities and completion dates private on import', () => {
  const [movie]=historyRows([{movie:{title:'Eega',year:2012,ids:{tmdb:148265}},watched_at:'2025-08-03T14:00:00Z'}]);
  expect(movie).toMatchObject({external_id:'148265',source_kind:'movie',finished_on:'2025-08-03',is_private:'true'});
});

it('preserves the watchlist status and rating from Simkl', () => {
  const [movie]=historyRows({movies:[{movie:{title:'Eega'},status:'plantowatch',user_rating:8}]});
  expect(movie).toMatchObject({status:'planned',rating:'8'});
  expect(movie.finished_on).toBeUndefined();
});
