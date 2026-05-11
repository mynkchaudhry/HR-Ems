import { api } from './client.js';

export async function listPublicFields() {
  const { data } = await api.get('/form-fields');
  return data.fields;
}

export async function listAdminFields() {
  const { data } = await api.get('/admin/form-fields');
  return data.fields;
}

export async function createField(payload) {
  const { data } = await api.post('/admin/form-fields', payload);
  return data;
}

export async function updateField(id, payload) {
  const { data } = await api.put(`/admin/form-fields/${id}`, payload);
  return data;
}

export async function deleteField(id) {
  const { data } = await api.delete(`/admin/form-fields/${id}`);
  return data;
}
