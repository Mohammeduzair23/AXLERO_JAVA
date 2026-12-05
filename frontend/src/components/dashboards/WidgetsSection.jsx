import { useState } from 'react';
import { Link } from 'react-router-dom';
import StateMessage from '../ui/StateMessage';
import ConfirmDeleteModal from '../ui/ConfirmDeleteModal';
import WidgetCard from './WidgetCard';
import useWidgetList from '../../hooks/useWidgetList';
import { useToast } from '../../context/ToastContext';
import { deleteWidget } from '../../api/dashboardApi';
import { moveBy, moveWidget } from '../../utils/widgetsOrder';

/** The dashboard's widgets, drawn from live data. Editors and owners can reorder, edit and delete them. */
export default function WidgetsSection({ workspaceId, dashboardId, canEdit }) {
  const { widgets, error, reload, saving, reorderError, reorder, remove } = useWidgetList(workspaceId, dashboardId);
  const { notify } = useToast();
  const [toDelete, setToDelete] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const newWidgetPath = `/workspaces/${workspaceId}/dashboards/${dashboardId}/widgets/new`;

  async function moveTo(widget, targetIndex) {
    const next = moveWidget(widgets, widget.id, targetIndex);
    if (next === widgets) return; // nothing would change: no request
    if (await reorder(next)) {
      setAnnouncement(`${widget.title} moved to position ${targetIndex + 1} of ${widgets.length}.`);
    }
  }

  async function moveByOne(widget, delta) {
    const next = moveBy(widgets, widget.id, delta);
    if (next === widgets) return;
    await moveTo(widget, widgets.findIndex((candidate) => candidate.id === widget.id) + delta);
  }

  const dragFor = (widget, index) => ({
    dragging: dragId === widget.id,
    target: overId === widget.id && dragId !== widget.id,
    onStart: (event) => {
      event.dataTransfer.setData('text/plain', widget.id); // Firefox needs data to start a drag
      event.dataTransfer.effectAllowed = 'move';
      setDragId(widget.id);
    },
    onEnd: () => {
      setDragId(null);
      setOverId(null);
    },
    onOver: (event) => {
      if (!dragId || dragId === widget.id) return;
      event.preventDefault(); // without this the browser refuses the drop
      event.dataTransfer.dropEffect = 'move';
      setOverId(widget.id);
    },
    onDrop: (event) => {
      if (!dragId) return;
      event.preventDefault();
      const dragged = widgets.find((candidate) => candidate.id === dragId);
      setDragId(null);
      setOverId(null);
      if (dragged) moveTo(dragged, index);
    },
  });

  async function handleDelete() {
    await deleteWidget(workspaceId, dashboardId, toDelete.id);
    remove(toDelete.id);
    setAnnouncement(`${toDelete.title} was deleted.`);
    notify('Widget deleted.');
    setToDelete(null);
  }

  return (
    <section aria-labelledby="widgets-title">
      <div className="section-head">
        <h2 id="widgets-title" className="section-title">
          Widgets
          {widgets && <span className="panel__count">{widgets.length}</span>}
        </h2>
        {canEdit && widgets?.length > 0 && (
          <Link to={newWidgetPath} className="btn btn--primary btn--sm btn--inline">
            Add widget
          </Link>
        )}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {reorderError && (
        <div className="form-alert section-alert" role="alert">
          Couldn’t save the new order, so it was put back. {reorderError}
        </div>
      )}

      {error && (
        <StateMessage
          tone="error"
          title="Couldn’t load the widgets"
          text={error.message}
          actionLabel="Try again"
          onAction={reload}
        />
      )}

      {!widgets && !error && (
        <ul className="widget-grid" aria-label="Loading widgets" role="status">
          {[0, 1].map((index) => (
            <li key={index} className="widget-card widget-card--skeleton" aria-hidden="true" />
          ))}
        </ul>
      )}

      {widgets?.length === 0 && (
        <StateMessage
          title="No widgets yet"
          text={
            canEdit
              ? 'Widgets show a chart or a number from your sales data.'
              : 'An editor or the owner of this workspace can add some.'
          }
        >
          {canEdit && (
            <Link to={newWidgetPath} className="btn btn--primary btn--inline">
              Add widget
            </Link>
          )}
        </StateMessage>
      )}

      {widgets?.length > 0 && (
        <ul className="widget-grid">
          {widgets.map((widget, index) => (
            <li key={widget.id}>
              <WidgetCard
                widget={widget}
                index={index}
                total={widgets.length}
                workspaceId={workspaceId}
                dashboardId={dashboardId}
                canEdit={canEdit}
                saving={saving}
                drag={dragFor(widget, index)}
                onMoveBy={(delta) => moveByOne(widget, delta)}
                onDelete={setToDelete}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDeleteModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Delete this widget?"
        text={`“${toDelete?.title}” will be removed from this dashboard. This can’t be undone.`}
        confirmLabel="Delete widget"
        onConfirm={handleDelete}
      />
    </section>
  );
}