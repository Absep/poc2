from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import math
from typing import List, Dict, Any

app = FastAPI(title="Real Rails Capital Formation Engine - PoC 72")

# Security Protocol: Enable CORS so your Next.js frontend can connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Input Schema matching the frontend React state
class DilutionRequest(BaseModel):
    founder_shares: int
    existing_option_pool_shares: int
    new_investment_amount: float
    pre_money_valuation: float
    post_round_option_pool_pct: float
    safe_raised: float
    safe_valuation_cap: float

# SEC EDGAR Form D Disclosed Capital Inflows Ledger (Mock Data)
SEC_MOCK_DATA = [
    {"id": "SEC-F-0982", "sector": "SaaS / AI Enterprise (Form D)", "volume": 12500000, "take_rate": 18.5},
    {"id": "SEC-F-4412", "sector": "Fintech Infrastructure (Form D)", "volume": 5000000, "take_rate": 14.2},
    {"id": "SEC-F-8891", "sector": "Biohealth Processing (Form D)", "volume": 22000000, "take_rate": 22.1},
    {"id": "SEC-F-3104", "sector": "Sovereign Supply Rails (Form D)", "volume": 3500000, "take_rate": 11.0}
]

@app.post("/api/dilution/calculate")
def calculate_dilution(req: DilutionRequest) -> Dict[str, Any]:
    try:
        # Convert request inputs to a Pandas DataFrame row for processing
        df = pd.DataFrame([req.model_dump()])
        
        founder_shares = int(df['founder_shares'].iloc[0])
        existing_pool = int(df['existing_option_pool_shares'].iloc[0])
        new_investment = float(df['new_investment_amount'].iloc[0])
        pre_money = float(df['pre_money_valuation'].iloc[0])
        target_pool_pct = float(df['post_round_option_pool_pct'].iloc[0]) / 100.0
        safe_raised = float(df['safe_raised'].iloc[0])
        safe_valuation_cap = float(df['safe_valuation_cap'].iloc[0])
        
        # Core Math
        total_initial_shares = founder_shares + existing_pool
        initial_share_price = pre_money / total_initial_shares if total_initial_shares > 0 else 0
        
        safe_convert_price = min(initial_share_price, safe_valuation_cap / total_initial_shares) if total_initial_shares > 0 else 0
        safe_shares_issued = math.floor(safe_raised / safe_convert_price) if safe_convert_price > 0 else 0
        
        total_pre_money_diluted = total_initial_shares + safe_shares_issued
        series_a_share_price = pre_money / total_pre_money_diluted if total_pre_money_diluted > 0 else 0
        new_investor_shares = math.floor(new_investment / series_a_share_price) if series_a_share_price > 0 else 0
        
        total_post_round_shares = (total_pre_money_diluted + new_investor_shares) / (1.0 - target_pool_pct)
        final_option_pool_total = math.floor(total_post_round_shares * target_pool_pct)
        pool_top_up_required = max(0, final_option_pool_total - existing_pool)
        
        final_total_shares = total_pre_money_diluted + new_investor_shares + pool_top_up_required
        
        founder_pct = (founder_shares / final_total_shares) * 100 if final_total_shares > 0 else 0
        safe_pct = (safe_shares_issued / final_total_shares) * 100 if final_total_shares > 0 else 0
        investor_pct = (new_investor_shares / final_total_shares) * 100 if final_total_shares > 0 else 0
        pool_pct = (final_option_pool_total / final_total_shares) * 100 if final_total_shares > 0 else 0
        
        regional_average_retention = 55.0
        retention_variance_pct = founder_pct - regional_average_retention
        
        return {
            "sharePrice": f"{series_a_share_price:.4f}",
            "postMoneyValuation": f"{(pre_money + new_investment):,.2f}",
            "finalTotalShares": f"{final_total_shares:,}",
            "poolTopUpRequired": f"{pool_top_up_required:,}",
            "safeSharesIssued": f"{safe_shares_issued:,}",
            "founderPct": f"{founder_pct:.2f}",
            "safePct": f"{safe_pct:.2f}",
            "investorPct": f"{investor_pct:.2f}",
            "poolPct": f"{pool_pct:.2f}",
            "insightMetrics": {
                "varianceFromRegionalAverage": f"{retention_variance_pct:+.2f}%",
                "status": "OPTIMAL" if founder_pct >= regional_average_retention else "HEAVILY_DILUTED"
            },
            "raw": {
                "founderPct": founder_pct,
                "safePct": safe_pct,
                "investorPct": investor_pct,
                "poolPct": pool_pct,
                "founderShares": founder_shares,
                "safeSharesIssued": safe_shares_issued,
                "newInvestorShares": new_investor_shares,
                "finalOptionPoolTotal": final_option_pool_total
            }
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Data calculation exception: {str(e)}")

@app.get("/api/dilution/registry")
def get_registry_ledger() -> List[Dict[str, Any]]:
    return SEC_MOCK_DATA