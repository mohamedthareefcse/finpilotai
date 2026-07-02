import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { budgetService } from '../services/budgetService';
import { transactionService } from '../services/transactionService';
import type { Budget } from '../types';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, PieChart, Info, AlertTriangle } from 'lucide-react';

export const Budgets: React.FC = () => {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Form state
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [monthlyLimit, setMonthlyLimit] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currencySymbol = user?.currency === 'USD' ? '$' : '₹';

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      const data = await budgetService.getAll();
      setBudgets(data);

      const cats = await transactionService.getCategories();
      // Only expense categories should have budgets
      const expenseCats = cats.filter(
        (cat: string) => !['Salary', 'Freelance', 'Investment', 'Gift', 'Other Income'].includes(cat)
      );
      setCategories(expenseCats);
      if (expenseCats.length > 0) setSelectedCategory(expenseCats[0]);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  const openAddModal = () => {
    setEditingBudget(null);
    if (categories.length > 0) setSelectedCategory(categories[0]);
    setMonthlyLimit('');
    setShowModal(true);
  };

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setSelectedCategory(budget.category);
    setMonthlyLimit(budget.monthlyLimit.toString());
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this budget?')) return;
    try {
      await budgetService.delete(id);
      toast.success('Budget limits deleted');
      fetchBudgets();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete budget');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthlyLimit || parseFloat(monthlyLimit) <= 0) {
      toast.error('Please enter a valid limit');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      const budgetData = {
        category: selectedCategory,
        monthlyLimit: parseFloat(monthlyLimit),
        month: now.getMonth() + 1,
        year: now.getFullYear(),
      };

      if (editingBudget) {
        await budgetService.update(editingBudget.id, { monthlyLimit: budgetData.monthlyLimit });
        toast.success('Budget limit updated!');
      } else {
        await budgetService.create(budgetData);
        toast.success('Budget created successfully!');
      }
      setShowModal(false);
      fetchBudgets();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.detail || 'Category budget already defined for this month');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Category Budgets</h2>
          <p className="text-text-secondary text-sm">Limit monthly spending by category and avoid overdrawing.</p>
        </div>
        <button onClick={openAddModal} className="glass-btn glass-btn-primary shadow-lg shadow-accent-violet/20">
          <Plus className="w-5 h-5" /> Set Budget
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-t-accent-cyan border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
      ) : budgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.map((b) => {
            const isWarning = b.status === 'warning';
            const isExceeded = b.status === 'exceeded';
            return (
              <div key={b.id} className="glass p-6 flex flex-col relative overflow-hidden group">
                {/* Visual state accents */}
                {isExceeded && <div className="absolute top-0 inset-x-0 h-1.5 bg-accent-rose"></div>}
                {isWarning && <div className="absolute top-0 inset-x-0 h-1.5 bg-accent-amber"></div>}

                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-bold text-white text-lg">{b.category}</h3>
                    <p className="text-xs text-text-muted mt-0.5">Monthly Cycle</p>
                  </div>
                  <span
                    className={`status-pill ${
                      isExceeded
                        ? 'status-exceeded'
                        : isWarning
                        ? 'status-warning'
                        : 'status-on-track'
                    }`}
                  >
                    {isExceeded ? 'Exceeded' : isWarning ? 'Warning' : 'On Track'}
                  </span>
                </div>

                <div className="space-y-2 flex-grow">
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Spent</span>
                    <span className="font-bold text-white">
                      {currencySymbol}{b.currentSpent.toLocaleString()} of {currencySymbol}{b.monthlyLimit.toLocaleString()}
                    </span>
                  </div>

                  <div className="progress-bar-bg">
                    <div
                      className={`progress-bar-fill ${
                        isExceeded ? 'bg-accent-rose' : isWarning ? 'bg-accent-amber' : 'bg-accent-cyan'
                      }`}
                      style={{ width: `${Math.min(b.percentUsed, 100)}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-text-muted">
                      {b.percentUsed.toFixed(0)}% used
                    </span>
                    <span className={`text-xs font-semibold ${isExceeded ? 'text-accent-rose' : 'text-text-secondary'}`}>
                      {isExceeded
                        ? `Over by ${currencySymbol}${Math.abs(b.remaining).toLocaleString()}`
                        : `${currencySymbol}${b.remaining.toLocaleString()} left`}
                    </span>
                  </div>
                </div>

                {/* Warnings / Suggestion Alerts */}
                {(isWarning || isExceeded) && (
                  <div className={`mt-4 p-3 rounded-xl flex gap-2 items-start text-xs ${
                    isExceeded ? 'bg-accent-rose/10 text-accent-rose' : 'bg-accent-amber/10 text-accent-amber'
                  }`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {isExceeded
                        ? `Caution: You've exceeded the allocated budget for ${b.category}!`
                        : `Attention: You've utilized more than 80% of ${b.category} budget limit.`}
                    </span>
                  </div>
                )}

                {/* Action panel */}
                <div className="mt-6 pt-4 border-t border-glass-border flex gap-2 justify-end">
                  <button
                    onClick={() => openEditModal(b)}
                    className="p-2 rounded-xl text-text-muted hover:text-accent-cyan hover:bg-white/5 transition-all text-xs flex items-center gap-1 font-semibold"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(b.id)}
                    className="p-2 rounded-xl text-text-muted hover:text-accent-rose hover:bg-white/5 transition-all text-xs flex items-center gap-1 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass p-16 text-center">
          <PieChart className="w-16 h-16 text-text-muted mx-auto mb-4" />
          <h3 className="font-extrabold text-white text-lg">Set Your Budgets</h3>
          <p className="text-text-secondary text-sm max-w-md mx-auto mt-1 leading-relaxed">
            Budget thresholds help keep expenditures in check. Create a budget to monitor allocations.
          </p>
          <button
            onClick={openAddModal}
            className="glass-btn glass-btn-primary mt-6 py-3 px-6 shadow-lg shadow-accent-violet/25"
          >
            + Set Monthly Budget
          </button>
        </div>
      )}

      {/* Budget Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-lg font-bold text-white mb-5">
              {editingBudget ? 'Edit Budget limit' : 'Set Category Budget'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              {/* Category */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Expense Category</label>
                <select
                  className="glass-input"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  disabled={submitting || !!editingBudget}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0f0f2e] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Monthly Limit */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Monthly Limit ({currencySymbol})</label>
                <input
                  type="number"
                  required
                  step="1"
                  min="1"
                  className="glass-input"
                  placeholder="e.g. 5000"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="glass-btn glass-btn-secondary py-2.5"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-btn glass-btn-primary py-2.5"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingBudget ? 'Update Limit' : 'Create Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default Budgets;
