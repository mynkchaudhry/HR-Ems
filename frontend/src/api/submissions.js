import { api } from './client.js';

export async function submitPublic(formData) {
  const { data } = await api.post('/submissions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function listSubmissions(status = 'pending') {
  const { data } = await api.get('/admin/submissions', { params: { status } });
  return data;
}

export async function getSubmission(id) {
  const { data } = await api.get(`/admin/submissions/${id}`);
  return data;
}

export async function approveSubmission(id) {
  const { data } = await api.post(`/admin/submissions/${id}/approve`);
  return data;
}

export async function rejectSubmission(id, reason) {
  const { data } = await api.post(`/admin/submissions/${id}/reject`, { reason });
  return data;
}
