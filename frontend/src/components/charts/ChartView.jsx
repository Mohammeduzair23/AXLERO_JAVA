import { Link } from 'react-router-dom';
import ChartRenderer from './ChartRenderer';
import { chartFitNotice } from '../../utils/chartFit';

/**
 * Draws a metric result, or says why there is nothing to draw.
 * Shared by the builder preview and the dashboard cards, so both treat "no data" and "poor fit" the same way.
 * `importLink` is only passed to people who may import data.
 */
export default function ChartView({ chartType, response, height, importLink }) {
  const points = response.data;
  if (points.length === 0) {
    return (
      <div className="chart-empty">
        <p>There is no sales data in this workspace yet.</p>
        {importLink && (
          <Link to={importLink} className="btn btn--secondary btn--sm btn--inline">
            Import sales data
          </Link>
        )}
      </div>
    );
  }

  const notice = chartFitNotice(chartType, points.length);
  return (
    <>
      <ChartRenderer chartType={chartType} response={response} height={height} />
      {notice && (
        <div className="form-alert form-alert--warn" role="status">
          {notice}
        </div>
      )}
    </>
  );
}