import axios from 'axios';
import { useAuthStore } from '@/src/store/authStore';

const baseURL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.8:8000/api';

export const api = axios.create({
  baseURL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers = config.headers ?? {};
  config.headers.Accept = 'application/json';
  return config;
});

