import { api } from './client.js';

export async function previewExcel(file, { useAi = false } = {}) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post('/admin/upload-excel', fd, {
    params: useAi ? { ai: 'true' } : {},
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: useAi ? 300_000 : 90_000,
  });
  return data;
}

export async function confirmExcel(token) {
  const { data } = await api.post('/admin/upload-excel/confirm', { token });
  return data;
}

/**
 * Streamed upload + extraction.
 *
 * 1) POST the file → backend returns jobId, runs extraction async.
 * 2) Open SSE on /stream/:jobId, forward each event to onEvent.
 *
 * Returns a `cancel()` function that closes the EventSource.
 */
export async function streamingExtract(file, { useAi = true, onEvent }) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post('/admin/upload-excel/start', fd, {
    params: useAi ? { ai: 'true' } : {},
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const jobId = data.jobId;
  if (!jobId) throw new Error('No jobId returned from server.');

  const es = new EventSource(`/api/admin/upload-excel/stream/${jobId}`, { withCredentials: true });

  es.onmessage = (msg) => {
    try {
      const evt = JSON.parse(msg.data);
      onEvent?.(evt);
    } catch {}
  };
  es.addEventListener('end', () => es.close());
  es.onerror = () => {
    // EventSource errors are noisy; just propagate as a synthetic event when the stream closes
    if (es.readyState === EventSource.CLOSED) onEvent?.({ type: '__closed__' });
  };

  return { jobId, cancel: () => es.close() };
}
