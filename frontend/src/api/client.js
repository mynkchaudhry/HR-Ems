import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

export function extractError(err, fallback = 'Something went wrong') {
  const data = err?.response?.data;
  if (typeof data?.error === 'string') return data.error;
  if (Array.isArray(data?.issues) && data.issues.length) {
    return data.issues.map((i) => `${i.path || 'field'}: ${i.message}`).join(' · ');
  }
  return err?.message || fallback;
}
