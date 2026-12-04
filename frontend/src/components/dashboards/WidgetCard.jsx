import { Link } from 'react-router-dom';
import ChartView from '../charts/ChartView';
import { ChevronDown, ChevronUp, Grip } from '../ui/Icons';
import useAsync from '../../hooks/useAsync';
import { getWidgetData } from '../../api/dashboardApi';
import { describeWidget } from '../../utils/labels';

const CARD_CHART_HEIGHT = 260;

/** Loads and draws one widget. Its states are its own, so one slow or failing widget never blocks the others. */
function WidgetData({ widget, workspaceId, dashboardId, importLink }) {
  const { data, error, reload } = useAsync(
    () => getWidgetData(workspaceId, dashboardId, widget.id),
    [workspaceId, dashboardId, widget.id, widget.metricField, widget.aggregationType, widget.groupByField],
  );

  if (error) {
    return (
      <div className="widget-card__state">
        <div className="form-alert" role="alert">
          Couldn’t load this widget. {error.message}
        </div>
        <button type="button" className="btn btn--secondary btn--sm btn--inline" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="widget-card__state" role="status" aria-label={`Loading ${widget.title}`}>
        <div className="chart-skeleton chart-skeleton--card" />
      </div>
    );
  }
  return <ChartView chartType={widget.chartType} response={data} height={CARD_CHART_HEIGHT} importLink={importLink} />;
}

/**
 * One widget on the dashboard. Editors also get the reorder controls (move buttons, and a handle to drag),
 * Edit, and Delete; viewers just see the chart.
 */
export default function WidgetCard({ widget, index, total, workspaceId, dashboardId, canEdit, saving, drag, onMoveBy, onDelete }) {
  const titleId = `widget-${widget.id}-title`;
  const className = ['widget-card', drag.dragging && 'is-dragging', drag.target && 'is-drop-target'].filter(Boolean).join(' ');

  return (
    <article className={className} data-widget-card={widget.id} aria-labelledby={titleId} onDragOver={drag.onOver} onDrop={drag.onDrop}>
      <header className="widget-card__head">
        <div className="widget-card__titles">
          <h3 id={titleId} className="widget-card__title">
            {widget.title}
          </h3>
          <p className="widget-card__meta">{describeWidget(widget)}</p>
        </div>

        {canEdit && (
          <div className="widget-card__actions">
            <span
              className="widget-card__handle"
              data-widget-handle={widget.id}
              draggable={!saving}
              onDragStart={drag.onStart}
              onDragEnd={drag.onEnd}
              title="Drag to reorder"
              aria-hidden="true"
            >
              <Grip />
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Move ${widget.title} up`}
              title="Move up"
              disabled={index === 0 || saving}
              onClick={() => onMoveBy(-1)}
            >
              <ChevronUp />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Move ${widget.title} down`}
              title="Move down"
              disabled={index === total - 1 || saving}
              onClick={() => onMoveBy(1)}
            >
              <ChevronDown />
            </button>
            <Link
              to={`/workspaces/${workspaceId}/dashboards/${dashboardId}/widgets/${widget.id}/edit`}
              className="btn btn--secondary btn--sm btn--inline"
              aria-label={`Edit ${widget.title}`}
            >
              Edit
            </Link>
            <button
              type="button"
              className="btn btn--outline-danger btn--sm btn--inline"
              aria-label={`Delete ${widget.title}`}
              onClick={() => onDelete(widget)}
            >
              Delete
            </button>
          </div>
        )}
      </header>

      <div className="widget-card__body">
        <WidgetData
          widget={widget}
          workspaceId={workspaceId}
          dashboardId={dashboardId}
          importLink={canEdit ? `/workspaces/${workspaceId}/import` : undefined}
        />
      </div>
    </article>
  );
}