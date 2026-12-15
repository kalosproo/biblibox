import { ImportForm } from '@/components/import-form';

export const metadata = { title: 'Import CSV', robots: { index: false } };

export default function Import() {
  return <section className="form-page"><h1>Import CSV</h1>
    <p>Use a CSV with a title column and an optional year column. Biblibox exports also restore ratings, reviews and watch progress. Import up to 25 rows per batch.</p>
    <ImportForm />
  </section>;
}
