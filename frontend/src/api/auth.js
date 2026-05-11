import { api } from './client.js';

export async function login(username, password) {
  const { data } = await api.post('/auth/login', { username, password });
  return data.user;
}

export async function logout() {
  await api.post('/auth/logout');
}

export async function me() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

export async function changePassword(current_password, new_password) {
  const { data } = await api.post('/auth/change-password', { current_password, new_password });
  return data;
}
