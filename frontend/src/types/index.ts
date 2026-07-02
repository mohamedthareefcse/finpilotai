// TypeScript types for the application

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  currency: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description: string;
  paymentMethod: string;
  tags: string[];
  date: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionCreate {
  type: 'income' | 'expense';
  amount: number;
  category: string;
  description?: string;
  paymentMethod?: string;
  tags?: string[];
  date?: string;
  notes?: string;
}

export interface TransactionFilter {
  type?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpenses: number;
  savings: number;
  transactionCount: number;
  categoryBreakdown: CategoryBreakdown[];
  monthlyTrend: MonthlyTrend[];
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  count: number;
}

export interface MonthlyTrend {
  month: string;
  income: number;
  expense: number;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  currentSpent: number;
  month: number;
  year: number;
  createdAt: string;
  percentUsed: number;
  remaining: number;
  status: 'on_track' | 'warning' | 'exceeded';
}

export interface BudgetCreate {
  category: string;
  monthlyLimit: number;
  month: number;
  year: number;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  goalName: string;
  targetAmount: number;
  savedAmount: number;
  deadline?: string;
  status: 'active' | 'completed' | 'paused' | 'cancelled';
  createdAt: string;
  progress: number;
  predictedCompletionDate?: string;
}

export interface SavingsGoalCreate {
  goalName: string;
  targetAmount: number;
  deadline?: string;
}

export interface FinancialScore {
  score: number;
  rating: string;
  savingsRatio: number;
  budgetAdherence: number;
  spendingConsistency: number;
  recommendations: string[];
  createdAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  type: 'info' | 'warning' | 'success' | 'error';
  createdAt: string;
}

export interface AIInsight {
  id: string;
  prompt: string;
  response: string;
  createdAt: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface PaginatedResponse<T> {
  transactions: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
