export default function Loading() {
  return <section className="container-width page-stack route-loading" role="status">
    <span className="sr-only">Loading your library…</span>
    <div className="loading-line"/>
    <div className="loading-posters" aria-hidden="true">{[1,2,3,4].map(n=><div key={n}/>)}</div>
  </section>;
}
