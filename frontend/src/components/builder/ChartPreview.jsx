import ChartView from '../charts/ChartView';
import { isCurrent } from '../../utils/widgetRecipe';

/** The live preview: a hint while the recipe is incomplete, then the real chart from the real data. */
export default function ChartPreview({ recipe, status, preview, importLink }) {
  if (!status.ready) {
    return (
      <div className="chart-area chart-area--idle" aria-live="polite">
        <p>{status.message}</p>
      </div>
    );
  }

  if (preview.error) {
    return (
      <div className="chart-area chart-area--idle">
        <div className="form-alert" role="alert">
          Couldn’t load the preview. {preview.error.message}
        </div>
        <button type="button" className="btn btn--secondary btn--sm btn--inline" onClick={preview.reload}>
          Try again
        </button>
      </div>
    );
  }

  // Never draw a response that belongs to an earlier version of the recipe.
  if (!preview.data || !isCurrent(preview.data, recipe)) {
    return (
      <div className="chart-area" aria-busy="true" role="status" aria-label="Loading preview">
        <div className="chart-skeleton" />
      </div>
    );
  }

  return (
    <div className="chart-area">
      <ChartView chartType={recipe.chartType} response={preview.data} importLink={importLink} />
    </div>
  );
}