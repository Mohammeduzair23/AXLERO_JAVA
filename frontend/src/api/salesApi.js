import client from './client';

const importsUrl = (workspaceId) => `/api/workspaces/${workspaceId}/sales/imports`;

/**
 * Starts an import, or resumes a half-finished one with the same content.
 * Resolves to { id, status, receivedBatches, receivedRecords, ... }; rejects with 409 if this exact data was already imported.
 */
export const startImport = (workspaceId, details) =>
  client.post(importsUrl(workspaceId), details).then((res) => res.data);

/** Sends one numbered batch (up to 1000 records). Sending the same batch again stores nothing new. */
export const sendBatch = (workspaceId, importId, batchNumber, records) =>
  client.put(`${importsUrl(workspaceId)}/${importId}/batches/${batchNumber}`, { records }).then((res) => res.data);