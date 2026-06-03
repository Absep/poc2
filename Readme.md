# Venture Round Dilution Lab (PoC 72)

**Real Rails System Initialization: Capital Formation Simulator**

A high-performance, real-time intelligence dashboard designed to model venture capital dilution scenarios. This tool provides critical mathematical clarity for capital allocators and founders mapping pricing expansions, utilizing a strict 70/30 analytical layout. 

*Note: This interface acts as an isolated sandbox for calculation modeling and does not constitute formal legal counsel.*

## 🧬 System Architecture & DNA

This project strictly adheres to the **Real Rails Master Manifesto**, featuring:
- **Obsidian Dark UI:** Native `#030712` background with `#0B1117` glassmorphic surfaces.
- **70/30 Split Layout:** 70% Interactive Visualization Main Stage / 30% Intelligence Control Sidebar.
- **Data Fallback Architecture:** Engineered to seamlessly fall back to local mock arrays if the primary calculation engine disconnects.

### Tech Stack
- **Frontend Engine:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS v4 (Custom UI Overrides)
- **Data Visualization:** D3.js (Capital Stack Ribbon), Plotly (Distribution Bar), ECharts (Structural Radar)
- **Calculation Engine:** Python, FastAPI, Pandas (Mathematical Array Orchestration)

## ⚡ Core Features

- **Dynamic Scenario Controls:** Real-time adjustments for Series A Investment, Pre-Money Valuation, SAFE inputs, and Option Pool reserves.
- **Pre-Money SAFE Conversions:** Mathematical conversion logic layering uncapped and capped SAFE notes against priced equity rounds.
- **Share-Class Compare Matrix:** Visual representation of fully diluted retention across Founders, SAFEs, Series A, and Option Pools.
- **SEC EDGAR Mock Ledger:** Real-time visualization of Form D Disclosed Capital Inflows for industry benchmarking.
- **Data Extraction:** 1-click export rails for Data Manifests (`.csv`) and Simulation Assumptions (`.json`).

## 🚀 Local Development Setup

### 1. The Frontend (Next.js)
Ensure you have Node.js installed. Navigate to the project root:
```bash
# Install dependencies
npm install

# Start the development server
npm run dev
