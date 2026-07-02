import api from './api';
import type { AuthResponse } from '../types';

export const authService = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/register', { name, email, password });
    return data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },

  async getProfile() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async updateProfile(updates: Record<string, unknown>) {
    const { data } = await api.put('/auth/me', updates);
    return data;
  },
};
