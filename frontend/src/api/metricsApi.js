import client from './client';

/** Runs a metric query. `query` is { metricField, aggregationType, groupBy }. Resolves to { ..., data: [{ label, value }] }. */
export const runMetricQuery = (workspaceId, query) =>
  client.post(`/api/workspaces/${workspaceId}/metrics/query`, query).then((res) => res.data);