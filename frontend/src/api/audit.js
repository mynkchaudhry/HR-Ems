import { api } from './client.js';

export async function listAudit({ limit = 100, offset = 0 } = {}) {
  const { data } = await api.get('/admin/audit-log', { params: { limit, offset } });
  return data.entries;
}
