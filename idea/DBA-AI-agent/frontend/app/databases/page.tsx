"use client";

import { useEffect, useState, useRef } from "react";
import { 
    Target, Bot, Headphones, AlertTriangle, Clock,
    TrendingUp, CheckCircle2, XCircle, ArrowRight,
    Zap, Brain, RefreshCw, Filter
} from "lucide-react";
import ReactECharts from "echarts-for-react";
import { cn } from "@/lib/utils";

// Decision types and their configurations
const DECISION_TYPES = {
    AUTO_REPLY: { 
        color: "text-emerald-400", 
        bg: "bg-emerald-500/10", 
        border: "border-emerald-500/30",
        icon: Bot,
        label: "Auto Reply"
    },
    ESCALATE_TO_AGENT: { 
        color: "text-orange-400", 
        bg: "bg-orange-500/10", 
        border: "border-orange-500/30",
        icon: Headphones,
        label: "Escalate"
    },
    HIGH_PRIORITY_ALERT: { 
        color: "text-red-400", 
        bg: "bg-red-500/10", 
        border: "border-red-500/30",
        icon: AlertTriangle,
        label: "Alert"
    },
    QUEUE_FOR_REVIEW: { 
        color: "text-blue-400", 
        bg: "bg-blue-500/10", 
        border: "border-blue-500/30",
        icon: Clock,
        label: "Review Queue"
    },
    ROUTE_TO_SPECIALIST: { 
        color: "text-purple-400", 
        bg: "bg-purple-500/10", 
        border: "border-purple-500/30",
        icon: Target,
        label: "Specialist"
    }
};

interface Decision {
    id: string;
    timestamp: Date;
    customer_name: string;
    customer_id: string;
    channel: string;
    message_preview: string;
    intent: string;
    sentiment: string;
    sentiment_score: number;
    action: keyof typeof DECISION_TYPES;
    confidence: number;
    reasoning: string;
    processing_time_ms: number;
}

// Generate mock decisions
function generateMockDecision(): Decision {
    const actions = Object.keys(DECISION_TYPES) as (keyof typeof DECISION_TYPES)[];
    const weights = [50, 25, 10, 10, 5]; // Weighted towards auto-reply
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    let actionIndex = 0;
    for (let i = 0; i < weights.length; i++) {
        random -= weights[i];
        if (random <= 0) {
            actionIndex = i;
            break;
        }
    }
    
    const action = actions[actionIndex];
    const names = ["Rajesh K.", "Priya S.", "Amit G.", "Sunita V.", "Deepak M.", "Anjali P.", "Vikram Y."];
    const messages = [
        "What is my account balance?",
        "मेरा ATM कार्ड ब्लॉक हो गया है",
        "Unauthorized transaction of ₹5000!",
        "Need to update my mobile number",
        "Credit card payment not reflecting",
        "Loan EMI deduction query",
        "हम लोन के बारे में जानना चाहते हैं"
    ];
    const intents = ["ACCOUNT_INQUIRY", "CARD_SERVICES", "FRAUD_REPORT", "KYC_UPDATE", "PAYMENT_ISSUE", "LOAN_INQUIRY"];
    const sentiments = ["POSITIVE", "NEUTRAL", "NEGATIVE", "VERY_NEGATIVE"];
    const sentiment = action === "AUTO_REPLY" ? 
        (Math.random() > 0.3 ? "NEUTRAL" : "POSITIVE") :
        action === "HIGH_PRIORITY_ALERT" ? "VERY_NEGATIVE" : sentiments[Math.floor(Math.random() * sentiments.length)];
    
    return {
        id: `DEC-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        timestamp: new Date(),
        customer_name: names[Math.floor(Math.random() * names.length)],
        customer_id: `CUST-${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`,
        channel: ["APP_CHAT", "WHATSAPP", "EMAIL", "VOICE_CALL"][Math.floor(Math.random() * 4)],
        message_preview: messages[Math.floor(Math.random() * messages.length)],
        intent: intents[Math.floor(Math.random() * intents.length)],
        sentiment,
        sentiment_score: sentiment === "VERY_NEGATIVE" ? -0.8 : sentiment === "NEGATIVE" ? -0.4 : sentiment === "POSITIVE" ? 0.6 : 0.1,
        action,
        confidence: 0.7 + Math.random() * 0.28,
        reasoning: action === "AUTO_REPLY" ? "Simple query, high confidence response available" :
            action === "ESCALATE_TO_AGENT" ? "Complex issue requiring human judgment" :
            action === "HIGH_PRIORITY_ALERT" ? "Angry customer, potential fraud, VIP account" :
            "Routing to appropriate specialist queue",
        processing_time_ms: Math.floor(50 + Math.random() * 200)
    };
}

export default function DecisionEnginePage() {
    const [decisions, setDecisions] = useState<Decision[]>([]);
    const [stats, setStats] = useState({
        total: 0,
        autoReply: 0,
        escalated: 0,
        alerts: 0,
        avgConfidence: 0,
        avgProcessingTime: 0
    });
    const [isLive, setIsLive] = useState(true);
    const [filter, setFilter] = useState<string>("ALL");
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Generate initial decisions
    useEffect(() => {
        const initial = Array.from({ length: 20 }, () => {
            const d = generateMockDecision();
            d.timestamp = new Date(Date.now() - Math.random() * 600000);
            return d;
        }).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setDecisions(initial);
        updateStats(initial);
    }, []);

    // Live decision simulation - OPTIMIZED
    useEffect(() => {
        if (!isLive) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return;
        }

        intervalRef.current = setInterval(() => {
            setDecisions(prev => {
                const newDecision = generateMockDecision();
                return [newDecision, ...prev.slice(0, 29)]; // Reduced to 30 items
            });
        }, 4000); // Fixed 4 second interval

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isLive]);

    // Separate stats update - less frequent
    useEffect(() => {
        updateStats(decisions);
    }, [decisions.length]);

    const updateStats = (decisions: Decision[]) => {
        if (decisions.length === 0) return;
        const total = decisions.length;
        const autoReply = decisions.filter(d => d.action === "AUTO_REPLY").length;
        const escalated = decisions.filter(d => d.action === "ESCALATE_TO_AGENT").length;
        const alerts = decisions.filter(d => d.action === "HIGH_PRIORITY_ALERT").length;
        const avgConfidence = decisions.reduce((a, d) => a + d.confidence, 0) / total;
        const avgProcessingTime = decisions.reduce((a, d) => a + d.processing_time_ms, 0) / total;
        setStats({ total, autoReply, escalated, alerts, avgConfidence, avgProcessingTime });
    };

    const filteredDecisions = filter === "ALL" ? decisions : decisions.filter(d => d.action === filter);

    // Decision distribution chart
    const distributionOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
        series: [{
            type: "pie",
            radius: ["50%", "75%"],
            center: ["50%", "50%"],
            data: [
                { value: stats.autoReply, name: "Auto Reply", itemStyle: { color: "#22c55e" } },
                { value: stats.escalated, name: "Escalate", itemStyle: { color: "#f97316" } },
                { value: stats.alerts, name: "Alert", itemStyle: { color: "#ef4444" } },
                { value: stats.total - stats.autoReply - stats.escalated - stats.alerts, name: "Other", itemStyle: { color: "#6366f1" } }
            ],
            label: { show: false },
            itemStyle: { borderRadius: 4 }
        }]
    };

    return (
        <div className="p-6 space-y-6 max-w-[1800px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                        <Target className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                            Decision Engine
                            {isLive && <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>}
                        </h1>
                        <p className="text-sm text-zinc-500">Real-time AI routing decisions</p>
                    </div>
                </div>
                <button
                    onClick={() => setIsLive(!isLive)}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition",
                        isLive ? "bg-emerald-600 text-white" : "bg-zinc-800 text-zinc-300"
                    )}
                >
                    {isLive ? <Zap className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
                    {isLive ? "Live" : "Paused"}
                </button>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-6 gap-4">
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="text-xs text-zinc-500 mb-1">Total Decisions</div>
                    <div className="text-2xl font-bold text-white">{stats.total}</div>
                </div>
                <div className="bg-[#111] border border-emerald-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-1 text-xs text-emerald-400 mb-1">
                        <Bot className="w-3 h-3" /> Auto Reply
                    </div>
                    <div className="text-2xl font-bold text-emerald-400">{stats.autoReply}</div>
                    <div className="text-xs text-zinc-500">{((stats.autoReply / stats.total) * 100).toFixed(0)}%</div>
                </div>
                <div className="bg-[#111] border border-orange-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-1 text-xs text-orange-400 mb-1">
                        <Headphones className="w-3 h-3" /> Escalated
                    </div>
                    <div className="text-2xl font-bold text-orange-400">{stats.escalated}</div>
                    <div className="text-xs text-zinc-500">{((stats.escalated / stats.total) * 100).toFixed(0)}%</div>
                </div>
                <div className="bg-[#111] border border-red-500/30 rounded-xl p-4">
                    <div className="flex items-center gap-1 text-xs text-red-400 mb-1">
                        <AlertTriangle className="w-3 h-3" /> Alerts
                    </div>
                    <div className="text-2xl font-bold text-red-400">{stats.alerts}</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="text-xs text-zinc-500 mb-1">Avg Confidence</div>
                    <div className="text-2xl font-bold text-violet-400">{(stats.avgConfidence * 100).toFixed(0)}%</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="text-xs text-zinc-500 mb-1">Avg Processing</div>
                    <div className="text-2xl font-bold text-blue-400">{stats.avgProcessingTime.toFixed(0)}ms</div>
                </div>
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* Distribution Chart */}
                <div className="col-span-4 bg-[#111] border border-[#222] rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-zinc-300 mb-2">Decision Distribution</h3>
                    <ReactECharts option={distributionOption} style={{ height: 200 }} />
                    <div className="grid grid-cols-2 gap-2 mt-4">
                        {Object.entries(DECISION_TYPES).map(([key, config]) => (
                            <div key={key} className="flex items-center gap-2 text-xs">
                                <div className={cn("w-2 h-2 rounded-full", config.bg.replace("/10", ""))}></div>
                                <span className="text-zinc-400">{config.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Live Decision Feed */}
                <div className="col-span-8 bg-[#111] border border-[#222] rounded-xl overflow-hidden flex flex-col">
                    <div className="px-4 py-3 border-b border-[#1a1a1a] flex items-center justify-between bg-[#0d0d0d]">
                        <div className="flex items-center gap-2">
                            <Brain className="w-4 h-4 text-violet-400" />
                            <span className="text-sm font-medium text-zinc-300">Live Decisions</span>
                        </div>
                        <div className="flex gap-2">
                            {["ALL", ...Object.keys(DECISION_TYPES)].map(type => (
                                <button
                                    key={type}
                                    onClick={() => setFilter(type)}
                                    className={cn(
                                        "px-2 py-1 text-[10px] rounded transition",
                                        filter === type ? "bg-violet-600 text-white" : "bg-zinc-800 text-zinc-400 hover:text-white"
                                    )}
                                >
                                    {type === "ALL" ? "All" : DECISION_TYPES[type as keyof typeof DECISION_TYPES]?.label || type}
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[500px]">
                        {filteredDecisions.map((decision, index) => {
                            const config = DECISION_TYPES[decision.action];
                            const Icon = config.icon;
                            
                            return (
                                <div 
                                    key={decision.id}
                                    className={cn(
                                        "bg-[#0d0d0d] border rounded-lg p-3 transition-all",
                                        index === 0 && isLive ? "animate-pulse border-violet-500/50" : "border-[#1a1a1a]"
                                    )}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", config.bg)}>
                                            <Icon className={cn("w-5 h-5", config.color)} />
                                        </div>
                                        
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={cn("px-2 py-0.5 rounded text-xs font-medium", config.bg, config.color)}>
                                                    {config.label}
                                                </span>
                                                <span className="text-xs text-zinc-500">{decision.customer_name}</span>
                                                <span className="text-[10px] text-zinc-600 font-mono">{decision.customer_id}</span>
                                            </div>
                                            
                                            <p className="text-sm text-zinc-300 mb-2">"{decision.message_preview}"</p>
                                            
                                            <div className="flex items-center gap-4 text-[11px]">
                                                <span className="text-zinc-500">
                                                    Intent: <span className="text-zinc-300">{decision.intent.replace(/_/g, " ")}</span>
                                                </span>
                                                <span className={cn(
                                                    decision.sentiment === "VERY_NEGATIVE" ? "text-red-400" :
                                                    decision.sentiment === "NEGATIVE" ? "text-orange-400" :
                                                    decision.sentiment === "POSITIVE" ? "text-green-400" : "text-zinc-400"
                                                )}>
                                                    {decision.sentiment}
                                                </span>
                                                <span className="text-zinc-500">
                                                    Confidence: <span className="text-violet-400">{(decision.confidence * 100).toFixed(0)}%</span>
                                                </span>
                                                <span className="text-zinc-600 ml-auto">
                                                    {decision.processing_time_ms}ms • {decision.timestamp.toLocaleTimeString()}
                                                </span>
                                            </div>
                                            
                                            <div className="mt-2 text-xs text-zinc-500 italic">
                                                → {decision.reasoning}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
