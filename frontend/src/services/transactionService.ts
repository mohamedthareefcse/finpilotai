import api from './api';
import type { TransactionCreate, TransactionFilter } from '../types';

export const transactionService = {
  async getAll(filters?: TransactionFilter) {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, String(value));
        }
      });
    }
    const { data } = await api.get(`/transactions?${params.toString()}`);
    return data;
  },

  async getById(id: string) {
    const { data } = await api.get(`/transactions/${id}`);
    return data;
  },

  async create(transaction: TransactionCreate) {
    const { data } = await api.post('/transactions', transaction);
    return data;
  },

  async update(id: string, updates: Partial<TransactionCreate>) {
    const { data } = await api.put(`/transactions/${id}`, updates);
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/transactions/${id}`);
    return data;
  },

  async getSummary(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', String(month));
    if (year) params.append('year', String(year));
    const { data } = await api.get(`/transactions/summary?${params.toString()}`);
    return data;
  },

  async getRecent(limit = 5) {
    const { data } = await api.get(`/transactions/recent?limit=${limit}`);
    return data;
  },

  async getCategories() {
    const { data } = await api.get('/transactions/categories');
    return data.categories;
  },
};
