const API_BASE = 'http://localhost:5000';

const TOKEN_KEY = 'expense-splitter-token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data?.details);
  }

  return data;
}

export const api = {
  register: (name, email, password) =>
    request('/api/auth/register', { method: 'POST', body: { name, email, password }, auth: false }),
  login: (email, password) =>
    request('/api/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  me: () => request('/api/auth/me'),

  listGroups: () => request('/api/groups'),
  createGroup: (name, memberIds = [], memberEmails = []) =>
    request('/api/groups', { method: 'POST', body: { name, memberIds, memberEmails } }),
  getGroup: (groupId) => request(`/api/groups/${groupId}`),

  listExpenses: (groupId) => request(`/api/expenses/group/${groupId}`),
  createExpense: (payload) =>
    request('/api/expenses', { method: 'POST', body: payload }),
  getBalances: (groupId) => request(`/api/expenses/group/${groupId}/balances`),
};
