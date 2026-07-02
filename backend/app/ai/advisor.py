"""AI Financial Advisor using OpenAI API."""

from datetime import datetime
from bson import ObjectId

from app.core.config import settings
from app.database.connection import get_database
from app.repositories.transaction_repository import transaction_repository
from app.repositories.budget_repository import budget_repository
from app.repositories.savings_repository import savings_repository


class AIAdvisor:
    async def _get_user_context(self, user_id: str) -> str:
        """Build a financial context string for the AI."""
        now = datetime.utcnow()

        # Get current month summary
        summary = await transaction_repository.get_summary(user_id, now.month, now.year)
        categories = await transaction_repository.get_category_breakdown(user_id, now.month, now.year)
        budgets = await budget_repository.get_all(user_id, now.month, now.year)
        goals = await savings_repository.get_all(user_id)
        recent = await transaction_repository.get_recent(user_id, 10)

        context = f"""
User's Financial Data (as of {now.strftime('%B %Y')}):

MONTHLY SUMMARY:
- Total Income: ₹{summary.get('totalIncome', 0):,.2f}
- Total Expenses: ₹{summary.get('totalExpenses', 0):,.2f}
- Net Savings: ₹{summary.get('totalIncome', 0) - summary.get('totalExpenses', 0):,.2f}
- Transaction Count: {summary.get('transactionCount', 0)}

TOP SPENDING CATEGORIES:
"""
        for cat in categories[:5]:
            context += f"- {cat['category']}: ₹{cat['total']:,.2f} ({cat['count']} transactions)\n"

        if budgets:
            context += "\nBUDGETS:\n"
            for b in budgets:
                spent = b.get('currentSpent', 0)
                limit = b.get('monthlyLimit', 0)
                pct = (spent / limit * 100) if limit > 0 else 0
                context += f"- {b['category']}: ₹{spent:,.2f} / ₹{limit:,.2f} ({pct:.0f}% used)\n"

        if goals:
            context += "\nSAVINGS GOALS:\n"
            for g in goals:
                saved = g.get('savedAmount', 0)
                target = g.get('targetAmount', 0)
                pct = (saved / target * 100) if target > 0 else 0
                context += f"- {g['goalName']}: ₹{saved:,.2f} / ₹{target:,.2f} ({pct:.0f}%)\n"

        if recent:
            context += "\nRECENT TRANSACTIONS:\n"
            for t in recent[:5]:
                date_str = t.get('date', '')
                if isinstance(date_str, datetime):
                    date_str = date_str.strftime('%b %d')
                context += f"- {date_str}: {t['type'].upper()} ₹{t['amount']:,.2f} - {t['category']} ({t.get('description', 'N/A')})\n"

        return context

    async def chat(self, user_id: str, prompt: str) -> dict:
        """Get AI financial advice based on user's data."""
        context = await self._get_user_context(user_id)

        system_prompt = """You are FinPilot AI, a friendly and knowledgeable personal finance advisor.
You help users understand their spending habits, manage budgets, and achieve financial goals.
Provide specific, actionable advice based on the user's actual financial data.
Use the Indian Rupee (₹) for all amounts.
Keep responses concise but helpful (2-3 paragraphs max).
Use emojis sparingly to make responses engaging.
If data is limited, provide general best practices while encouraging the user to add more transactions."""

        try:
            if settings.OPENAI_API_KEY:
                from openai import AsyncOpenAI
                client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

                response = await client.chat.completions.create(
                    model="gpt-3.5-turbo",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "system", "content": f"User's financial context:\n{context}"},
                        {"role": "user", "content": prompt},
                    ],
                    max_tokens=500,
                    temperature=0.7,
                )
                ai_response = response.choices[0].message.content
            else:
                # Fallback: Generate rule-based insights without OpenAI
                ai_response = await self._generate_fallback_response(prompt, context)

        except Exception as e:
            ai_response = await self._generate_fallback_response(prompt, context)

        # Save to database
        db = get_database()
        insight = {
            "userId": user_id,
            "prompt": prompt,
            "response": ai_response,
            "createdAt": datetime.utcnow(),
        }
        result = await db.ai_insights.insert_one(insight)

        return {
            "id": str(result.inserted_id),
            "prompt": prompt,
            "response": ai_response,
            "createdAt": insight["createdAt"],
        }

    async def _generate_fallback_response(self, prompt: str, context: str) -> str:
        """Generate rule-based response when OpenAI is not available."""
        prompt_lower = prompt.lower()

        if any(word in prompt_lower for word in ["save", "saving", "savings"]):
            return """💰 **Savings Tips Based on Your Data:**

Based on your financial data, here are some ways to boost your savings:

1. **50/30/20 Rule**: Allocate 50% of income to needs, 30% to wants, and 20% to savings
2. **Track Daily Expenses**: Small purchases add up. Review your recent transactions to spot unnecessary spending
3. **Set Up Auto-Savings**: Create savings goals and contribute a fixed amount right after receiving income
4. **Cut Subscriptions**: Review your Entertainment and Bills categories for subscriptions you rarely use

Start by setting a monthly savings target of at least 20% of your income and track your progress through savings goals! 🎯"""

        elif any(word in prompt_lower for word in ["overspend", "spending", "spend", "expense"]):
            return """📊 **Spending Analysis:**

Looking at your spending patterns, here are key insights:

1. **Review Top Categories**: Check your highest spending categories and identify areas to cut back
2. **Set Budget Alerts**: Create budgets for your top spending categories to get warnings before overspending
3. **Wait 24 Hours**: For non-essential purchases over ₹500, wait a day before buying
4. **Use Cash for Variable Expenses**: This creates a tangible limit on discretionary spending

Consider creating category-wise budgets to better control your spending! 📉"""

        elif any(word in prompt_lower for word in ["budget", "plan"]):
            return """📋 **Budget Planning Advice:**

Here's a recommended budget framework:

1. **Essential Expenses (50%)**: Rent, groceries, bills, transportation
2. **Lifestyle (30%)**: Dining out, entertainment, shopping
3. **Financial Goals (20%)**: Savings, investments, emergency fund

**Quick Actions:**
- Create budgets for each category using the Budgets page
- Monitor your budget progress weekly
- Adjust limits based on your actual spending patterns
- Set up alerts at 80% threshold to prevent overspending

Start with your top 3 spending categories and expand from there! 🚀"""

        elif any(word in prompt_lower for word in ["invest", "investment"]):
            return """📈 **Investment Guidance:**

Before investing, ensure you have these basics covered:

1. **Emergency Fund**: Save 3-6 months of expenses first
2. **No High-Interest Debt**: Pay off credit card debt before investing
3. **Start Small**: Begin with SIPs (Systematic Investment Plans) in index funds
4. **Diversify**: Don't put all money in one asset class

**For Beginners:**
- Start a SIP with as little as ₹500/month
- Consider PPF for tax-saving long-term investments
- Use your savings goals to track investment targets

Build your emergency fund first, then start investing systematically! 💪"""

        else:
            return """🤖 **FinPilot AI Financial Tips:**

Here's a quick financial health check:

1. **Track Everything**: Log all income and expenses for accurate insights
2. **Set Budgets**: Create monthly budgets for your top spending categories
3. **Build Emergency Fund**: Aim for 3-6 months of expenses saved
4. **Review Weekly**: Spend 10 minutes each week reviewing your transactions
5. **Set Goals**: Create savings goals for things you want to achieve

Keep adding transactions to get more personalized insights! The more data I have, the better advice I can provide. 📊"""

    async def get_insights(self, user_id: str, limit: int = 10) -> list:
        """Get past AI insights for a user."""
        db = get_database()
        insights = []
        cursor = (
            db.ai_insights.find({"userId": user_id})
            .sort("createdAt", -1)
            .limit(limit)
        )
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            insights.append(doc)
        return insights


ai_advisor = AIAdvisor()
