import client from './client';
import { unwrapBlobError } from './apiError';

const base = (workspaceId) => `/api/workspaces/${workspaceId}/dashboards`;

export const listDashboards = (workspaceId) => client.get(base(workspaceId)).then((res) => res.data);
export const createDashboard = (workspaceId, values) =>
  client.post(base(workspaceId), values).then((res) => res.data);
export const getDashboard = (workspaceId, id) => client.get(`${base(workspaceId)}/${id}`).then((res) => res.data);
export const updateDashboard = (workspaceId, id, values) =>
  client.put(`${base(workspaceId)}/${id}`, values).then((res) => res.data);
export const deleteDashboard = (workspaceId, id) => client.delete(`${base(workspaceId)}/${id}`);

const widgetsUrl = (workspaceId, dashboardId) => `${base(workspaceId)}/${dashboardId}/widgets`;

export const listWidgets = (workspaceId, dashboardId) =>
  client.get(widgetsUrl(workspaceId, dashboardId)).then((res) => res.data);
export const getWidgetData = (workspaceId, dashboardId, widgetId) =>
  client.get(`${widgetsUrl(workspaceId, dashboardId)}/${widgetId}/data`).then((res) => res.data);
export const deleteWidget = (workspaceId, dashboardId, widgetId) =>
  client.delete(`${widgetsUrl(workspaceId, dashboardId)}/${widgetId}`);
/** Saves the whole order at once: `widgetIds` must list every widget of the dashboard, in the new order. */
export const reorderWidgets = (workspaceId, dashboardId, widgetIds) =>
  client.put(`${widgetsUrl(workspaceId, dashboardId)}/order`, { widgetIds });
export const createWidget = (workspaceId, dashboardId, widget) =>
  client.post(widgetsUrl(workspaceId, dashboardId), widget).then((res) => res.data);
export const updateWidget = (workspaceId, dashboardId, widgetId, widget) =>
  client.put(`${widgetsUrl(workspaceId, dashboardId)}/${widgetId}`, widget).then((res) => res.data);

/** Downloads the dashboard as an Excel file. Both dates are optional (yyyy-mm-dd); empty means "all dates". */
export const exportDashboard = (workspaceId, dashboardId, dateFrom, dateTo) =>
  client
    .get(`${base(workspaceId)}/${dashboardId}/export`, {
      params: { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined },
      responseType: 'blob',
    })
    .then((res) => res.data)
    .catch(async (error) => {
      throw await unwrapBlobError(error);
    });