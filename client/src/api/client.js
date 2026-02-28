import axios from 'axios';

// In production, use relative URL (same origin). In dev, use localhost:5000
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getServerOrigin = () => {
  // In production with relative URLs, use current origin
  if (API_BASE_URL.startsWith('/')) {
    return window.location.origin;
  }
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return 'http://localhost:5000';
  }
};

export const withAuthToken = (path) => {
  const origin = getServerOrigin();
  if (!path) return '';
  const normalized = path.startsWith('http') ? path : `${origin}${path}`;
  return normalized;
};

// Inventory APIs
export const inventoryAPI = {
  getAll: (filters) => apiClient.get('/inventory', { params: filters }),
  getById: (id) => apiClient.get(`/inventory/${id}`),
  create: (data) => apiClient.post('/inventory', data),
  update: (id, data) => apiClient.put(`/inventory/${id}`, data),
  delete: (id) => apiClient.delete(`/inventory/${id}`),
  getLowStock: () => apiClient.get('/inventory/low-stock/list'),
};

// Multipart helpers for inventory (file upload)
inventoryAPI.createWithPhoto = (formData) =>
  apiClient.post('/inventory', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

inventoryAPI.updateWithPhoto = (id, formData) =>
  apiClient.put(`/inventory/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Transaction APIs
export const transactionAPI = {
  getAll: (filters) => apiClient.get('/transactions', { params: filters }),
  getById: (id) => apiClient.get(`/transactions/${id}`),
  create: (data) => apiClient.post('/transactions', data),
  update: (id, data) => apiClient.put(`/transactions/${id}`, data),
  delete: (id) => apiClient.delete(`/transactions/${id}`),
  getByDateRange: (startDate, endDate) =>
    apiClient.get('/transactions/range/date-range', { params: { startDate, endDate } }),
};

// Order Request APIs
export const orderRequestAPI = {
  getAll: (filters) => apiClient.get('/order-requests', { params: filters }),
  getById: (id) => apiClient.get(`/order-requests/${id}`),
  create: (data) => apiClient.post('/order-requests', data),
  update: (id, data) => apiClient.put(`/order-requests/${id}`, data),
  delete: (id) => apiClient.delete(`/order-requests/${id}`),
  deliver: (id, data) => apiClient.post(`/order-requests/${id}/deliver`, data),
  deliverWithDocument: (id, formData) =>
    apiClient.post(`/order-requests/${id}/deliver`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// Delivery APIs
export const deliveryAPI = {
  getAll: (filters) => apiClient.get('/deliveries', { params: filters }),
  getById: (id) => apiClient.get(`/deliveries/${id}`),
  update: (id, data) => apiClient.put(`/deliveries/${id}`, data),
  delete: (id) => apiClient.delete(`/deliveries/${id}`),
  getByDateRange: (startDate, endDate) =>
    apiClient.get('/deliveries/range/date-range', { params: { startDate, endDate } }),
  getRecent: (days) => apiClient.get('/deliveries/recent/list', { params: { days } }),
};

// Asset Borrowed APIs
export const assetBorrowedAPI = {
  getAll: (filters) => apiClient.get('/assets-borrowed', { params: filters }),
  getById: (id) => apiClient.get(`/assets-borrowed/${id}`),
  create: (data) => apiClient.post('/assets-borrowed', data),
  update: (id, data) => apiClient.put(`/assets-borrowed/${id}`, data),
  delete: (id) => apiClient.delete(`/assets-borrowed/${id}`),
  return: (id, data) => apiClient.post(`/assets-borrowed/${id}/return`, data),
  getPending: () => apiClient.get('/assets-borrowed/pending/list'),
};

// Asset master APIs
export const assetsAPI = {
  getAll: (filters) => apiClient.get('/assets', { params: filters }),
  getById: (id) => apiClient.get(`/assets/${id}`),
  create: (data) => apiClient.post('/assets', data),
  update: (id, data) => apiClient.put(`/assets/${id}`, data),
  delete: (id) => apiClient.delete(`/assets/${id}`),
};

// Dashboard APIs
export const dashboardAPI = {
  getDashboardData: () => apiClient.get('/dashboard'),
  getStockTrend: (days) => apiClient.get('/dashboard/stock-trend', { params: { days } }),
};

export default apiClient;
