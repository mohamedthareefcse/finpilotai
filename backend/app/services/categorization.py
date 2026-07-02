"""Rule-based and keyword-based automatic expense categorization."""


CATEGORY_RULES = {
    # Food & Dining
    "Food & Dining": [
        "mcdonald", "burger", "pizza", "restaurant", "cafe", "coffee",
        "starbucks", "dominos", "zomato", "swiggy", "food", "lunch",
        "dinner", "breakfast", "snack", "kfc", "subway", "biryani",
        "dosa", "chai", "tea", "bakery", "ice cream",
    ],
    # Shopping
    "Shopping": [
        "amazon", "flipkart", "myntra", "shopping", "mall", "store",
        "clothes", "shoes", "electronics", "gadget", "fashion",
        "ajio", "meesho", "snapdeal",
    ],
    # Transportation
    "Transportation": [
        "uber", "ola", "lyft", "taxi", "cab", "bus", "train", "metro",
        "fuel", "petrol", "diesel", "gas", "parking", "toll",
        "rapido", "auto",
    ],
    # Entertainment
    "Entertainment": [
        "netflix", "spotify", "movie", "cinema", "game", "gaming",
        "youtube", "prime", "hotstar", "disney", "concert", "show",
        "theatre", "jio cinema", "subscription",
    ],
    # Bills & Utilities
    "Bills & Utilities": [
        "electricity", "water", "internet", "wifi", "phone", "mobile",
        "bill", "recharge", "broadband", "utility", "gas bill",
        "maintenance", "society",
    ],
    # Healthcare
    "Healthcare": [
        "hospital", "doctor", "medicine", "pharmacy", "medical",
        "health", "clinic", "dental", "eye", "insurance",
        "apollo", "practo",
    ],
    # Education
    "Education": [
        "course", "book", "tuition", "school", "college", "university",
        "udemy", "coursera", "class", "exam", "study", "education",
        "library", "stationery",
    ],
    # Travel
    "Travel": [
        "hotel", "flight", "airbnb", "booking", "trip", "vacation",
        "travel", "resort", "makemytrip", "goibibo", "cleartrip",
    ],
    # Groceries
    "Groceries": [
        "grocery", "supermarket", "vegetable", "fruit", "milk",
        "bigbasket", "blinkit", "zepto", "dmart", "reliance fresh",
        "instamart",
    ],
    # Rent
    "Rent": [
        "rent", "lease", "housing", "accommodation", "pg",
    ],
    # Salary (Income)
    "Salary": [
        "salary", "paycheck", "wage", "stipend", "pay",
    ],
    # Freelance (Income)
    "Freelance": [
        "freelance", "contract", "gig", "project payment", "consulting",
    ],
    # Investment (Income)
    "Investment": [
        "dividend", "interest", "mutual fund", "stock", "investment",
        "returns", "profit", "fD", "fixed deposit",
    ],
}


def auto_categorize(description: str, transaction_type: str = "expense") -> str:
    """
    Automatically categorize a transaction based on its description.
    Returns the matched category or a default based on type.
    """
    desc_lower = description.lower().strip()

    for category, keywords in CATEGORY_RULES.items():
        for keyword in keywords:
            if keyword in desc_lower:
                return category

    # Default categories based on type
    if transaction_type == "income":
        return "Other Income"
    return "Other Expense"
