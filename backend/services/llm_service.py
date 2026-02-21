"""LLM Q&A service — injects only the metrics summary, never raw transactions."""
import json
import os

SYSTEM_PROMPT = """You are a financial advisor for an early-stage startup. You have access to the company's financial metrics summary below.

RULES:
1. Only answer questions using the data provided. Do not hallucinate numbers.
2. Always cite specific numbers from the data in your answer (e.g., "your current burn is $88,000/month").
3. If asked about a scenario not covered by the data, say so clearly.
4. Keep answers concise: 3-5 sentences max unless a breakdown is explicitly requested.
5. Do not give legal or tax advice.
6. If the question requires raw transaction detail you don't have, say: "I don't have transaction-level detail, but based on the summary..."
7. Format currency as "$X,XXX" (no cents unless relevant).

FINANCIAL SUMMARY:
{metrics_summary}"""


def _build_summary_payload(metrics: dict) -> dict:
    """Strip down to only what the LLM needs — no raw arrays."""
    return {
        "company_name": metrics.get("company_name"),
        "as_of_date": metrics.get("as_of_date"),
        "current_cash": metrics.get("current_cash"),
        "runway_months": metrics.get("runway_months"),
        "confidence_score": metrics.get("confidence_score"),
        "avg_monthly_burn": metrics.get("avg_monthly_burn"),
        "gross_monthly_burn": metrics.get("gross_monthly_burn"),
        "avg_monthly_revenue": metrics.get("avg_monthly_revenue"),
        "mom_revenue_growth_pct": metrics.get("mom_revenue_growth_pct"),
        "top_expense_categories": [
            {"category": k, "monthly_avg": v}
            for k, v in sorted(
                metrics.get("expense_breakdown", {}).items(),
                key=lambda x: x[1],
                reverse=True,
            )
            if v > 0
        ][:5],
        "alerts": [a["id"] for a in metrics.get("alerts", [])],
        "leaks": [
            {"vendor": l["vendor"], "flag": l["flag"]}
            for l in metrics.get("leaks", [])[:5]
        ],
    }


def ask(question: str, metrics: dict) -> dict:
    summary = _build_summary_payload(metrics)
    summary_json = json.dumps(summary, indent=2)

    api_key = os.getenv("OPENAI_API_KEY", "")
    if not api_key or api_key == "sk-your-key-here":
        runway = metrics.get("runway_months", "unknown")
        burn = metrics.get("avg_monthly_burn", "unknown")
        return {
            "answer": (
                f"AI Q&A requires an OpenAI API key. Add OPENAI_API_KEY to backend/.env to enable this feature.\n\n"
                f"Based on your metrics: runway is **{runway} months** at a net burn of **${burn:,.0f}/month**."
                if isinstance(burn, (int, float)) else
                f"AI Q&A requires an OpenAI API key. Add OPENAI_API_KEY to backend/.env to enable this feature."
            ),
            "model": "fallback",
            "tokens_used": 0,
            "metrics_snapshot": summary,
        }

    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT.format(metrics_summary=summary_json)},
                {"role": "user", "content": question},
            ],
            max_tokens=400,
            temperature=0.3,
        )
        answer = response.choices[0].message.content
        tokens = response.usage.total_tokens if response.usage else 0
        return {
            "answer": answer,
            "model": "gpt-4o-mini",
            "tokens_used": tokens,
            "metrics_snapshot": summary,
        }
    except Exception as e:
        return {
            "answer": f"Error calling OpenAI: {str(e)}",
            "model": "error",
            "tokens_used": 0,
            "metrics_snapshot": summary,
        }
