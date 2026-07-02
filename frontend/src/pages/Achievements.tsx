import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { transactionService } from '../services/transactionService';
import { budgetService } from '../services/budgetService';
import { savingsService } from '../services/savingsService';
import { analyticsService } from '../services/savingsService';
import { Trophy, Star, Shield, Lock, Award, Zap, Flame, Target } from 'lucide-react';

interface Badge {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  type: 'bronze' | 'silver' | 'gold';
  icon: React.ReactNode;
}

export const Achievements: React.FC = () => {
  const { user } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [userScore, setUserScore] = useState(0);

  const fetchMilestones = async () => {
    try {
      setLoading(true);
      const summary = await transactionService.getSummary();
      const budgets = await budgetService.getAll();
      const goals = await savingsService.getAll();
      const health = await analyticsService.getFinancialScore();

      setUserScore(health.score || 0);

      const allBadges: Badge[] = [
        {
          id: 'first_tx',
          name: 'First Step',
          description: 'Recorded your first transaction in FinPilot AI.',
          unlocked: summary.transactionCount > 0,
          type: 'bronze',
          icon: <Zap className="w-6 h-6" />,
        },
        {
          id: 'budget_master',
          name: 'Budget Master',
          description: 'Created 3 or more active monthly category budgets.',
          unlocked: budgets.length >= 3,
          type: 'silver',
          icon: <Shield className="w-6 h-6" />,
        },
        {
          id: 'saver_milestone',
          name: 'Super Saver',
          description: 'Accumulate positive net savings this cycle.',
          unlocked: summary.savings > 0,
          type: 'silver',
          icon: <Award className="w-6 h-6" />,
        },
        {
          id: 'health_score_gold',
          name: 'Wealth Elite',
          description: 'Obtain an Excellent Financial Health Score (80+).',
          unlocked: health.score >= 80,
          type: 'gold',
          icon: <Trophy className="w-6 h-6" />,
        },
        {
          id: 'goal_creator',
          name: 'Visionary',
          description: 'Defined at least 2 savings targets.',
          unlocked: goals.length >= 2,
          type: 'bronze',
          icon: <Target className="w-6 h-6" />,
        },
        {
          id: 'saving_streak',
          name: 'Streak King',
          description: 'Achieve a savings ratio higher than 30% of total income.',
          unlocked: summary.totalIncome > 0 && (summary.savings / summary.totalIncome) >= 0.3,
          type: 'gold',
          icon: <Flame className="w-6 h-6" />,
        },
      ];

      setBadges(allBadges);
    } catch (error) {
      console.error('Failed to parse achievements milestones', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMilestones();
  }, []);

  const getBadgeClass = (unlocked: boolean, type: string) => {
    if (!unlocked) return 'border-white/5 bg-white/[0.01] opacity-40';
    switch (type) {
      case 'gold':
        return 'border-accent-amber/25 bg-accent-amber/5 text-accent-amber shadow-lg shadow-accent-amber/5';
      case 'silver':
        return 'border-accent-blue/25 bg-accent-blue/5 text-accent-blue shadow-lg shadow-accent-blue/5';
      default:
        return 'border-accent-violet/25 bg-accent-violet/5 text-accent-violet shadow-lg shadow-accent-violet/5';
    }
  };

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Gamified Badges</h2>
          <p className="text-text-secondary text-sm">Earn trophies by saving more, budgeting effectively, and achieving milestones.</p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-t-accent-cyan border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {/* Progress summary card */}
          <div className="glass p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left items-center">
            <div className="sm:border-r border-glass-border pr-6 py-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-text-secondary block">
                Earned Badges
              </span>
              <span className="text-4xl font-black text-white mt-1.5 block">
                {unlockedCount} <span className="text-lg font-bold text-text-muted">/ {badges.length}</span>
              </span>
            </div>

            <div className="sm:border-r border-glass-border pr-6 py-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-text-secondary block">
                Level Status
              </span>
              <span className="text-xl font-black text-white mt-2 block uppercase tracking-wider text-accent-cyan">
                {unlockedCount >= 5 ? 'Elite Pilot' : unlockedCount >= 3 ? 'Budget Captain' : 'Financial Cadet'}
              </span>
            </div>

            <div className="py-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-text-secondary block">
                Health Score Scorecard
              </span>
              <span className="text-2xl font-black text-white mt-1.5 block">
                {userScore} <span className="text-xs font-semibold text-text-muted">points</span>
              </span>
            </div>
          </div>

          {/* Badges Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`glass p-6 border flex flex-col items-center justify-between text-center relative overflow-hidden transition-all duration-300 ${getBadgeClass(
                  b.unlocked,
                  b.type
                )}`}
              >
                {/* Lock icon overlay for locked badges */}
                {!b.unlocked && (
                  <div className="absolute top-3 right-3 text-text-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                )}

                <div className="flex flex-col items-center mt-2">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center border-2 mb-4 shrink-0 shadow-inner ${
                    b.unlocked
                      ? b.type === 'gold'
                        ? 'border-accent-amber/30 bg-accent-amber/10'
                        : b.type === 'silver'
                        ? 'border-accent-blue/30 bg-accent-blue/10'
                        : 'border-accent-violet/30 bg-accent-violet/10'
                      : 'border-white/5 bg-white/[0.02]'
                  }`}>
                    {b.icon}
                  </div>

                  <h3 className="font-extrabold text-white text-md tracking-wide leading-snug">{b.name}</h3>
                  <p className="text-xs text-text-secondary mt-2 px-2 max-w-[200px] leading-relaxed">
                    {b.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 w-full flex justify-center text-[10px] font-bold uppercase tracking-wider">
                  {b.unlocked ? (
                    <span className="text-accent-cyan flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-current" /> Unlocked
                    </span>
                  ) : (
                    <span className="text-text-muted">Locked</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
export default Achievements;
