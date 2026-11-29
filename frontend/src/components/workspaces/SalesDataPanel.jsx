import { Link } from 'react-router-dom';

/** Entry point to the import page. Shown to editors and owners only. */
export default function SalesDataPanel({ workspaceId }) {
  return (
    <section className="panel" aria-labelledby="sales-title">
      <div className="panel__head">
        <h2 id="sales-title" className="panel__title">
          Sales data
        </h2>
        <Link to={`/workspaces/${workspaceId}/import`} className="btn btn--secondary btn--sm btn--inline">
          Import data
        </Link>
      </div>
      <p className="panel__note">
        Dashboard widgets chart the sales records in this workspace. Upload a CSV file or load sample data to get
        started.
      </p>
    </section>
  );
}