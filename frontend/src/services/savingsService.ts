import api from './api';
import type { SavingsGoalCreate } from '../types';

export const savingsService = {
  async getAll() {
    const { data } = await api.get('/savings-goals');
    return data;
  },

  async create(goal: SavingsGoalCreate) {
    const { data } = await api.post('/savings-goals', goal);
    return data;
  },

  async update(id: string, updates: Partial<SavingsGoalCreate>) {
    const { data } = await api.put(`/savings-goals/${id}`, updates);
    return data;
  },

  async contribute(id: string, amount: number) {
    const { data } = await api.post(`/savings-goals/${id}/contribute`, { amount });
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/savings-goals/${id}`);
    return data;
  },
};

export const analyticsService = {
  async getFinancialScore() {
    const { data } = await api.get('/analytics/score');
    return data;
  },

  async getMonthlyReport(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', String(month));
    if (year) params.append('year', String(year));
    const { data } = await api.get(`/analytics/monthly-report?${params.toString()}`);
    return data;
  },

  async getCategorySpending(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', String(month));
    if (year) params.append('year', String(year));
    const { data } = await api.get(`/analytics/category-spending?${params.toString()}`);
    return data;
  },

  async getTrends(months = 6) {
    const { data } = await api.get(`/analytics/trends?months=${months}`);
    return data;
  },
};

export const notificationService = {
  async getAll() {
    const { data } = await api.get('/notifications');
    return data;
  },

  async getUnreadCount() {
    const { data } = await api.get('/notifications/unread-count');
    return data.count;
  },

  async markAsRead(id: string) {
    const { data } = await api.put(`/notifications/${id}/read`);
    return data;
  },

  async markAllRead() {
    const { data } = await api.put('/notifications/read-all');
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/notifications/${id}`);
    return data;
  },
};

export const aiService = {
  async chat(prompt: string) {
    const { data } = await api.post('/ai/chat', { prompt });
    return data;
  },

  async getInsights() {
    const { data } = await api.get('/ai/insights');
    return data;
  },
};
