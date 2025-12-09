
import axios from 'axios';

// Create a central API client
const api = axios.create({
  baseURL: '/api', // Proxied by Vite to our backend
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * This interceptor adds the JWT token (if it exists)
 * to the Authorization header of every single request.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;