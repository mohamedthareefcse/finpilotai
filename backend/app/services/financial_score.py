"""Financial Health Score Calculator (0-100)

Weights:
- Savings ratio: 30%
- Budget adherence: 25%
- Spending consistency: 20%
- Emergency fund progress: 15%
- Income stability: 10%
"""

from datetime import datetime
from app.repositories.transaction_repository import transaction_repository
from app.repositories.budget_repository import budget_repository
from app.repositories.savings_repository import savings_repository


class FinancialScoreService:
    async def calculate(self, user_id: str) -> dict:
        now = datetime.utcnow()
        month = now.month
        year = now.year

        # Get current month summary
        summary = await transaction_repository.get_summary(user_id, month, year)
        total_income = summary.get("totalIncome", 0)
        total_expenses = summary.get("totalExpenses", 0)

        # 1. Savings Ratio (30%) - Target: save at least 20% of income
        savings_ratio_score = 0
        if total_income > 0:
            savings_ratio = (total_income - total_expenses) / total_income
            savings_ratio_score = min(savings_ratio / 0.2 * 100, 100) * 0.30
            actual_savings_ratio = round(savings_ratio * 100, 1)
        else:
            actual_savings_ratio = 0

        # 2. Budget Adherence (25%) - How well user stays within budgets
        budgets = await budget_repository.get_all(user_id, month, year)
        budget_adherence_score = 0
        if budgets:
            within_budget_count = 0
            for budget in budgets:
                spent = budget.get("currentSpent", 0)
                limit = budget.get("monthlyLimit", 1)
                if spent <= limit:
                    within_budget_count += 1
            adherence = within_budget_count / len(budgets)
            budget_adherence_score = adherence * 100 * 0.25
            actual_budget_adherence = round(adherence * 100, 1)
        else:
            budget_adherence_score = 50 * 0.25  # Neutral if no budgets set
            actual_budget_adherence = 50

        # 3. Spending Consistency (20%) - Low variance in daily spending
        monthly_trend = await transaction_repository.get_monthly_trend(user_id, 3)
        spending_consistency_score = 0
        if len(monthly_trend) >= 2:
            expenses = [m.get("expense", 0) for m in monthly_trend if m.get("expense", 0) > 0]
            if expenses:
                avg = sum(expenses) / len(expenses)
                if avg > 0:
                    variance = sum((e - avg) ** 2 for e in expenses) / len(expenses)
                    std_dev = variance ** 0.5
                    cv = std_dev / avg  # Coefficient of variation
                    consistency = max(0, 1 - cv) * 100
                    spending_consistency_score = consistency * 0.20
                else:
                    spending_consistency_score = 80 * 0.20
            else:
                spending_consistency_score = 80 * 0.20
        else:
            spending_consistency_score = 60 * 0.20

        # 4. Emergency Fund Progress (15%) - Savings goals
        goals = await savings_repository.get_all(user_id)
        emergency_score = 0
        if goals:
            total_target = sum(g.get("targetAmount", 0) for g in goals)
            total_saved = sum(g.get("savedAmount", 0) for g in goals)
            if total_target > 0:
                progress = min(total_saved / total_target, 1)
                emergency_score = progress * 100 * 0.15
            else:
                emergency_score = 50 * 0.15
        else:
            emergency_score = 30 * 0.15

        # 5. Income Stability (10%) - Consistent income over months
        income_stability_score = 0
        if len(monthly_trend) >= 2:
            incomes = [m.get("income", 0) for m in monthly_trend if m.get("income", 0) > 0]
            if len(incomes) >= 2:
                avg = sum(incomes) / len(incomes)
                if avg > 0:
                    variance = sum((i - avg) ** 2 for i in incomes) / len(incomes)
                    std_dev = variance ** 0.5
                    cv = std_dev / avg
                    stability = max(0, 1 - cv) * 100
                    income_stability_score = stability * 0.10
                else:
                    income_stability_score = 50 * 0.10
            else:
                income_stability_score = 60 * 0.10
        else:
            income_stability_score = 50 * 0.10

        # Calculate total score
        total_score = int(
            savings_ratio_score
            + budget_adherence_score
            + spending_consistency_score
            + emergency_score
            + income_stability_score
        )
        total_score = max(0, min(100, total_score))

        # Determine rating
        if total_score >= 80:
            rating = "Excellent"
        elif total_score >= 60:
            rating = "Good"
        elif total_score >= 40:
            rating = "Fair"
        elif total_score >= 20:
            rating = "Needs Improvement"
        else:
            rating = "Critical"

        # Generate recommendations
        recommendations = []
        if actual_savings_ratio < 20:
            recommendations.append(
                f"Your savings ratio is {actual_savings_ratio}%. Try to save at least 20% of your income."
            )
        if actual_budget_adherence < 70:
            recommendations.append(
                "You're exceeding your budgets frequently. Consider reviewing your spending limits."
            )
        if not goals:
            recommendations.append(
                "Set up savings goals to build an emergency fund and plan for the future."
            )
        if not budgets:
            recommendations.append(
                "Create monthly budgets to better track and control your spending."
            )
        if total_score >= 80:
            recommendations.append(
                "Great job! You're managing your finances well. Consider increasing your investment contributions."
            )

        return {
            "score": total_score,
            "rating": rating,
            "savingsRatio": actual_savings_ratio,
            "budgetAdherence": actual_budget_adherence,
            "spendingConsistency": round(spending_consistency_score / 0.20, 1),
            "recommendations": recommendations,
            "createdAt": now,
        }


financial_score_service = FinancialScoreService()
