import { formatNumber } from '../../utils/format';

/** Step 3: progress while batches are sent, or a clear stop with a way to continue if one fails. */
export default function ImportProgress({ created, total, importedBatches, totalBatches, error, onRetry, backTo }) {
  const percent = Math.round((importedBatches / totalBatches) * 100);

  return (
    <section className="panel" aria-labelledby="progress-title">
      <div className="panel__head">
        <h2 id="progress-title" className="panel__title">
          {error ? 'Import stopped' : 'Importing'}
        </h2>
      </div>
      <div className="progress-body">
        <div
          className="progress"
          role="progressbar"
          aria-label="Import progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="progress__fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="progress__text" aria-live="polite">
          {formatNumber(created)} of {formatNumber(total)} rows imported
        </p>

        {error && (
          <>
            <div className="form-alert" role="alert">
              {error.message}
            </div>
            <p className="progress__hint">
              The rows already imported stay in your workspace. Trying again continues from the batch that failed;
              earlier batches are not sent again.
            </p>
            <div className="import__actions">
              {backTo}
              <button type="button" className="btn btn--primary btn--inline" onClick={onRetry}>
                Try again
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}