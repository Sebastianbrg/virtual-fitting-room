import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_data');
      // Could redirect to login here
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; firstName?: string; lastName?: string }) =>
    apiClient.post('/users/register', data),
  
  login: (data: { email: string; password: string }) =>
    apiClient.post('/users/login', data),
  
  refresh: () =>
    apiClient.post('/users/refresh'),
};

// Avatar API
export const avatarAPI = {
  getActive: () =>
    apiClient.get('/avatars/active'),
  
  getAll: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/avatars', { params }),
  
  create: (data: any) =>
    apiClient.post('/avatars', data),
  
  update: (id: string, data: any) =>
    apiClient.put(`/avatars/${id}`, data),
  
  delete: (id: string) =>
    apiClient.delete(`/avatars/${id}`),
  
  getMesh: (id: string) =>
    apiClient.get(`/avatars/${id}/mesh`, { responseType: 'blob' }),
};

// Measurements API
export const measurementsAPI = {
  get: () =>
    apiClient.get('/measurements'),
  
  update: (data: any) =>
    apiClient.put('/measurements', data),
  
  getHistory: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/measurements/history', { params }),
};

// Clothing API
export const clothingAPI = {
  getAll: (params?: { category?: string; brand?: string; page?: number; limit?: number }) =>
    apiClient.get('/clothing', { params }),
  
  getById: (id: string) =>
    apiClient.get(`/clothing/${id}`),
  
  getByCategory: (category: string) =>
    apiClient.get(`/clothing/category/${category}`),
};

// Fitting API
export const fittingAPI = {
  analyze: (data: { clothingItemId: string; avatarId?: string; preferredSize?: string }) =>
    apiClient.post('/fitting/analyze', data),
  
  getHistory: (params?: { page?: number; limit?: number }) =>
    apiClient.get('/fitting/history', { params }),
};

export default apiClient;