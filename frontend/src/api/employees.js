import { api } from './client.js';

export async function listEmployees(filters = {}) {
  const params = {};
  if (filters.q)         params.q = filters.q;
  if (filters.dept?.length)     params.dept = filters.dept.join(',');
  if (filters.tier?.length)     params.tier = filters.tier.join(',');
  if (filters.comm?.length)     params.comm = filters.comm.join(',');
  if (filters.manager)   params.manager = filters.manager;
  if (filters.skill)     params.skill = filters.skill;
  const { data } = await api.get('/employees', { params });
  return data;
}

export async function fetchStats() {
  const { data } = await api.get('/employees/stats');
  return data;
}

export async function fetchManagers() {
  const { data } = await api.get('/employees/managers');
  return data.managers;
}

export async function fetchEmployee(id) {
  const { data } = await api.get(`/employees/${id}`);
  return data;
}

export async function updateEmployee(id, patch) {
  const { data } = await api.put(`/employees/${id}`, patch);
  return data;
}

export async function deleteEmployee(id) {
  const { data } = await api.delete(`/employees/${id}`);
  return data;
}
