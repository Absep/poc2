# POC #72 – Venture Round Dilution Lab – Abse

A high-performance, real-time intelligence dashboard designed to model venture capital dilution scenarios utilizing D3.js, Plotly, and ECharts natively.

## 🧬 System Architecture
- **Strict Separation:** Code is divided cleanly into `/frontend` and `/backend`.
- **Data Enforcement:** Zero hardcoded data. 

## 🚀 Local Development Setup

### 1. The Calculation Engine (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

### frontend
cd frontend                                                       
npm install                                    
npm run dev