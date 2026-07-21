"use client";

import { useEffect, useRef } from "react";
import * as d3 from "d3";
import ReactECharts from "echarts-for-react";
import dynamic from "next/dynamic";

// Dynamically import Plotly to prevent Next.js Server-Side Rendering errors
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

export const CapitalStackRibbon = ({ results }: { results: any }) => {
  const d3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!d3Ref.current || !results?.raw) return;
    d3Ref.current.innerHTML = "";
    const width = d3Ref.current.clientWidth || 300;
    
    const svg = d3.select(d3Ref.current)
      .append("svg").attr("width", width).attr("height", 8)
      .style("border-radius", "4px").style("overflow", "hidden");
    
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
        svg.append("rect").attr("x", accumX).attr("y", 0).attr("width", pW).attr("height", 8).attr("fill", p.color);
        accumX += pW;
      }
    });
  }, [results]);

  return <div ref={d3Ref} className="w-full mb-5" />;
};

export const DistributionBarChart = ({ results }: { results: any }) => {
  if (!results?.raw) return null;
  return (
    <div className="w-full h-full min-h-[140px] relative">
      <Plot
        data={[{
          x: ["Founders", "SAFE Notes", "Series A", "Option Pool"],
          y: [results.raw.founderShares || 0, results.raw.safeSharesIssued || 0, results.raw.newInvestorShares || 0, results.raw.finalOptionPoolTotal || 0],
          type: "bar",
          marker: { color: ["#38BDF8", "#818CF8", "rgba(56, 189, 248, 0.3)", "#1F2937"] }
        }]}
        layout={{
          paper_bgcolor: "rgba(0,0,0,0)",
          plot_bgcolor: "rgba(0,0,0,0)",
          font: { color: "#64748B", size: 10, family: "inherit" },
          margin: { t: 10, b: 25, l: 45, r: 10 },
          xaxis: { gridcolor: "transparent", zeroline: false },
          yaxis: { gridcolor: "#1F2937", zeroline: false, gridwidth: 1 },
          autosize: true
        }}
        config={{ displayModeBar: false, responsive: true }}
        style={{ width: "100%", height: "100%", position: "absolute" }}
      />
    </div>
  );
};

export const StructuralRadarChart = ({ results }: { results: any }) => {
  if (!results?.raw) return null;
  const option = {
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
      name: { textStyle: { color: "#64748B", fontSize: 10, fontWeight: 600 } }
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
  };
  return <ReactECharts option={option} style={{ height: "100%", width: "100%" }} />;
};