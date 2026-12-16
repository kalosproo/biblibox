import { ImportForm } from '@/components/import-form';

export const metadata = { title: 'Import CSV', robots: { index: false } };

export default function Import() {
  return <section className="form-page"><h1>Import watch history</h1>
    <p>Choose a Letterboxd diary CSV, a title CSV, a Trakt history array or a Simkl list export. Biblibox exports also restore ratings, reviews and watch progress. Import up to 25 rows per batch.</p>
    <ImportForm />
  </section>;
}
