import { useCallback, useEffect, useState } from 'react';
import useAsync from './useAsync';
import { listWidgets, reorderWidgets } from '../api/dashboardApi';
import { parseApiError } from '../api/apiError';

/**
 * The widgets of a dashboard, in order. Reordering shows the new order at once, saves it in one request,
 * and puts the old order back (with `reorderError` set) if the server refuses.
 * While a save is in flight `saving` is true, which callers use to disable the controls (so saves cannot overlap).
 */
export default function useWidgetList(workspaceId, dashboardId) {
  const fetched = useAsync(() => listWidgets(workspaceId, dashboardId), [workspaceId, dashboardId]);
  const [widgets, setWidgets] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reorderError, setReorderError] = useState('');

  useEffect(() => {
    if (fetched.data) setWidgets(fetched.data);
  }, [fetched.data]);

  /** Resolves to true if the new order was saved. */
  const reorder = useCallback(
    async (next) => {
      const previous = widgets;
      setWidgets(next);
      setReorderError('');
      setSaving(true);
      try {
        await reorderWidgets(workspaceId, dashboardId, next.map((widget) => widget.id));
        return true;
      } catch (error) {
        setWidgets(previous);
        setReorderError(parseApiError(error).message);
        return false;
      } finally {
        setSaving(false);
      }
    },
    [widgets, workspaceId, dashboardId],
  );

  const remove = useCallback((widgetId) => {
    setWidgets((current) => current.filter((widget) => widget.id !== widgetId));
  }, []);

  return { widgets, error: fetched.error, reload: fetched.reload, saving, reorderError, reorder, remove };
}