/**
 * Moves one widget to `targetIndex` and returns the new list.
 * Returns the SAME array when nothing would change, so callers can skip the save with a simple `===` check.
 */
export function moveWidget(widgets, widgetId, targetIndex) {
  const from = widgets.findIndex((widget) => widget.id === widgetId);
  if (from < 0 || targetIndex < 0 || targetIndex >= widgets.length || from === targetIndex) return widgets;
  const next = widgets.slice();
  const [moved] = next.splice(from, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

/** Moves a widget up (-1) or down (+1) by one place. */
export const moveBy = (widgets, widgetId, delta) =>
  moveWidget(widgets, widgetId, widgets.findIndex((widget) => widget.id === widgetId) + delta);

/** Position for a new widget: after the last one. (The list length is wrong once a widget has been deleted.) */
export const nextDisplayOrder = (widgets) =>
  widgets.length === 0 ? 0 : Math.max(...widgets.map((widget) => widget.displayOrder ?? 0)) + 1;