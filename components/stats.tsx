import { GlassPanel } from './glass-panel';
import type { collectionStats } from '@/lib/stats';

function Breakdown({ title, values }: { title: string; values: [string, number][] }) {
  const max = Math.max(1, ...values.map(([, count]) => count));
  return <GlassPanel className="stats-breakdown"><h2>{title}</h2>
    {values.length ? <dl>{values.map(([name, count]) => <div key={name}><dt>{name}</dt><dd><meter min={0} max={max} value={count} aria-label={name} /><span>{count}</span></dd></div>)}</dl> : <p>No data yet.</p>}
  </GlassPanel>;
}

export function Stats({ data }: { data: ReturnType<typeof collectionStats> }) {
  return <>
    <p className="credits">{data.count} titles · {data.hours} hours watched (estimated from available runtimes)</p>
    <div className="stats-grid">
      <Breakdown title="Completed by type" values={data.watchedTypes} />
      <Breakdown title="Most-watched original languages" values={data.languages.map(([code, count]) => {
        try { return [new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code, count]; }
        catch { return [code, count]; }
      })} />
      <Breakdown title="Annual completions" values={data.years} />
      <Breakdown title="By media type" values={data.types} />
      <Breakdown title="By watch status" values={data.statuses} />
      <Breakdown title="Top genres" values={data.genres} />
      <Breakdown title="Rating spread" values={data.ratings} />
      <Breakdown title="By release decade" values={data.decades} />
      <Breakdown title="Finished per month" values={data.months} />
    </div>
  </>;
}
