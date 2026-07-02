import api from './api';
import type { BudgetCreate } from '../types';

export const budgetService = {
  async getAll(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', String(month));
    if (year) params.append('year', String(year));
    const { data } = await api.get(`/budgets?${params.toString()}`);
    return data;
  },

  async create(budget: BudgetCreate) {
    const { data } = await api.post('/budgets', budget);
    return data;
  },

  async update(id: string, updates: Partial<BudgetCreate>) {
    const { data } = await api.put(`/budgets/${id}`, updates);
    return data;
  },

  async delete(id: string) {
    const { data } = await api.delete(`/budgets/${id}`);
    return data;
  },
};
