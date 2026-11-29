import client from './client';

/** Sends up to 1000 records. Resolves to { created }. */
export const importSales = (workspaceId, records) =>
  client.post(`/api/workspaces/${workspaceId}/sales`, { records }).then((res) => res.data);