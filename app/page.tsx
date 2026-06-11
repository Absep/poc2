"use client";

import { useState, useEffect, useRef } from "react";
import "./globals.css";

export default function VentureDilutionLab() {
  const [isMounted, setIsMounted] = useState(false);

  // Scenario Controls Inputs
  const [calculatorInput, setCalculatorInput] = useState({
    founder_shares: 8000000,
    existing_option_pool_shares: 2000000,
    new_investment_amount: 2000000,
    pre_money_valuation: 10000000,
    post_round_option_pool_pct: 15,
    safe_raised: 500000,
    safe_valuation_cap: 6000000
  });

  const [results, setResults] = useState<any>({
    sharePrice: "0.0000",
    postMoneyValuation: "0.00",
    finalTotalShares: "0",
    poolTopUpRequired: "0",
    safeSharesIssued: "0",
    founderPct: "0.00",
    safePct: "0.00",
    investorPct: "0.00",
    poolPct: "0.00",
    insightMetrics: { varianceFromRegionalAverage: "+0.00%", status: "PENDING" },
    raw: { founderPct: 0, safePct: 0, investorPct: 0, poolPct: 0, founderShares: 0, safeSharesIssued: 0, newInvestorShares: 0, finalOptionPoolTotal: 0 }
  });
  
  // STRIPPED HARDCODED DATA: Now strictly relies on the FastAPI backend payload
  const [registryEntries, setRegistryEntries] = useState<any[]>([]);
  const [networkStatus, setNetworkStatus] = useState("CONNECTING...");

  const echartsRef = useRef<HTMLDivElement>(null);
  const plotlyRef = useRef<HTMLDivElement>(null);
  const d3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Strict API Fetching
  useEffect(() => {
    const fetchRegistryLedger = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/dilution/registry");
        if (!response.ok) throw new Error("Registry pipeline handshake failure");
        const data = await response.json();
        setRegistryEntries(data.map((item: any) => ({ ...item, status: item.take_rate > 15 ? "Active" : "Operational" })));
        setNetworkStatus("OPTIMAL");
      } catch (err) {
        setNetworkStatus("OFFLINE (MOCK)");
        // Fallback only if FastAPI is down
        setRegistryEntries([
           { id: "SYS-WARN", sector: "Backend API Disconnected", volume: 0, take_rate: 0, status: "Offline" }
        ]);
      }
    };
    if (isMounted) fetchRegistryLedger();
  }, [isMounted]);

  useEffect(() => {
    const syncCalculationsWithBackend = async () => {
      try {
        const response = await fetch("http://127.0.0.1:8000/api/dilution/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(calculatorInput),
        });
        if (!response.ok) throw new Error("Pipeline failure");
        const data = await response.json();
        setResults(data);
      } catch (err) {
        // Local Javascript Fallback if FastAPI is offline
        const totalInitialShares = calculatorInput.founder_shares + calculatorInput.existing_option_pool_shares;
        const initialPricePerShare = calculatorInput.pre_money_valuation / totalInitialShares;

        const safeConvertPrice = Math.min(initialPricePerShare, calculatorInput.safe_valuation_cap / totalInitialShares);
        const safeSharesIssued = Math.floor(calculatorInput.safe_raised / safeConvertPrice);

        const totalPreMoneyDilutedShares = totalInitialShares + safeSharesIssued;
        const seriesASharePrice = calculatorInput.pre_money_valuation / totalPreMoneyDilutedShares;
        const newInvestorShares = Math.floor(calculatorInput.new_investment_amount / seriesASharePrice);

        const targetPoolPct = calculatorInput.post_round_option_pool_pct / 100;
        const totalPostRoundShares = (totalPreMoneyDilutedShares + newInvestorShares) / (1 - targetPoolPct);
        const finalOptionPoolTotal = Math.floor(totalPostRoundShares * targetPoolPct);
        const poolTopUpRequired = Math.max(0, finalOptionPoolTotal - calculatorInput.existing_option_pool_shares);

        const finalTotalShares = totalPreMoneyDilutedShares + newInvestorShares + poolTopUpRequired;

        const founderPct = (calculatorInput.founder_shares / finalTotalShares) * 100;
        const safePct = (safeSharesIssued / finalTotalShares) * 100;
        const investorPct = (newInvestorShares / finalTotalShares) * 100;
        const poolPct = (finalOptionPoolTotal / finalTotalShares) * 100;

        const regionalAverageRet = 55.0;
        const varianceFromAvg = founderPct - regionalAverageRet;

        setResults({
          sharePrice: seriesASharePrice.toFixed(4),
          postMoneyValuation: (calculatorInput.pre_money_valuation + calculatorInput.new_investment_amount).toLocaleString(),
          finalTotalShares: finalTotalShares.toLocaleString(),
          poolTopUpRequired: poolTopUpRequired.toLocaleString(),
          safeSharesIssued: safeSharesIssued.toLocaleString(),
          founderPct: founderPct.toFixed(2),
          safePct: safePct.toFixed(2),
          investorPct: investorPct.toFixed(2),
          poolPct: poolPct.toFixed(2),
          insightMetrics: {
            varianceFromRegionalAverage: `${varianceFromAvg >= 0 ? "+" : ""}${varianceFromAvg.toFixed(2)}%`,
            status: founderPct >= regionalAverageRet ? "OPTIMAL" : "DILUTED"
          },
          raw: { founderPct, safePct, investorPct, poolPct, founderShares: calculatorInput.founder_shares, safeSharesIssued, newInvestorShares, finalOptionPoolTotal }
        });
      }
    };

    if (isMounted) syncCalculationsWithBackend();
  }, [calculatorInput, isMounted]);

  // Observer Polling for Visualization Libraries
  useEffect(() => {
    if (!isMounted || !results || !results.raw) return;

    const renderCharts = () => {
      const win = window as any;
      if (!win.echarts || !win.Plotly || !win.d3) {
        setTimeout(renderCharts, 100);
        return;
      }
      executeVisualizations(win);
    };

    const scriptSources = [
      "https://cdnjs.cloudflare.com/ajax/libs/echarts/5.4.3/echarts.min.js",
      "https://cdn.plot.ly/plotly-2.27.0.min.js",
      "https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js"
    ];

    let scriptsInjected = false;
    scriptSources.forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const tag = document.createElement("script");
        tag.src = src;
        tag.async = true;
        document.body.appendChild(tag);
        scriptsInjected = true;
      }
    });

    renderCharts();
  }, [isMounted, results]);

  const executeVisualizations = (win: any) => {
    if (win.echarts && echartsRef.current) {
      try {
        const chart = win.echarts.getInstanceByDom(echartsRef.current) || win.echarts.init(echartsRef.current);
        chart.setOption({
          backgroundColor: "transparent",
          radar: {
            indicator: [
              { name: "FOUNDERS", max: 100 },
              { name: "SAFE NOTES", max: 100 },
              { name: "SERIES A", max: 100 },
              { name: "OPTION POOL", max: 100 }
            ],
            splitLine: { lineStyle: { color: "#1F2937", width: 1 } },
            splitArea: { show: false },
            axisLine: { lineStyle: { color: "#1F2937" } },
            name: { textStyle: { color: "#64748B", fontSize: 10, fontWeight: 600, fontFamily: "inherit", letterSpacing: 1.5 } }
          },
          series: [{
            type: "radar",
            data: [{
              value: [results.raw.founderPct || 0, results.raw.safePct || 0, results.raw.investorPct || 0, results.raw.poolPct || 0],
              itemStyle: { color: "#38BDF8" },
              lineStyle: { width: 2, color: "#38BDF8" },
              areaStyle: { color: "rgba(56, 189, 248, 0.15)" }
            }],
          }]
        }, true);
      } catch (err) {}
    }

    if (win.Plotly && plotlyRef.current) {
      try {
        win.Plotly.newPlot(plotlyRef.current, [{
          x: ["Founders", "SAFE Notes", "Series A", "Option Pool"],
          y: [results.raw.founderShares || 0, results.raw.safeSharesIssued || 0, results.raw.newInvestorShares || 0, results.raw.finalOptionPoolTotal || 0],
          type: "bar",
          marker: { 
            color: ["#38BDF8", "#818CF8", "rgba(56, 189, 248, 0.3)", "#1F2937"],
            line: { color: "transparent", width: 0 },
            cornerRadius: 4
          }
        }], {
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: { color: "#64748B", size: 10, family: "inherit" },
          margin: { t: 10, b: 25, l: 45, r: 10 },
          height: 140,
          xaxis: { gridcolor: "transparent", zeroline: false, tickfont: { weight: 600 } },
          yaxis: { gridcolor: "#1F2937", zeroline: false, gridwidth: 1, dtick: 5000000 }
        }, { displayModeBar: false });
      } catch (err) {}
    }

    if (win.d3 && d3Ref.current) {
      try {
        d3Ref.current.innerHTML = "";
        const width = d3Ref.current.clientWidth || 300;
        const svg = win.d3.select(d3Ref.current)
          .append("svg")
          .attr("width", width)
          .attr("height", 8)
          .style("border-radius", "4px")
          .style("overflow", "hidden");
        
        const parts = [
          { percentage: results.raw.founderPct || 0, color: "#38BDF8" },
          { percentage: results.raw.safePct || 0, color: "#818CF8" },
          { percentage: results.raw.investorPct || 0, color: "rgba(56, 189, 248, 0.4)" },
          { percentage: results.raw.poolPct || 0, color: "#1F2937" }
        ];
        
        let accumX = 0;
        parts.forEach((p) => {
          const pW = (p.percentage / 100) * width;
          if (pW > 0) {
            svg.append("rect")
              .attr("x", accumX)
              .attr("y", 0)
              .attr("width", pW)
              .attr("height", 8)
              .attr("fill", p.color);
            accumX += pW;
          }
        });
      } catch (err) {}
    }
  };

  if (!isMounted) return null;

  return (
    <div className="w-full h-screen bg-[#030712] flex overflow-hidden">
      
      {/* ─── MAIN STAGE (70%) ─── */}
      <main className="w-[70%] max-w-[70%] h-full flex flex-col overflow-hidden border-r border-[#1F2937]">
        
        <header className="px-10 py-8 flex justify-between items-end shrink-0 border-b border-[#1F2937] bg-[#030712]/80 backdrop-blur-xl z-10">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8] animate-pulse" />
              <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#38BDF8]">
                REAL_RAILS_SYS_72 // ACTIVE
              </span>
            </div>
            <h1 className="text-3xl font-light tracking-tight text-white">
              Venture Round Dilution Laboratory
            </h1>
          </div>
          <div className="flex items-center gap-4 bg-[#0B1117] border border-[#1F2937] rounded-full px-5 py-2 shadow-lg">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Network Status</span>
            <div className="h-4 w-[1px] bg-[#1F2937]" />
            <span className={`text-[11px] font-bold tracking-widest uppercase ${networkStatus === "OPTIMAL" ? "text-emerald-400" : "text-amber-400"}`}>
              {networkStatus}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-10 flex flex-col gap-8">
          
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            
            {/* Core Metrics */}
            <div className="bg-[#0B1117]/80 backdrop-blur-md border border-[#1F2937] rounded-2xl p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden group shrink-0">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#38BDF8] to-transparent opacity-50" />
              
              <div>
                <div className="flex justify-between items-start mb-6">
                  <h2 className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.15em]">// ALLOCATION MATRIX</h2>
                  <span className="text-[9px] font-mono text-slate-600 border border-[#1F2937] rounded px-2 py-0.5">TRACE_X1</span>
                </div>
                
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Founders Fully Diluted Retention</span>
                  <div className="flex items-end gap-3 mt-1">
                    <span className="text-5xl font-light text-white tracking-tighter leading-none">{results?.founderPct || "0.00"}%</span>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${results?.insightMetrics?.status === "OPTIMAL" ? "border-emerald-500/30 bg-emerald-500/10" : "border-amber-500/30 bg-amber-500/10"} mb-1`}>
                      <span className={`text-[10px] font-bold tracking-widest ${results?.insightMetrics?.status === "OPTIMAL" ? "text-emerald-400" : "text-amber-400"}`}>
                        {results?.insightMetrics?.varianceFromRegionalAverage} {results?.insightMetrics?.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8 shrink-0">
                  <div className="flex flex-col gap-1 group relative cursor-help">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      POST-ROUND VALUATION
                      <svg className="w-3 h-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </span>
                    <span className="text-xl font-medium text-white tracking-tight">${results?.postMoneyValuation || "0.00"}</span>
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-400 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                      The theoretical total value of the company immediately after the Series A capital is injected.
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 group relative cursor-help">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      POOL TOP-UP (UNITS)
                      <svg className="w-3 h-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </span>
                    <span className="text-xl font-medium text-[#38BDF8] tracking-tight">+{results?.poolTopUpRequired || "0"}</span>
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-400 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                      New shares created to hit the target Option Pool percentage, expanding dilution across existing stakeholders.
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#1F2937]/50 shrink-0">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em] block mb-4">CAPITAL STACK DISTRIBUTION</span>
                <div ref={d3Ref} className="w-full mb-5" />
                
                <div className="grid grid-cols-2 gap-y-3 gap-x-6 shrink-0">
                  <div className="flex justify-between items-center text-[11px] font-medium tracking-wide">
                    <span className="flex items-center gap-2 text-slate-400"><div className="w-2 h-2 rounded-full bg-[#38BDF8]" /> Founders</span>
                    <span className="text-white">{results?.founderPct}%</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-medium tracking-wide">
                    <span className="flex items-center gap-2 text-slate-400"><div className="w-2 h-2 rounded-full bg-[#818CF8]" /> SAFE Layer</span>
                    <span className="text-[#818CF8]">{results?.safePct}%</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-medium tracking-wide">
                    <span className="flex items-center gap-2 text-slate-400"><div className="w-2 h-2 rounded-full bg-cyan-500/40" /> Series A</span>
                    <span className="text-slate-300">{results?.investorPct}%</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] font-medium tracking-wide">
                    <span className="flex items-center gap-2 text-slate-400"><div className="w-2 h-2 rounded-full bg-[#1F2937]" /> Option Pool</span>
                    <span className="text-slate-500">{results?.poolPct}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Visualizations */}
            <div className="flex flex-col gap-6 shrink-0">
              <div className="bg-[#0B1117]/80 backdrop-blur-md border border-[#1F2937] rounded-2xl p-6 shadow-2xl flex-1 flex flex-col relative overflow-hidden shrink-0 min-h-[220px]">
                 <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-[#818CF8] to-transparent opacity-50" />
                <div className="flex justify-between items-center mb-2">
                  <h2 className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.15em]">// DILUTION DELTA</h2>
                </div>
                <div ref={plotlyRef} className="w-full flex-1 min-h-[140px]" />
              </div>

              <div className="bg-[#0B1117]/80 backdrop-blur-md border border-[#1F2937] rounded-2xl p-6 shadow-2xl flex-1 flex flex-col relative overflow-hidden shrink-0 min-h-[220px]">
                <div className="absolute top-0 left-0 w-[2px] h-full bg-gradient-to-b from-[#818CF8] to-transparent opacity-50" />
                <div className="flex justify-between items-center mb-2 pl-2">
                  <h2 className="text-[10px] font-bold uppercase text-slate-400 tracking-[0.15em]">// STRUCTURAL PROJECTIONS</h2>
                </div>
                <div ref={echartsRef} className="w-full flex-1 min-h-[180px]" />
              </div>
            </div>

          </div>

          {/* Ledger Table Section */}
          <div className="bg-[#0B1117]/80 backdrop-blur-md border border-[#1F2937] rounded-2xl p-8 shadow-2xl shrink-0 mt-2 relative">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[11px] font-bold uppercase text-slate-400 tracking-[0.15em]">// SEC EDGAR DISCLOSED INFLOWS</h2>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[#38BDF8] bg-[#38BDF8]/10 px-3 py-1 rounded-full border border-[#38BDF8]/20">REALTIME_STREAM</span>
            </div>
            
            <div className="flex flex-col gap-3 shrink-0 min-h-[150px]">
              <div className="grid grid-cols-12 px-4 pb-2 text-[10px] text-slate-500 font-bold uppercase tracking-widest border-b border-[#1F2937] mb-2 shrink-0">
                <div className="col-span-3">Filing ID</div>
                <div className="col-span-4">Sector Specification</div>
                <div className="col-span-2 text-center">Status</div>
                <div className="col-span-3 text-right">Volume / Benchmark</div>
              </div>

              {registryEntries.length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-10">
                  <div className="w-5 h-5 border-2 border-[#38BDF8] border-t-transparent rounded-full animate-spin mb-3"></div>
                  <span className="text-xs text-slate-500 font-medium tracking-widest uppercase animate-pulse">Awaiting Backend Telemetry...</span>
                </div>
              ) : (
                registryEntries.map((e, idx) => (
                  <div key={idx} className="grid grid-cols-12 items-center px-4 py-3 rounded-lg hover:bg-[#1F2937]/30 transition-colors group cursor-pointer border border-transparent hover:border-[#1F2937] shrink-0">
                    <div className="col-span-3 flex items-center gap-4 shrink-0">
                      <div className="w-8 h-8 rounded-lg bg-[#030712] border border-[#1F2937] flex items-center justify-center text-slate-400 font-bold text-xs shadow-inner group-hover:text-[#38BDF8] transition-colors shrink-0">
                        {e.id.charAt(6) || "X"}
                      </div>
                      <span className="text-slate-200 font-medium tracking-wide group-hover:text-white transition-colors truncate">{e.id}</span>
                    </div>

                    <div className="col-span-4 text-slate-400 text-sm font-light truncate pr-4">
                      {e.sector}
                    </div>

                    <div className="col-span-2 flex justify-center shrink-0">
                      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border ${e.status === "Active" ? "bg-amber-500/10 border-amber-500/20" : e.status === "Offline" ? "bg-red-500/10 border-red-500/20" : "bg-emerald-500/10 border-emerald-500/20"}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${e.status === "Active" ? "bg-amber-400" : e.status === "Offline" ? "bg-red-500" : "bg-emerald-400"}`} />
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${e.status === "Active" ? "text-amber-400" : e.status === "Offline" ? "text-red-500" : "text-emerald-400"}`}>{e.status}</span>
                      </div>
                    </div>

                    <div className="col-span-3 flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-slate-200 font-medium tracking-tight truncate w-full text-right">${e.volume.toLocaleString()}</span>
                      <div className="w-24 max-w-full bg-[#030712] h-1.5 rounded-full overflow-hidden shadow-inner">
                        <div className="bg-[#38BDF8] h-full rounded-full" style={{ width: `${e.take_rate * 3}%` }} />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </main>

      {/* ─── INTELLIGENCE CONTROL SIDEBAR (30%) ─── */}
      <aside className="w-[30%] max-w-[30%] h-full bg-[#080C13] flex flex-col border-l border-[#1F2937] shadow-2xl relative z-20 shrink-0">
        
        {/* Sticky Header */}
        <div className="p-8 border-b border-[#1F2937] bg-[#080C13]/90 backdrop-blur-md sticky top-0 z-30 shrink-0">
          <span className="text-[10px] font-bold uppercase text-[#38BDF8] tracking-[0.15em] mb-2 block">System Protocol Engine</span>
          <h2 className="text-2xl font-light text-white tracking-tight leading-tight">Capital Formation Simulator</h2>
        </div>

        {/* Scrollable Controls */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8 flex flex-col gap-10">
          
          <div className="flex flex-col gap-6">
            {/* Section B: Why This Matters */}
            <div className="flex flex-col gap-2 shrink-0">
              <span className="text-[10px] font-bold uppercase text-[#38BDF8] tracking-[0.15em]">// WHY THIS MATTERS</span>
              <p className="text-sm text-slate-400 font-light leading-relaxed bg-[#030712] p-4 rounded-xl border border-[#1F2937] shadow-inner">
                Dilution modeling provides critical mathematical clarity for capital allocators and founders mapping pricing expansions. This interface acts as an isolated sandbox for calculation modeling without assuming legal outcomes.
              </p>
            </div>

            {/* Section C: Who Controls the Rail */}
            <div className="flex flex-col gap-2 shrink-0">
              <span className="text-[10px] font-bold uppercase text-[#818CF8] tracking-[0.15em]">// WHO CONTROLS THE RAIL</span>
              <div className="bg-gradient-to-br from-[#1F2937]/30 to-[#030712] p-4 rounded-xl border border-[#1F2937] relative overflow-hidden group">
                <div className="absolute -right-4 -top-4 w-16 h-16 bg-[#818CF8]/10 rounded-full blur-xl group-hover:bg-[#818CF8]/20 transition-colors" />
                <h3 className="text-sm font-medium text-slate-200 mb-1">State & Federal Securities Frameworks</h3>
                <p className="text-xs text-slate-400 font-light leading-relaxed">
                  Equity pricing parameters are ultimately governed by state incorporation laws (e.g., Delaware Chancery) and federal exemption matrices filed under SEC Regulation D.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 shrink-0">
            <span className="text-[10px] font-bold uppercase text-[#38BDF8] tracking-[0.15em] border-b border-[#1F2937] pb-3 shrink-0">// INPUT FILTER LAYER</span>
            
            <div className="flex flex-col gap-5 shrink-0">
              {/* Tooltip Wrapper */}
              <div className="flex flex-col gap-2 relative group shrink-0">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex justify-between items-center cursor-help">
                  Series A Investment ($)
                  <svg className="w-3.5 h-3.5 text-slate-600 hover:text-[#38BDF8] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </label>
                <div className="absolute right-0 bottom-full mb-2 w-56 p-3 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-300 rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-50 shadow-2xl translate-y-2 group-hover:translate-y-0">
                  Total new capital being injected into the company by the lead and syndicate investors during this priced round.
                </div>
                <div className="relative shrink-0">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-medium">$</span>
                  <input type="number" value={calculatorInput.new_investment_amount} onChange={(e) => setCalculatorInput({...calculatorInput, new_investment_amount: parseFloat(e.target.value) || 0})} 
                    className="w-full bg-[#030712] border border-[#1F2937] text-white text-sm font-medium rounded-xl pl-8 pr-4 py-3.5 focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]/30 transition-all shadow-inner [&:-webkit-autofill]:[-webkit-text-fill-color:#FFF] [&:-webkit-autofill]:shadow-[0_0_0px_1000px_#030712_inset]" />
                </div>
              </div>

              {/* Tooltip Wrapper */}
              <div className="flex flex-col gap-2 relative group shrink-0">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex justify-between items-center cursor-help">
                  Pre-Money Valuation ($)
                  <svg className="w-3.5 h-3.5 text-slate-600 hover:text-[#38BDF8] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </label>
                <div className="absolute right-0 bottom-full mb-2 w-56 p-3 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-300 rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-50 shadow-2xl translate-y-2 group-hover:translate-y-0">
                  Agreed value of the company *before* the new capital and conversion of SAFE notes are applied. Dictates the per-share price.
                </div>
                <div className="relative shrink-0">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-medium">$</span>
                  <input type="number" value={calculatorInput.pre_money_valuation} onChange={(e) => setCalculatorInput({...calculatorInput, pre_money_valuation: parseFloat(e.target.value) || 0})} 
                    className="w-full bg-[#030712] border border-[#1F2937] text-white text-sm font-medium rounded-xl pl-8 pr-4 py-3.5 focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]/30 transition-all shadow-inner [&:-webkit-autofill]:[-webkit-text-fill-color:#FFF] [&:-webkit-autofill]:shadow-[0_0_0px_1000px_#030712_inset]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 shrink-0">
                {/* Tooltip Wrapper */}
                <div className="flex flex-col gap-2 relative group shrink-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate cursor-help">SAFE Raised</label>
                  <div className="absolute left-0 bottom-full mb-2 w-48 p-2 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-300 rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-50 shadow-2xl">
                    Total unpriced capital raised prior to this round.
                  </div>
                  <input type="number" value={calculatorInput.safe_raised} onChange={(e) => setCalculatorInput({...calculatorInput, safe_raised: parseFloat(e.target.value) || 0})} 
                    className="w-full bg-[#030712] border border-[#1F2937] text-white text-sm font-medium rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]/30 transition-all shadow-inner" />
                </div>
                
                {/* Tooltip Wrapper */}
                <div className="flex flex-col gap-2 relative group shrink-0">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate cursor-help">Valuation Cap</label>
                  <div className="absolute right-0 bottom-full mb-2 w-48 p-2 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-300 rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-50 shadow-2xl">
                    Maximum valuation at which early SAFE investors will convert.
                  </div>
                  <input type="number" value={calculatorInput.safe_valuation_cap} onChange={(e) => setCalculatorInput({...calculatorInput, safe_valuation_cap: parseFloat(e.target.value) || 0})} 
                    className="w-full bg-[#030712] border border-[#1F2937] text-white text-sm font-medium rounded-xl px-4 py-3.5 focus:outline-none focus:border-[#38BDF8] focus:ring-1 focus:ring-[#38BDF8]/30 transition-all shadow-inner" />
                </div>
              </div>

              {/* Tooltip Wrapper */}
              <div className="flex flex-col gap-4 bg-[#030712] border border-[#1F2937] rounded-xl p-5 mt-2 relative group shrink-0">
                <div className="absolute right-0 bottom-full mb-2 w-56 p-3 bg-[#030712] border border-[#1F2937] text-[10px] text-slate-300 rounded-lg opacity-0 group-hover:opacity-100 transition-all pointer-events-none z-50 shadow-2xl translate-y-2 group-hover:translate-y-0">
                  The % of the fully-diluted post-round cap table reserved for future employee grants. Usually 10-20%.
                </div>
                <div className="flex justify-between items-center shrink-0 cursor-help">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Option Pool Reserve</span>
                  <div className="bg-[#38BDF8]/10 text-[#38BDF8] px-3 py-1 rounded-md text-xs font-bold border border-[#38BDF8]/20">{calculatorInput.post_round_option_pool_pct}%</div>
                </div>
                <input type="range" min="5" max="30" value={calculatorInput.post_round_option_pool_pct} onChange={(e) => setCalculatorInput({...calculatorInput, post_round_option_pool_pct: parseInt(e.target.value)})} 
                  className="premium-slider mt-2 shrink-0" />
              </div>
            </div>
          </div>

        </div>

        {/* Section E: Exporters */}
        <div className="p-8 border-t border-[#1F2937] bg-[#080C13] flex flex-col gap-3 shrink-0">
          <button onClick={() => {}} className="w-full bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/30 text-[11px] font-bold tracking-[0.15em] uppercase py-4 rounded-xl transition-all active:scale-[0.98]">
            Download Manifest (.CSV)
          </button>
          <button onClick={() => {}} className="w-full bg-[#030712] hover:bg-[#1F2937]/50 text-slate-400 hover:text-white border border-[#1F2937] text-[11px] font-bold tracking-[0.15em] uppercase py-4 rounded-xl transition-all active:scale-[0.98]">
            Export Assumptions (.JSON)
          </button>
        </div>
      </aside>

    </div>
  );
}