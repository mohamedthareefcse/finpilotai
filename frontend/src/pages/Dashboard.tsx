import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService } from '../services/transactionService';
import { budgetService } from '../services/budgetService';
import { analyticsService, aiService } from '../services/savingsService';
import type { Transaction, Budget, FinancialScore } from '../types';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Activity,
  Plus,
  ArrowRight,
  Bot,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';

/* ============================================================
   Mini Calendar helper
   ============================================================ */
const MiniCalendar: React.FC = () => {
  const now = new Date();
  const [viewDate, setViewDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const today = now.getDate();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthName = viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const dayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const prev = () => setViewDate(new Date(year, month - 1, 1));
  const next = () => setViewDate(new Date(year, month + 1, 1));

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      {/* Month Header */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={prev} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft className="w-4 h-4 text-gray-500" />
        </button>
        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{monthName}</span>
        <button onClick={next} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronRight className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Day Labels */}
      <div className="grid grid-cols-7 mb-1">
        {dayLabels.map((d) => (
          <div key={d} className="text-center text-[10px] font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
            {d}
          </div>
        ))}
      </div>

      {/* Date Grid */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-center h-8 w-8 mx-auto rounded-full text-xs transition-colors cursor-default
              ${day === null ? '' : 'hover:bg-gray-100'}
              ${day !== null && isCurrentMonth && day === today
                ? 'text-white font-bold'
                : 'font-medium'
              }`}
            style={day !== null && isCurrentMonth && day === today
              ? { background: 'var(--gradient-pink)', color: 'white' }
              : { color: day ? 'var(--text-primary)' : 'transparent' }
            }
          >
            {day ?? ''}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================
   Donut Stat Card
   ============================================================ */
interface DonutStatCardProps {
  label: string;
  value: string;
  percent: number;      // 0-100
  gradient: string[];   // [startColor, endColor]
  waveColor: string;
}

const DonutStatCard: React.FC<DonutStatCardProps> = ({ label, value, percent, gradient, waveColor }) => {
  const r = 38;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * Math.min(percent, 100)) / 100;
  const gradId = `donut-grad-${label.replace(/\s+/g, '')}`;

  return (
    <div className="card flex flex-col items-center gap-2 relative overflow-hidden" style={{ padding: '20px 16px 16px' }}>
      {/* Donut + centered label — all inside one SVG */}
      <div className="relative w-[96px] h-[96px]">
        <svg width="96" height="96" viewBox="0 0 96 96">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradient[0]} />
              <stop offset="100%" stopColor={gradient[1]} />
            </linearGradient>
          </defs>
          {/* Track — drawn at normal rotation */}
          <circle cx="48" cy="48" r={r} fill="none" stroke="#f0f1f6" strokeWidth="9" />
          {/* Progress arc — rotated -90deg via transform on just this element */}
          <circle
            cx="48" cy="48" r={r}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            transform="rotate(-90 48 48)"
            style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
          />
          {/* Centered text — in the SVG coordinate system */}
          <text
            x="48" y="44"
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="14"
            fontWeight="800"
            fontFamily="Inter, sans-serif"
            fill="#1e2a3a"
          >
            {Math.round(percent)}%
          </text>
        </svg>
      </div>

      {/* Label & Value */}
      <div className="text-center">
        <p className="text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>{value}</p>
        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      </div>

      {/* Gradient wave bottom bar */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[5px] rounded-b-[18px]"
        style={{ background: waveColor }}
      />
    </div>
  );
};

/* ============================================================
   Dashboard Page
   ============================================================ */
export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<any>({ totalIncome: 0, totalExpenses: 0, savings: 0, transactionCount: 0 });
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [score, setScore] = useState<FinancialScore | null>(null);
  const [aiInsight, setAiInsight] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Quick transaction modal
  const [showModal, setShowModal] = useState(false);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState('');
  const [txDescription, setTxDescription] = useState('');
  const [txPaymentMethod, setTxPaymentMethod] = useState('Cash');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [categories, setCategories] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const currencySymbol = user?.currency === 'USD' ? '$' : '₹';

  const fmt = (v: number) =>
    `${currencySymbol}${Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const fetchData = async () => {
    try {
      setLoading(true);
      const summaryData = await transactionService.getSummary();
      setSummary(summaryData);

      const recent = await transactionService.getRecent(5);
      setRecentTransactions(recent);

      const budgetList = await budgetService.getAll();
      setBudgets(budgetList.slice(0, 5));

      const scoreData = await analyticsService.getFinancialScore();
      setScore(scoreData);

      const cats = await transactionService.getCategories();
      setCategories(cats);
      if (cats.length > 0) setTxCategory(cats[0]);

      const insights = await aiService.getInsights();
      if (insights && insights.length > 0) {
        setAiInsight(insights[0].response);
      } else {
        setAiInsight('Log your transactions to get personalized AI tips!');
      }
    } catch (error) {
      console.error('Failed to load dashboard data', error);
      toast.error('Could not load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || parseFloat(txAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    setSubmitting(true);
    try {
      await transactionService.create({
        type: txType,
        amount: parseFloat(txAmount),
        category: txCategory,
        description: txDescription || (txType === 'income' ? 'Quick Income' : 'Quick Expense'),
        paymentMethod: txPaymentMethod,
        date: new Date(txDate).toISOString(),
      });
      toast.success('Transaction added!');
      setShowModal(false);
      setTxAmount('');
      setTxDescription('');
      setTxDate(new Date().toISOString().split('T')[0]);
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.detail || 'Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  // Chart data
  const PIE_COLORS = ['#ff5f7e', '#4f8ef7', '#06d6a0', '#ffb347', '#7c3aed', '#f43f5e', '#14b8a6'];
  const pieData = summary.categoryBreakdown?.map((item: any) => ({ name: item.category, value: item.total })) || [];
  const barData = summary.monthlyTrend?.map((item: any) => ({
    name: new Date(item.month + '-01').toLocaleDateString(undefined, { month: 'short' }),
    Income: item.income,
    Expense: item.expense,
  })) || [];

  // Compute donut percentages
  const totalFlow = summary.totalIncome + summary.totalExpenses || 1;
  const incomePercent = Math.round((summary.totalIncome / totalFlow) * 100);
  const expensePercent = Math.round((summary.totalExpenses / totalFlow) * 100);
  const savingsPercent = score?.score ?? 0;

  return (
    <div className="space-y-5 w-full">

      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Hi, {user?.name?.split(' ')[0] || 'Explorer'} 👋
          </h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Here is your financial overview for today.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="glass-btn glass-btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Transaction
        </button>
      </div>

      {loading ? (
        <div className="py-24 flex justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 rounded-full animate-spin"
              style={{ borderColor: '#f0f1f6', borderTopColor: '#ff5f7e' }} />
            <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Loading your finances…</p>
          </div>
        </div>
      ) : (
        <>
          {/* ── Main two-column layout ── */}
          <div className="flex gap-5 items-start">

            {/* LEFT COLUMN */}
            <div className="flex-1 min-w-0 space-y-6">

              {/* Donut Stat Cards Row */}
              <div className="grid grid-cols-3 gap-4">
                <DonutStatCard
                  label="Total Income"
                  value={fmt(summary.totalIncome)}
                  percent={incomePercent}
                  gradient={['#06d6a0', '#14b8a6']}
                  waveColor="linear-gradient(90deg, #06d6a0, #14b8a6)"
                />
                <DonutStatCard
                  label="Total Expenses"
                  value={fmt(summary.totalExpenses)}
                  percent={expensePercent}
                  gradient={['#4f8ef7', '#7c3aed']}
                  waveColor="linear-gradient(90deg, #4f8ef7, #7c3aed)"
                />
                <DonutStatCard
                  label="Financial Score"
                  value={score ? `${score.score}/100` : 'N/A'}
                  percent={savingsPercent}
                  gradient={['#ff5f7e', '#ffb347']}
                  waveColor="linear-gradient(90deg, #ff5f7e, #ffb347)"
                />
              </div>

              {/* Bar / Cash Flow Chart */}
              <div className="card p-6">
                <div className="flex justify-between items-center mb-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Cash Flow Overview
                  </h3>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                      <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#4f8ef7' }} /> Income
                    </span>
                    <span className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                      <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: '#f0f1f6' }} /> Expense
                    </span>
                  </div>
                </div>
                <div className="h-[220px] w-full">
                  {barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData} barGap={4} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#a0aec0', fontSize: 11 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#a0aec0', fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{ background: '#fff', border: '1px solid #eee', borderRadius: 10, fontSize: 12 }}
                          cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                        />
                        <Bar dataKey="Income" fill="#4f8ef7" radius={[6, 6, 0, 0]} maxBarSize={24} />
                        <Bar dataKey="Expense" fill="#f0f1f6" radius={[6, 6, 0, 0]} maxBarSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
                      No cash flow data yet — add some transactions!
                    </div>
                  )}
                </div>
              </div>

              {/* AI Advisor */}
              <div className="card p-6 relative overflow-hidden">
                <div
                  className="absolute inset-0 opacity-5 pointer-events-none"
                  style={{ background: 'var(--gradient-pink)' }}
                />
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                    style={{ background: 'var(--gradient-pink)' }}
                  >
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>FinPilot AI Advisor</h3>
                    <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>Personalized intelligence recommendation</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{aiInsight}</p>
                <div className="mt-4 pt-4 flex justify-end" style={{ borderTop: '1px solid var(--card-border)' }}>
                  <a
                    href="/ai"
                    className="text-xs font-semibold flex items-center gap-1 hover:underline"
                    style={{ color: 'var(--accent-pink)' }}
                  >
                    Ask AI Advisor <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="card p-6">
                <div className="flex justify-between items-center mb-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Recent Activity
                  </h3>
                  <a href="/transactions" className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent-pink)' }}>
                    View All
                  </a>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--card-border)' }}>
                  {recentTransactions.length > 0 ? (
                    recentTransactions.map((tx) => (
                      <div key={tx.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs text-white flex-shrink-0"
                            style={{
                              background: tx.type === 'income'
                                ? 'linear-gradient(135deg, #06d6a0, #14b8a6)'
                                : 'linear-gradient(135deg, #ff5f7e, #ff8a65)',
                            }}
                          >
                            {tx.category.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>{tx.description}</p>
                            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                              {tx.category} · {new Date(tx.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <span
                          className="text-sm font-bold"
                          style={{ color: tx.type === 'income' ? '#06d6a0' : '#ff5f7e' }}
                        >
                          {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                      No recent transactions recorded
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div className="hidden lg:flex flex-col gap-5 flex-shrink-0" style={{ width: '256px' }}>

              {/* Mini Calendar */}
              <div className="card p-5">
                <MiniCalendar />
              </div>

              {/* Spending Breakdown Donut */}
              <div className="card p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider mb-4" style={{ color: 'var(--text-secondary)' }}>
                  Spending Breakdown
                </h3>
                <div className="h-[160px]">
                  {pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {pieData.map((_: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: any) => [`${currencySymbol}${Number(v).toLocaleString()}`, 'Amount']} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                      No expense data this month
                    </div>
                  )}
                </div>
                {pieData.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {pieData.slice(0, 4).map((entry: any, idx: number) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                        <span className="text-[11px] truncate flex-1" style={{ color: 'var(--text-secondary)' }}>{entry.name}</span>
                        <span className="text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>{fmt(entry.value)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Budget Progress — "Work Progress" style */}
              <div className="card p-5">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Budget Progress
                  </h3>
                  <a href="/budgets" className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent-pink)' }}>
                    Manage
                  </a>
                </div>
                {budgets.length > 0 ? (
                  <div className="space-y-4">
                    {budgets.map((b, idx) => {
                      const colors = [
                        'var(--gradient-blue)',
                        'var(--gradient-orange)',
                        'var(--gradient-pink)',
                        'var(--gradient-teal)',
                        'var(--gradient-rose)',
                      ];
                      const pct = Math.min(b.percentUsed, 100);
                      return (
                        <div key={b.id}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{b.category}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{Math.round(pct)}%</span>
                          </div>
                          <div className="progress-bar-bg">
                            <div
                              className="progress-bar-fill"
                              style={{ width: `${pct}%`, background: colors[idx % colors.length] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-6 text-center">
                    <Activity className="w-7 h-7 mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No budgets set yet</p>
                    <a href="/budgets" className="text-xs font-bold mt-1.5 inline-block hover:underline" style={{ color: 'var(--accent-pink)' }}>
                      + Set a limit
                    </a>
                  </div>
                )}
              </div>

              {/* Financial Score */}
              {score && (
                <div className="card p-5 text-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-5 pointer-events-none"
                    style={{ background: 'var(--gradient-pink)' }}
                  />
                  <h3 className="text-sm font-bold uppercase tracking-wider mb-4" style={{ color: 'var(--text-secondary)' }}>
                    Health Score
                  </h3>
                  <div className="relative w-28 h-28 mx-auto">
                    <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
                      <defs>
                        <linearGradient id="score-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#ff5f7e" />
                          <stop offset="100%" stopColor="#ffb347" />
                        </linearGradient>
                      </defs>
                      <circle cx="56" cy="56" r="46" fill="none" stroke="#f0f1f6" strokeWidth="10" />
                      <circle
                        cx="56" cy="56" r="46"
                        fill="none"
                        stroke="url(#score-grad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 46}
                        strokeDashoffset={2 * Math.PI * 46 * (1 - score.score / 100)}
                        style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-black" style={{ color: 'var(--text-primary)' }}>{score.score}</span>
                      <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: 'var(--text-muted)' }}>/ 100</span>
                    </div>
                  </div>
                  <div className="mt-4">
                    <span
                      className="status-pill"
                      style={{
                        background: score.score >= 70 ? 'rgba(6,214,160,0.12)' : score.score >= 50 ? 'rgba(245,158,11,0.12)' : 'rgba(244,63,94,0.12)',
                        color: score.score >= 70 ? '#06d6a0' : score.score >= 50 ? '#d97706' : '#f43f5e',
                        border: `1px solid ${score.score >= 70 ? 'rgba(6,214,160,0.25)' : score.score >= 50 ? 'rgba(245,158,11,0.25)' : 'rgba(244,63,94,0.25)'}`,
                      }}
                    >
                      {score.rating}
                    </span>
                    {score.recommendations?.[0] && (
                      <p className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {score.recommendations[0]}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── Quick Add Modal ── */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-lg font-bold mb-5" style={{ color: 'var(--text-primary)' }}>Quick Add Transaction</h3>
            <form onSubmit={handleQuickAdd} className="space-y-4">
              {/* Type toggle */}
              <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl" style={{ background: '#f5f6fa' }}>
                <button type="button" onClick={() => setTxType('expense')}
                  className="py-2.5 px-3 rounded-lg text-xs font-bold tracking-wide transition-all"
                  style={txType === 'expense'
                    ? { background: 'var(--gradient-rose)', color: 'white', boxShadow: '0 3px 12px rgba(244,63,94,0.25)' }
                    : { color: 'var(--text-secondary)' }
                  }
                >
                  Expense
                </button>
                <button type="button" onClick={() => setTxType('income')}
                  className="py-2.5 px-3 rounded-lg text-xs font-bold tracking-wide transition-all"
                  style={txType === 'income'
                    ? { background: 'var(--gradient-teal)', color: 'white', boxShadow: '0 3px 12px rgba(6,214,160,0.25)' }
                    : { color: 'var(--text-secondary)' }
                  }
                >
                  Income
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Amount ({currencySymbol})</label>
                <input type="number" required step="0.01" min="0.01" className="glass-input"
                  placeholder="0.00" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} disabled={submitting} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Category</label>
                <select className="glass-input" value={txCategory} onChange={(e) => setTxCategory(e.target.value)} disabled={submitting}>
                  {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Description</label>
                <input type="text" className="glass-input" placeholder="e.g. McDonald's, Monthly salary"
                  value={txDescription} onChange={(e) => setTxDescription(e.target.value)} disabled={submitting} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Payment Method</label>
                <select className="glass-input" value={txPaymentMethod} onChange={(e) => setTxPaymentMethod(e.target.value)} disabled={submitting}>
                  {['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking', 'Wallet', 'Other'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Date</label>
                <input type="date" required className="glass-input" value={txDate} onChange={(e) => setTxDate(e.target.value)} disabled={submitting} />
              </div>

              <div className="flex gap-3 justify-end pt-4" style={{ borderTop: '1px solid var(--card-border)' }}>
                <button type="button" onClick={() => setShowModal(false)} className="glass-btn glass-btn-secondary py-2.5" disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="glass-btn glass-btn-primary py-2.5" disabled={submitting}>
                  {submitting ? 'Adding…' : 'Add Transaction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
