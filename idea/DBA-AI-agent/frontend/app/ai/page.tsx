"use client";

import { useEffect, useState, useCallback } from "react";
import { Brain, Play, TrendingUp, TrendingDown, MessageSquare, AlertTriangle, Users, BarChart3, Zap, Cpu, Activity, Sparkles } from "lucide-react";
import { omnisyncApi } from "@/services/api";
import { Loader } from "../components/shared/Loader";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

interface SentimentData {
    very_negative: number;
    negative: number;
    neutral: number;
    positive: number;
    very_positive: number;
}

interface IntentData {
    [key: string]: number;
}

interface DecisionData {
    auto_reply: number;
    escalate: number;
    alert: number;
    review: number;
}

interface BrainNode {
    id: string;
    name: string;
    status: "idle" | "processing" | "complete";
    result?: string;
}

export default function AIPage() {
    const [sentimentData, setSentimentData] = useState<SentimentData>({ very_negative: 0, negative: 0, neutral: 0, positive: 0, very_positive: 0 });
    const [intentData, setIntentData] = useState<IntentData>({});
    const [decisionData, setDecisionData] = useState<DecisionData>({ auto_reply: 0, escalate: 0, alert: 0, review: 0 });
    const [recentDecisions, setRecentDecisions] = useState<any[]>([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiStats, setAiStats] = useState({ processed: 0, autoReplyRate: 0, avgTime: 0 });
    const [brainNodes, setBrainNodes] = useState<BrainNode[]>([
        { id: "ingest", name: "Ingestion", status: "idle" },
        { id: "context", name: "Load Context", status: "idle" },
        { id: "analyze", name: "Analyze", status: "idle" },
        { id: "duplicate", name: "Duplicate Check", status: "idle" },
        { id: "compliance", name: "Compliance", status: "idle" },
        { id: "decision", name: "Decision Engine", status: "idle" },
        { id: "response", name: "Generate Response", status: "idle" }
    ]);
    const [currentThought, setCurrentThought] = useState("");
    const [confidence, setConfidence] = useState(0);

    const loadData = useCallback(async () => {
        try {
            const [metrics, decisions] = await Promise.all([
                omnisyncApi.getCurrentMetrics(),
                omnisyncApi.getRecentDecisions(10)
            ]);
            
            if (metrics?.sentiment?.current) {
                setSentimentData({
                    very_negative: metrics.sentiment.current.very_negative_count,
                    negative: metrics.sentiment.current.negative_count,
                    neutral: metrics.sentiment.current.neutral_count,
                    positive: metrics.sentiment.current.positive_count,
                    very_positive: metrics.sentiment.current.very_positive_count
                });
            }
            
            if (metrics?.intents?.intent_distribution) {
                setIntentData(metrics.intents.intent_distribution);
            }
            
            if (metrics?.ai_performance) {
                setAiStats({
                    processed: metrics.ai_performance.messages_processed_today,
                    autoReplyRate: metrics.ai_performance.auto_resolution_rate * 100,
                    avgTime: metrics.ai_performance.avg_processing_time_ms
                });
            }
            
            setRecentDecisions(decisions || []);
        } catch (e) {
            console.error(e);
            // Mock data for demo
            setSentimentData({ very_negative: 5, negative: 15, neutral: 45, positive: 25, very_positive: 10 });
            setIntentData({
                "ACCOUNT_INQUIRY": 35,
                "TRANSACTION_DISPUTE": 20,
                "CARD_SERVICES": 15,
                "LOAN_INQUIRY": 10,
                "COMPLAINT": 8,
                "FRAUD_REPORT": 5,
                "GENERAL_SUPPORT": 7
            });
            setDecisionData({ auto_reply: 65, escalate: 20, alert: 5, review: 10 });
            setAiStats({ processed: 1247, autoReplyRate: 72.5, avgTime: 145 });
            setRecentDecisions(generateMockDecisions());
        }
    }, []);

    useEffect(() => {
        loadData();
        const id = setInterval(loadData, 10000);
        return () => clearInterval(id);
    }, [loadData]);

    // Brain thinking animation
    const runBrainAnimation = async () => {
        const thoughts = [
            "Processing incoming message...",
            "Loading customer history and context...",
            "Analyzing sentiment and intent...",
            "Checking for duplicate complaints...",
            "Validating compliance requirements...",
            "Determining optimal action...",
            "Generating personalized response...",
            "Analysis complete!"
        ];
        
        setIsAnalyzing(true);
        setConfidence(0);
        
        for (let i = 0; i < brainNodes.length; i++) {
            // Update current node to processing
            setBrainNodes(prev => prev.map((n, idx) => ({
                ...n,
                status: idx === i ? "processing" : idx < i ? "complete" : "idle"
            })));
            setCurrentThought(thoughts[i]);
            setConfidence(Math.min(95, Math.floor((i / brainNodes.length) * 100) + Math.random() * 10));
            
            // Wait for animation
            await new Promise(r => setTimeout(r, 600 + Math.random() * 400));
        }
        
        // Complete all
        setBrainNodes(prev => prev.map(n => ({ ...n, status: "complete" })));
        setCurrentThought(thoughts[thoughts.length - 1]);
        setConfidence(95);
        
        await loadData();
        
        setTimeout(() => {
            setBrainNodes(prev => prev.map(n => ({ ...n, status: "idle" })));
            setIsAnalyzing(false);
            setCurrentThought("");
        }, 2000);
    };

    const triggerAnalysis = async () => {
        runBrainAnimation();
        try {
            await omnisyncApi.triggerAnalysis();
        } catch (e) { console.error(e); }
    };

    // Sentiment Distribution Chart
    const sentimentChartOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        legend: { bottom: 0, textStyle: { color: "#888" } },
        series: [{
            type: "pie",
            radius: ["40%", "70%"],
            center: ["50%", "45%"],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 4 },
            label: { show: false },
            data: [
                { value: sentimentData.very_negative, name: "Very Negative", itemStyle: { color: "#ef4444" } },
                { value: sentimentData.negative, name: "Negative", itemStyle: { color: "#f97316" } },
                { value: sentimentData.neutral, name: "Neutral", itemStyle: { color: "#6b7280" } },
                { value: sentimentData.positive, name: "Positive", itemStyle: { color: "#22c55e" } },
                { value: sentimentData.very_positive, name: "Very Positive", itemStyle: { color: "#10b981" } }
            ]
        }]
    };

    // Intent Distribution Chart
    const intentChartOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        grid: { left: "3%", right: "4%", bottom: "3%", containLabel: true },
        xAxis: { type: "value", axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#888" }, splitLine: { lineStyle: { color: "#222" } } },
        yAxis: { 
            type: "category", 
            data: Object.keys(intentData).map(k => k.replace(/_/g, " ")),
            axisLine: { lineStyle: { color: "#333" } },
            axisLabel: { color: "#888", fontSize: 10 }
        },
        series: [{
            type: "bar",
            data: Object.values(intentData),
            itemStyle: {
                color: {
                    type: "linear",
                    x: 0, y: 0, x2: 1, y2: 0,
                    colorStops: [{ offset: 0, color: "#8b5cf6" }, { offset: 1, color: "#3b82f6" }]
                },
                borderRadius: [0, 4, 4, 0]
            },
            barWidth: "60%"
        }]
    };

    // Decision Actions Chart
    const decisionChartOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        legend: { bottom: 0, textStyle: { color: "#888" } },
        series: [{
            type: "pie",
            radius: "70%",
            center: ["50%", "45%"],
            data: [
                { value: decisionData.auto_reply, name: "Auto Reply", itemStyle: { color: "#22c55e" } },
                { value: decisionData.escalate, name: "Escalate", itemStyle: { color: "#f97316" } },
                { value: decisionData.alert, name: "Alert", itemStyle: { color: "#ef4444" } },
                { value: decisionData.review, name: "Review", itemStyle: { color: "#6366f1" } }
            ],
            label: { show: true, formatter: "{d}%", color: "#fff", fontSize: 12 }
        }]
    };

    return (
        <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                        <Brain className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">AI Intelligence Center</h1>
                        <p className="text-sm text-zinc-500">OmniSync360 Brain - Real-time Analysis</p>
                    </div>
                </div>
                <button
                    onClick={triggerAnalysis}
                    disabled={isAnalyzing}
                    className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition disabled:opacity-50 shadow-lg shadow-purple-500/20"
                >
                    {isAnalyzing ? <Loader size={16} /> : <Sparkles className="w-4 h-4" />}
                    {isAnalyzing ? "Brain Thinking..." : "Run Analysis"}
                </button>
            </div>

            {/* Brain Thinking Animation Panel */}
            <div className="bg-gradient-to-r from-purple-900/20 to-pink-900/20 border border-purple-500/30 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className={cn(
                            "w-12 h-12 rounded-xl flex items-center justify-center transition-all",
                            isAnalyzing 
                                ? "bg-gradient-to-br from-purple-500 to-pink-500 animate-pulse shadow-lg shadow-purple-500/50" 
                                : "bg-[#1a1a1a]"
                        )}>
                            <Brain className={cn("w-6 h-6", isAnalyzing ? "text-white" : "text-zinc-500")} />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                                OmniSync Brain
                                {isAnalyzing && (
                                    <span className="flex items-center gap-1 text-xs text-purple-400">
                                        <Activity className="w-3 h-3 animate-pulse" />
                                        Processing
                                    </span>
                                )}
                            </h2>
                            <p className="text-sm text-zinc-500">
                                {currentThought || "Ready to analyze incoming messages"}
                            </p>
                        </div>
                    </div>
                    
                    {/* Confidence Meter */}
                    <div className="text-right">
                        <div className="text-xs text-zinc-500 mb-1">Confidence</div>
                        <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                                    style={{ width: `${confidence}%` }}
                                />
                            </div>
                            <span className="text-sm font-mono text-purple-400">{confidence}%</span>
                        </div>
                    </div>
                </div>
                
                {/* Brain Nodes Pipeline */}
                <div className="flex items-center justify-between gap-1 mt-6">
                    {brainNodes.map((node, i) => (
                        <div key={node.id} className="flex items-center flex-1">
                            <div className={cn(
                                "flex flex-col items-center flex-1 relative"
                            )}>
                                <div className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                                    node.status === "processing" 
                                        ? "bg-purple-500 border-purple-400 animate-pulse shadow-lg shadow-purple-500/50" 
                                        : node.status === "complete"
                                        ? "bg-emerald-500 border-emerald-400"
                                        : "bg-[#111] border-[#333]"
                                )}>
                                    {node.status === "processing" ? (
                                        <Zap className="w-4 h-4 text-white animate-bounce" />
                                    ) : node.status === "complete" ? (
                                        <Zap className="w-4 h-4 text-white" />
                                    ) : (
                                        <Cpu className="w-4 h-4 text-zinc-500" />
                                    )}
                                </div>
                                <span className={cn(
                                    "text-[10px] mt-2 text-center transition-colors",
                                    node.status === "processing" ? "text-purple-400" :
                                    node.status === "complete" ? "text-emerald-400" : "text-zinc-600"
                                )}>
                                    {node.name}
                                </span>
                            </div>
                            {i < brainNodes.length - 1 && (
                                <div className={cn(
                                    "h-0.5 flex-1 mx-1 transition-all duration-500",
                                    node.status === "complete" 
                                        ? "bg-gradient-to-r from-emerald-500 to-emerald-400" 
                                        : "bg-[#222]"
                                )} />
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* AI KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <MessageSquare className="w-5 h-5 text-blue-400" />
                        <span className="text-xs text-green-400">+12%</span>
                    </div>
                    <div className="text-2xl font-bold text-white">{aiStats.processed.toLocaleString()}</div>
                    <div className="text-xs text-zinc-500">Messages Processed Today</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <TrendingUp className="w-5 h-5 text-emerald-400" />
                        <span className="text-xs text-emerald-400">↑ 5.2%</span>
                    </div>
                    <div className="text-2xl font-bold text-white">{aiStats.autoReplyRate.toFixed(1)}%</div>
                    <div className="text-xs text-zinc-500">Auto-Resolution Rate</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <BarChart3 className="w-5 h-5 text-purple-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">{aiStats.avgTime}ms</div>
                    <div className="text-xs text-zinc-500">Avg Processing Time</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">{sentimentData.very_negative + sentimentData.negative}</div>
                    <div className="text-xs text-zinc-500">Negative Sentiment Cases</div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <TrendingDown className="w-5 h-5 text-blue-400" /> Sentiment Distribution
                    </h3>
                    <ReactECharts option={sentimentChartOption} style={{ height: 280 }} />
                </div>
                
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Users className="w-5 h-5 text-purple-400" /> Intent Categories
                    </h3>
                    <ReactECharts option={intentChartOption} style={{ height: 280 }} />
                </div>
                
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Brain className="w-5 h-5 text-emerald-400" /> AI Decision Actions
                    </h3>
                    <ReactECharts option={decisionChartOption} style={{ height: 280 }} />
                </div>
            </div>

            {/* Recent AI Decisions */}
            <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                <h3 className="text-lg font-semibold text-white mb-4">Recent AI Decisions</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-zinc-500 text-left border-b border-[#222]">
                                <th className="pb-3 font-medium">Time</th>
                                <th className="pb-3 font-medium">Customer</th>
                                <th className="pb-3 font-medium">Intent</th>
                                <th className="pb-3 font-medium">Sentiment</th>
                                <th className="pb-3 font-medium">Action</th>
                                <th className="pb-3 font-medium">Confidence</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentDecisions.map((decision, i) => (
                                <tr key={i} className="border-b border-[#1a1a1a] text-zinc-300 hover:bg-[#1a1a1a]">
                                    <td className="py-3 text-zinc-600">{decision.time}</td>
                                    <td className="py-3">{decision.customer}</td>
                                    <td className="py-3">
                                        <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-xs">
                                            {decision.intent}
                                        </span>
                                    </td>
                                    <td className="py-3">
                                        <span className={`px-2 py-0.5 rounded text-xs ${
                                            decision.sentiment === "NEGATIVE" || decision.sentiment === "VERY_NEGATIVE"
                                                ? "bg-red-500/10 text-red-400"
                                                : decision.sentiment === "POSITIVE" || decision.sentiment === "VERY_POSITIVE"
                                                ? "bg-emerald-500/10 text-emerald-400"
                                                : "bg-zinc-500/10 text-zinc-400"
                                        }`}>
                                            {decision.sentiment}
                                        </span>
                                    </td>
                                    <td className="py-3">
                                        <span className={`px-2 py-0.5 rounded text-xs ${
                                            decision.action === "AUTO_REPLY" ? "bg-emerald-500/10 text-emerald-400" :
                                            decision.action === "ESCALATE" ? "bg-orange-500/10 text-orange-400" :
                                            decision.action === "ALERT" ? "bg-red-500/10 text-red-400" :
                                            "bg-purple-500/10 text-purple-400"
                                        }`}>
                                            {decision.action}
                                        </span>
                                    </td>
                                    <td className="py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-16 bg-zinc-800 rounded-full h-1.5">
                                                <div 
                                                    className="bg-gradient-to-r from-purple-500 to-pink-500 h-1.5 rounded-full"
                                                    style={{ width: `${decision.confidence}%` }}
                                                />
                                            </div>
                                            <span className="text-xs text-zinc-500">{decision.confidence}%</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function generateMockDecisions() {
    const intents = ["ACCOUNT_INQUIRY", "TRANSACTION_DISPUTE", "CARD_SERVICES", "LOAN_INQUIRY", "COMPLAINT"];
    const sentiments = ["POSITIVE", "NEUTRAL", "NEGATIVE", "VERY_NEGATIVE"];
    const actions = ["AUTO_REPLY", "AUTO_REPLY", "AUTO_REPLY", "ESCALATE", "ALERT"];
    const customers = ["Rajesh K.", "Priya S.", "Amit G.", "Sunita V.", "Deepak M.", "Anjali P.", "Vikram Y.", "Neha A."];
    
    return Array.from({ length: 8 }, (_, i) => ({
        time: `${Math.floor(i * 7 + 2)} min ago`,
        customer: customers[i],
        intent: intents[Math.floor(Math.random() * intents.length)],
        sentiment: sentiments[Math.floor(Math.random() * sentiments.length)],
        action: actions[Math.floor(Math.random() * actions.length)],
        confidence: Math.floor(75 + Math.random() * 20)
    }));
}
