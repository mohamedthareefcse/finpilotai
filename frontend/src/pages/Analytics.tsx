import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { analyticsService } from '../services/savingsService';
import toast from 'react-hot-toast';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Calendar,
  DollarSign,
  PieChart as PieIcon,
  HelpCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell
} from 'recharts';

export const Analytics: React.FC = () => {
  const { user } = useAuth();
  const [report, setReport] = useState<any>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);

  const currencySymbol = user?.currency === 'USD' ? '$' : '₹';

  const fetchReport = async () => {
    try {
      setLoading(true);
      const data = await analyticsService.getMonthlyReport(selectedMonth, selectedYear);
      setReport(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load monthly report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedMonth, selectedYear]);

  // Months/years helper lists
  const months = [
    { value: 1, name: 'January' },
    { value: 2, name: 'February' },
    { value: 3, name: 'March' },
    { value: 4, name: 'April' },
    { value: 5, name: 'May' },
    { value: 6, name: 'June' },
    { value: 7, name: 'July' },
    { value: 8, name: 'August' },
    { value: 9, name: 'September' },
    { value: 10, name: 'October' },
    { value: 11, name: 'November' },
    { value: 12, name: 'December' },
  ];

  const years = [2024, 2025, 2026, 2027];

  // Colors for Bar chart category spend
  const BAR_COLORS = ['#7c3aed', '#3b82f6', '#06d6a0', '#f59e0b', '#f43f5e', '#ec4899', '#14b8a6'];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header & Selector */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Financial Reports</h2>
          <p className="text-text-secondary text-sm">Deep insights into category spending and income ratios.</p>
        </div>

        {/* Date Selector */}
        <div className="flex gap-2 w-full md:w-auto">
          <select
            className="glass-input !py-2 !px-4"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
          >
            {months.map((m) => (
              <option key={m.value} value={m.value} className="bg-[#0f0f2e]">
                {m.name}
              </option>
            ))}
          </select>

          <select
            className="glass-input !py-2 !px-4"
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y} className="bg-[#0f0f2e]">
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-t-accent-cyan border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
      ) : report ? (
        <>
          {/* Summary metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass p-5">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wide block">Income</span>
              <span className="text-2xl font-black text-white mt-1.5 block">
                {currencySymbol}{report.summary?.totalIncome?.toLocaleString() || '0'}
              </span>
            </div>

            <div className="glass p-5">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wide block">Expenses</span>
              <span className="text-2xl font-black text-white mt-1.5 block">
                {currencySymbol}{report.summary?.totalExpenses?.toLocaleString() || '0'}
              </span>
            </div>

            <div className="glass p-5">
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wide block">Savings Margin</span>
              <span className={`text-2xl font-black mt-1.5 block ${report.summary?.savings >= 0 ? 'text-accent-cyan' : 'text-accent-rose'}`}>
                {currencySymbol}{report.summary?.savings?.toLocaleString() || '0'}
              </span>
            </div>
          </div>

          {/* Bar Chart Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="glass p-6 col-span-1 lg:col-span-2 flex flex-col min-h-[350px]">
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-secondary mb-6 flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-accent-violet" /> Expenditure by Category
              </h3>
              <div className="flex-1 w-full min-h-[250px]">
                {report.categoryBreakdown?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.categoryBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                      <XAxis dataKey="category" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                      <RechartsTooltip formatter={(v) => [`${currencySymbol}${(Number(v) || 0).toLocaleString()}`, 'Spent']} />
                      <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                        {report.categoryBreakdown.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-text-secondary text-sm">
                    No expense category records in this cycle
                  </div>
                )}
              </div>
            </div>

            {/* List category breakdown detail */}
            <div className="glass p-6 col-span-1 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-text-secondary mb-6">Distribution</h3>
                <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                  {report.categoryBreakdown?.length > 0 ? (
                    report.categoryBreakdown.map((item: any, idx: number) => (
                      <div key={item.category} className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }}
                          ></span>
                          <span className="font-semibold text-white">{item.category}</span>
                        </div>
                        <span className="font-bold text-text-secondary">
                          {currencySymbol}{item.total.toLocaleString()}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-text-muted text-xs">No records available</div>
                  )}
                </div>
              </div>

              {report.summary?.totalIncome > 0 && (
                <div className="border-t border-glass-border pt-4 mt-6">
                  <div className="flex justify-between items-center text-xs text-text-secondary">
                    <span>Savings Efficiency Ratio</span>
                    <span className="font-bold text-accent-cyan">
                      {((report.summary.savings / report.summary.totalIncome) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="glass p-16 text-center">
          <Calendar className="w-16 h-16 text-text-muted mx-auto mb-4" />
          <p className="text-text-secondary text-sm">No statistics available for this period</p>
        </div>
      )}
    </div>
  );
};
export default Analytics;
