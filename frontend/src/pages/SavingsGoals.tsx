import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { savingsService } from '../services/savingsService';
import type { SavingsGoal } from '../types';
import toast from 'react-hot-toast';
import { Target, Plus, PiggyBank, Edit2, Trash2, Calendar, TrendingUp } from 'lucide-react';

export const SavingsGoals: React.FC = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals / Contributions Form
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [submittingGoal, setSubmittingGoal] = useState(false);

  // Contribute Modal
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [submittingContrib, setSubmittingContrib] = useState(false);

  const currencySymbol = user?.currency === 'USD' ? '$' : '₹';

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const data = await savingsService.getAll();
      setGoals(data);
    } catch (error) {
      console.error(error);
      toast.error('Could not load savings goals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const openAddGoalModal = () => {
    setEditingGoal(null);
    setGoalName('');
    setTargetAmount('');
    setDeadline('');
    setShowGoalModal(true);
  };

  const openEditGoalModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.goalName);
    setTargetAmount(goal.targetAmount.toString());
    setDeadline(goal.deadline ? new Date(goal.deadline).toISOString().split('T')[0] : '');
    setShowGoalModal(true);
  };

  const openContributeModal = (goalId: string) => {
    setActiveGoalId(goalId);
    setContributionAmount('');
    setShowContributeModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this savings goal?')) return;
    try {
      await savingsService.delete(id);
      toast.success('Goal deleted');
      fetchGoals();
    } catch (error) {
      console.error(error);
      toast.error('Failed to delete savings goal');
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName || !targetAmount || parseFloat(targetAmount) <= 0) {
      toast.error('Please enter a valid goal name and target amount');
      return;
    }

    setSubmittingGoal(true);
    try {
      const goalData = {
        goalName,
        targetAmount: parseFloat(targetAmount),
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
      };

      if (editingGoal) {
        await savingsService.update(editingGoal.id, goalData);
        toast.success('Savings goal updated!');
      } else {
        await savingsService.create(goalData);
        toast.success('Savings goal created!');
      }
      setShowGoalModal(false);
      fetchGoals();
    } catch (error) {
      console.error(error);
      toast.error('Failed to save goal');
    } finally {
      setSubmittingGoal(false);
    }
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoalId || !contributionAmount || parseFloat(contributionAmount) <= 0) {
      toast.error('Please enter a valid contribution amount');
      return;
    }

    setSubmittingContrib(true);
    try {
      await savingsService.contribute(activeGoalId, parseFloat(contributionAmount));
      toast.success('Contribution added! Keep saving! 💰');
      setShowContributeModal(false);
      fetchGoals();
    } catch (error) {
      console.error(error);
      toast.error('Failed to add contribution');
    } finally {
      setSubmittingContrib(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Savings Goals</h2>
          <p className="text-text-secondary text-sm">Save money for vacations, gadgets, or emergency reserves.</p>
        </div>
        <button onClick={openAddGoalModal} className="glass-btn glass-btn-primary shadow-lg shadow-accent-violet/20">
          <Plus className="w-5 h-5" /> New Goal
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-t-accent-cyan border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
      ) : goals.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((g) => {
            const isCompleted = g.status === 'completed';
            return (
              <div key={g.id} className="glass p-6 flex flex-col relative overflow-hidden group">
                {/* Completed indicator */}
                {isCompleted && (
                  <div className="absolute top-0 right-0 w-24 h-24 bg-accent-cyan/10 rounded-full blur-2xl"></div>
                )}

                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isCompleted ? 'bg-accent-cyan/15 text-accent-cyan' : 'bg-accent-violet/15 text-accent-violet'
                    }`}>
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white text-md leading-tight">{g.goalName}</h3>
                      <p className="text-[10px] text-text-muted mt-0.5">
                        {isCompleted ? 'Target Reached 🏆' : 'Active Goal'}
                      </p>
                    </div>
                  </div>
                  <span className={`status-pill ${isCompleted ? 'status-on-track' : 'status-warning'}`}>
                    {g.status}
                  </span>
                </div>

                <div className="space-y-3 flex-grow mt-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-text-secondary">Saved Progress</span>
                    <span className="font-bold text-white">
                      {currencySymbol}{g.savedAmount.toLocaleString()} / {currencySymbol}{g.targetAmount.toLocaleString()}
                    </span>
                  </div>

                  <div className="progress-bar-bg">
                    <div
                      className={`progress-bar-fill ${isCompleted ? 'bg-accent-cyan' : 'bg-accent-violet'}`}
                      style={{ width: `${Math.min(g.progress, 100)}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-text-muted pt-1">
                    <span>{g.progress.toFixed(0)}% Completed</span>
                    {g.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Target: {new Date(g.deadline).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                      </span>
                    )}
                  </div>

                  {/* Predicted completion date */}
                  {!isCompleted && g.predictedCompletionDate && (
                    <div className="mt-3 p-2.5 rounded-lg bg-accent-blue/10 border border-accent-blue/10 text-[10px] text-accent-blue flex gap-1.5 items-center">
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                      <span>Est. Completion: <strong>{g.predictedCompletionDate}</strong></span>
                    </div>
                  )}
                </div>

                {/* Contribution and Action Panel */}
                <div className="mt-6 pt-4 border-t border-glass-border flex gap-2 justify-between items-center">
                  {!isCompleted ? (
                    <button
                      onClick={() => openContributeModal(g.id)}
                      className="glass-btn glass-btn-primary glass-btn-sm"
                    >
                      <PiggyBank className="w-4 h-4" /> Contribute
                    </button>
                  ) : (
                    <div className="text-[10px] text-accent-cyan font-bold tracking-wider uppercase">
                      Goal Completed! 🎉
                    </div>
                  )}

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openEditGoalModal(g)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-accent-cyan hover:bg-white/5 transition-colors"
                      title="Edit Goal"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(g.id)}
                      className="p-1.5 rounded-lg text-text-muted hover:text-accent-rose hover:bg-white/5 transition-colors"
                      title="Delete Goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass p-16 text-center">
          <PiggyBank className="w-16 h-16 text-text-muted mx-auto mb-4" />
          <h3 className="font-extrabold text-white text-lg">Define Savings Goals</h3>
          <p className="text-text-secondary text-sm max-w-md mx-auto mt-1 leading-relaxed">
            Create structured savings targets. Specify targets, contribute periodically, and estimate completion schedules.
          </p>
          <button
            onClick={openAddGoalModal}
            className="glass-btn glass-btn-primary mt-6 py-3 px-6 shadow-lg shadow-accent-violet/25"
          >
            + Create a Savings Goal
          </button>
        </div>
      )}

      {/* Goal Modal */}
      {showGoalModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-lg font-bold text-white mb-5">
              {editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
            </h3>
            <form onSubmit={handleSaveGoal} className="space-y-4">
              {/* Goal Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Goal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Laptop, Vacation fund"
                  className="glass-input"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  disabled={submittingGoal}
                />
              </div>

              {/* Target Amount */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Target Amount ({currencySymbol})</label>
                <input
                  type="number"
                  required
                  step="1"
                  min="1"
                  placeholder="e.g. 50000"
                  className="glass-input"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  disabled={submittingGoal}
                />
              </div>

              {/* Target Deadline */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Target Deadline (Optional)</label>
                <input
                  type="date"
                  className="glass-input"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  disabled={submittingGoal}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="glass-btn glass-btn-secondary py-2.5"
                  disabled={submittingGoal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-btn glass-btn-primary py-2.5"
                  disabled={submittingGoal}
                >
                  {submittingGoal ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {showContributeModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-lg font-bold text-white mb-3">Add Contribution</h3>
            <p className="text-xs text-text-secondary mb-5 leading-relaxed">
              Allocate a specific contributor sum to this savings card.
            </p>
            <form onSubmit={handleContribute} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary">Amount to contribute ({currencySymbol})</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  className="glass-input"
                  placeholder="0.00"
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  disabled={submittingContrib}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setShowContributeModal(false)}
                  className="glass-btn glass-btn-secondary py-2.5"
                  disabled={submittingContrib}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-btn glass-btn-primary py-2.5"
                  disabled={submittingContrib}
                >
                  {submittingContrib ? 'Adding...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default SavingsGoals;
