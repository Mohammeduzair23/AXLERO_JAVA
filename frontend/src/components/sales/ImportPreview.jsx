import { formatMoney, formatNumber } from '../../utils/format';

const PREVIEW_ROWS = 5;
const PROBLEMS_SHOWN = 10;

/** Step 2: what was read, what will be skipped, and a last chance to back out. */
export default function ImportPreview({ sourceLabel, parsed, blocked, onBack, onImport }) {
  const ready = parsed.records.length;
  const skipped = parsed.problems.length;

  return (
    <section className="panel" aria-labelledby="review-title">
      <div className="panel__head">
        <h2 id="review-title" className="panel__title">
          Review
        </h2>
        <span className="panel__sub">{sourceLabel}</span>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat__value">{formatNumber(ready)}</span>
          <span className="stat__label">{ready === 1 ? 'row ready to import' : 'rows ready to import'}</span>
        </div>
        {skipped > 0 && (
          <div className="stat stat--warn">
            <span className="stat__value">{formatNumber(skipped)}</span>
            <span className="stat__label">{skipped === 1 ? 'row will be skipped' : 'rows will be skipped'}</span>
          </div>
        )}
      </div>

      {blocked && (
        <div className="form-alert import__alert" role="alert">
          {blocked} Importing them again would create duplicate records.
        </div>
      )}

      {parsed.warning && (
        <div className="form-alert form-alert--warn import__alert" role="status">
          {parsed.warning}
        </div>
      )}

      {ready > 0 && (
        <div className="table-wrap" role="region" aria-label="First rows of the file" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Region</th>
                <th scope="col">Product</th>
                <th scope="col" className="num">
                  Amount
                </th>
                <th scope="col" className="num">
                  Quantity
                </th>
                <th scope="col">Sale date</th>
              </tr>
            </thead>
            <tbody>
              {parsed.records.slice(0, PREVIEW_ROWS).map((record, index) => (
                <tr key={index}>
                  <td>{record.region}</td>
                  <td>{record.product}</td>
                  <td className="num">{formatMoney(record.amount)}</td>
                  <td className="num">{formatNumber(record.quantity)}</td>
                  <td>{record.saleDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {skipped > 0 && (
        <div className="problems">
          <h3 className="problems__title">Rows that will be skipped</h3>
          <ul className="problems__list">
            {parsed.problems.slice(0, PROBLEMS_SHOWN).map((problem) => (
              <li key={problem.row}>
                <span className="problems__row">Row {problem.row}</span> {problem.message}
              </li>
            ))}
          </ul>
          {skipped > PROBLEMS_SHOWN && <p className="problems__more">and {formatNumber(skipped - PROBLEMS_SHOWN)} more.</p>}
        </div>
      )}

      {ready === 0 && (
        <p className="panel__note" role="alert">
          There is nothing to import: every row has a problem. Fix the file and choose it again.
        </p>
      )}

      <div className="import__actions">
        <button type="button" className="btn btn--secondary btn--inline" onClick={onBack}>
          Choose another file
        </button>
        {ready > 0 && !blocked && (
          <button type="button" className="btn btn--primary btn--inline" onClick={onImport}>
            Import {formatNumber(ready)} {ready === 1 ? 'row' : 'rows'}
          </button>
        )}
      </div>
    </section>
  );
}