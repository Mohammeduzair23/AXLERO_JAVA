import { useRef, useState } from 'react';
import { buildTemplateCsv, MAX_FILE_BYTES, MAX_ROWS } from '../../utils/salesCsv';

const COLUMNS = [
  { name: 'region', example: 'North', rule: 'Up to 50 characters' },
  { name: 'product', example: 'Widget', rule: 'Up to 100 characters' },
  { name: 'amount', example: '1250.50', rule: '0 or more, at most 2 decimal places' },
  { name: 'quantity', example: '3', rule: 'Whole number, 1 or more' },
  { name: 'sale_date', example: '2026-03-05', rule: 'Written as YYYY-MM-DD' },
];

function downloadTemplate() {
  const blob = new Blob([buildTemplateCsv()], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sales-template.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Step 1: pick a CSV file (or drop one) or load the sample data. */
export default function ImportSource({ problem, onFile, onSample }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    onFile(event.dataTransfer.files?.[0]);
  }

  return (
    <>
      {problem && (
        <div className="form-alert import__alert" role="alert">
          {problem}
        </div>
      )}

      <div className="import-grid">
        <section
          className={`source-card dropzone${dragging ? ' is-dragging' : ''}`}
          aria-labelledby="upload-title"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <h2 id="upload-title" className="source-card__title">
            Upload a CSV file
          </h2>
          <p className="source-card__text">
            Drag a file here, or choose one. Up to {MAX_FILE_BYTES / (1024 * 1024)} MB and{' '}
            {MAX_ROWS.toLocaleString('en-IN')} rows.
          </p>
          <button type="button" className="btn btn--primary btn--inline" onClick={() => inputRef.current?.click()}>
            Choose file
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="import__file-input"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = ''; // lets the same file be chosen again
            }}
          />
        </section>

        <section className="source-card" aria-labelledby="sample-title">
          <h2 id="sample-title" className="source-card__title">
            Use sample data
          </h2>
          <p className="source-card__text">
            400 realistic sales across four regions and five products over the last year, for trying out dashboards.
          </p>
          <button type="button" className="btn btn--secondary btn--inline" onClick={onSample}>
            Load sample data
          </button>
        </section>
      </div>

      <section className="panel import__format" aria-labelledby="format-title">
        <div className="panel__head">
          <h2 id="format-title" className="panel__title">
            File format
          </h2>
          <button type="button" className="btn btn--secondary btn--sm btn--inline" onClick={downloadTemplate}>
            Download template
          </button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Column</th>
                <th scope="col">Example</th>
                <th scope="col">Rule</th>
              </tr>
            </thead>
            <tbody>
              {COLUMNS.map((column) => (
                <tr key={column.name}>
                  <th scope="row">{column.name}</th>
                  <td>{column.example}</td>
                  <td>{column.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel__note panel__note--foot">
          The first row must be the column names. Rows with a problem are skipped, and you will see which ones before
          anything is imported.
        </p>
      </section>
    </>
  );
}