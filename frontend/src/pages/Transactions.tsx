import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService } from '../services/transactionService';
import type { Transaction } from '../types';
import toast from 'react-hot-toast';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  Layers
} from 'lucide-react';

export const Transactions: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pages, setPages] = useState(0);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal / Editing state
  const [showModal, setShowModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txDescription, setTxDescription] = useState('');
  const [txPaymentMethod, setTxPaymentMethod] = useState('Cash');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txNotes, setTxNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currencySymbol = user?.currency === 'USD' ? '$' : '₹';

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await transactionService.getAll({
        page,
        limit,
        search: searchTerm || undefined,
        type: typeFilter || undefined,
        category: categoryFilter || undefined,
      });
      setTransactions(data.transactions);
      setTotal(data.total);
      setPages(data.pages);

      const cats = await transactionService.getCategories();
      setCategories(cats);
    } catch (error) {
      console.error('Failed to fetch transactions', error);
      toast.error('Could not load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [page, typeFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchTransactions();
  };

  const openAddModal = () => {
    setEditingTx(null);
    setTxType('expense');
    setTxAmount('');
    if (categories.length > 0) setTxCategory(categories[0]);
    setTxDescription('');
    setTxPaymentMethod('Cash');
    setTxDate(new Date().toISOString().split('T')[0]);
    setTxNotes('');
    setShowModal(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxAmount(tx.amount.toString());
    setTxCategory(tx.category);
    setTxDescription(tx.description);
    setTxPaymentMethod(tx.paymentMethod);
    setTxDate(new Date(tx.date).toISOString().split('T')[0]);
    setTxNotes(tx.notes || '');
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) return;
    try {
      await transactionService.delete(id);
      toast.success('Transaction deleted');
      fetchTransactions();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete transaction');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || parseFloat(txAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setSubmitting(true);
    try {
      const txData = {
        type: txType,
        amount: parseFloat(txAmount),
        category: txCategory,
        description: txDescription || (txType === 'income' ? 'Quick Income' : 'Quick Expense'),
        paymentMethod: txPaymentMethod,
        date: new Date(txDate).toISOString(),
        notes: txNotes,
      };

      if (editingTx) {
        await transactionService.update(editingTx.id, txData);
        toast.success('Transaction updated!');
      } else {
        await transactionService.create(txData);
        toast.success('Transaction created!');
      }

      setShowModal(false);
      fetchTransactions();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.detail || 'Failed to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Transactions Log</h2>
          <p className="text-text-secondary text-sm">Add, update, filter and search all your cash records.</p>
        </div>
        <button onClick={openAddModal} className="glass-btn glass-btn-primary shadow-lg shadow-accent-violet/20">
          <Plus className="w-5 h-5" /> Add Transaction
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass p-4 flex flex-col md:flex-row gap-4 justify-between items-stretch">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-grow">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-text-muted">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search description, category..."
              className="glass-input pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button type="submit" className="glass-btn glass-btn-secondary px-5 py-2">
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2.5">
          {/* Type Filter */}
          <select
            className="glass-input !py-2 !px-4 max-w-[140px]"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="" className="bg-[#0f0f2e]">All Types</option>
            <option value="expense" className="bg-[#0f0f2e]">Expense</option>
            <option value="income" className="bg-[#0f0f2e]">Income</option>
          </select>

          {/* Category Filter */}
          <select
            className="glass-input !py-2 !px-4 max-w-[160px]"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="" className="bg-[#0f0f2e]">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c} className="bg-[#0f0f2e]">
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="glass overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-10 h-10 border-4 border-t-accent-cyan border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
          </div>
        ) : transactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-text-secondary">
                  <th className="px-6 py-4">Transaction</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Method</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-right">Amount</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border text-sm">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-white leading-snug">{tx.description}</p>
                        {tx.notes && <p className="text-xs text-text-muted mt-0.5 max-w-[200px] truncate">{tx.notes}</p>}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-text-secondary">{tx.category}</td>
                    <td className="px-6 py-4 text-text-secondary">{tx.paymentMethod}</td>
                    <td className="px-6 py-4 text-text-secondary">
                      {new Date(tx.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className={`px-6 py-4 text-right font-bold ${tx.type === 'income' ? 'text-accent-cyan' : 'text-text-primary'}`}>
                      {tx.type === 'income' ? '+' : '-'}{currencySymbol}{tx.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2 justify-center opacity-70 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(tx)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-accent-cyan hover:bg-white/5 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-accent-rose hover:bg-white/5 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center">
            <Layers className="w-12 h-12 text-text-muted mx-auto mb-3" />
            <p className="text-text-secondary font-medium">No transactions found</p>
            <p className="text-xs text-text-muted mt-1">Adjust filters or create a new entry</p>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {pages > 1 && (
        <div className="flex justify-between items-center pt-2">
          <span className="text-xs text-text-secondary">
            Showing page <strong>{page}</strong> of <strong>{pages}</strong> ({total} total entries)
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-glass-border text-text-secondary hover:text-white hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setPage(Math.min(pages, page + 1))}
              disabled={page === pages}
              className="p-2 rounded-lg border border-glass-border text-text-secondary hover:text-white hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-lg font-bold text-white mb-5">
              {editingTx ? 'Edit Transaction' : 'Add Transaction'}
            </h3>
            <form onSubmit={handleSave} className="space-y-4">
              {/* Type toggle */}
              <div className="grid grid-cols-2 gap-2.5 p-1 bg-white/5 rounded-xl border border-glass-border">
                <button
                  type="button"
                  onClick={() => setTxType('expense')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                    txType === 'expense'
                      ? 'bg-accent-rose text-white shadow-md shadow-accent-rose/25'
                      : 'text-text-secondary hover:text-white'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('income')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                    txType === 'income'
                      ? 'bg-accent-cyan text-white shadow-md shadow-accent-cyan/25'
                      : 'text-text-secondary hover:text-white'
                  }`}
                >
                  Income
                </button>
              </div>

              {/* Amount */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Amount ({currencySymbol})</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  className="glass-input"
                  placeholder="0.00"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Category</label>
                <select
                  className="glass-input"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  disabled={submitting}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0f0f2e] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Description</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="e.g. Electricity bill, Coffee, Freelance payout"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Payment Method</label>
                <select
                  className="glass-input"
                  value={txPaymentMethod}
                  onChange={(e) => setTxPaymentMethod(e.target.value)}
                  disabled={submitting}
                >
                  <option value="Cash" className="bg-[#0f0f2e]">Cash</option>
                  <option value="Credit Card" className="bg-[#0f0f2e]">Credit Card</option>
                  <option value="Debit Card" className="bg-[#0f0f2e]">Debit Card</option>
                  <option value="UPI" className="bg-[#0f0f2e]">UPI</option>
                  <option value="Net Banking" className="bg-[#0f0f2e]">Net Banking</option>
                  <option value="Wallet" className="bg-[#0f0f2e]">Wallet</option>
                  <option value="Other" className="bg-[#0f0f2e]">Other</option>
                </select>
              </div>

              {/* Date */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Date</label>
                <input
                  type="date"
                  required
                  className="glass-input"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Notes</label>
                <textarea
                  className="glass-input resize-none"
                  rows={2}
                  placeholder="Any additional remarks..."
                  value={txNotes}
                  onChange={(e) => setTxNotes(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {/* Actions */}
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
                  {submitting ? 'Saving...' : editingTx ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default Transactions;
