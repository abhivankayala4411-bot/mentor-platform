import { api } from './api';

export const authService = {
  getMe: () => api.get('/auth/me'),
};
