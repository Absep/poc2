# POC #72 – Venture Round Dilution Lab – Abse

**Real Rails System Initialization: Capital Formation Simulator**

A high-performance, real-time intelligence dashboard designed to model venture capital dilution scenarios. This tool provides critical mathematical clarity for capital allocators and founders mapping pricing expansions, utilizing a strict 70/30 analytical layout. 

*Note: This interface acts as an isolated sandbox for calculation modeling and does not constitute formal legal counsel.*

## 🧬 System Architecture & DNA

This project strictly adheres to the **Real Rails Master Manifesto**, featuring:
- **Obsidian Dark UI:** Native `#030712` background with `#0B1117` glassmorphic surfaces.
- **70/30 Split Layout:** 70% Interactive Visualization Main Stage / 30% Intelligence Control Sidebar.
- **Data Enforcement (No Hardcoding):** Frontend state initialization is blank. All ledger arrays are strictly populated via FastAPI endpoints to ensure zero hardcoded assumptions.
- **Governance Context:** Includes the mandatory "Who Controls the Rail" protocol panel mapping regulatory structures.

### Tech Stack
- **Frontend Engine:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS v4 (Custom UI Overrides)
- **Data Visualization:** D3.js (Capital Stack Ribbon), Plotly (Distribution Bar), ECharts (Structural Radar)
- **Calculation Engine:** Python, FastAPI, Pandas (Mathematical Array Orchestration)

## ⚡ Core Features

- **Dynamic Scenario Controls:** Real-time adjustments for Series A Investment, Pre-Money Valuation, SAFE inputs, and Option Pool reserves, equipped with contextual tooltips.
- **Pre-Money SAFE Conversions:** Mathematical conversion logic layering uncapped and capped SAFE notes against priced equity rounds.
- **Share-Class Compare Matrix:** Visual representation of fully diluted retention across Founders, SAFEs, Series A, and Option Pools.
- **SEC EDGAR Ledger Stream:** Real-time array fetching of Form D Disclosed Capital Inflows for industry benchmarking.

## 🚀 Local Development Setup

### 1. The Calculation Engine (FastAPI)
Ensure you have Python installed. Navigate to the backend directory:
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload