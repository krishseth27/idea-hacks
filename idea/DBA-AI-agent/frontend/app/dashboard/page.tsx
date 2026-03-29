"use client";

import { useEffect, useState, useCallback } from "react";
import { 
    MessageCircle, Users, AlertTriangle, TrendingUp, 
    Phone, Mail, Smartphone, Headphones, RefreshCw, 
    CheckCircle2, XCircle, Zap, Clock, Brain,
    ThumbsUp, ThumbsDown, Meh, Rocket, Loader2
} from "lucide-react";
import { format } from "date-fns";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

interface DashboardMetrics {
    volume?: {
        total_messages_today: number;
        total_messages_last_hour: number;
    };
    sentiment?: {
        current: {
            very_negative_count: number;
            negative_count: number;
            neutral_count: number;
            positive_count: number;
            very_positive_count: number;
            avg_sentiment_score: number;
        };
        angry_customers_now: number;
    };
    complaints?: {
        current: {
            open_count: number;
            escalated_count: number;
            sla_breached_count: number;
            resolved_today: number;
        };
    };
    agents?: {
        agents_online: number;
        agents_busy: number;
        queue_depth: number;
        avg_wait_time_seconds: number;
    };
    ai_performance?: {
        auto_resolution_rate: number;
        avg_processing_time_ms: number;
    };
    channel_distribution?: {
        channel_percentages: Record<string, number>;
    };
    critical_alerts: number;
    angry_customers_active: number;
}

export default function DashboardPage() {
    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
    const [generating, setGenerating] = useState(false);
    const [genStats, setGenStats] = useState<{ messages: number; complaints: number; decisions: number } | null>(null);

    const fetchMetrics = useCallback(async () => {
        try {
            const res = await fetch("http://localhost:8000/metrics/current");
            if (res.ok) {
                const data = await res.json();
                setMetrics(data);
                setLastRefresh(new Date());
            }
        } catch (e) {
            console.error("Failed to fetch metrics:", e);
            // Use mock data if API unavailable
            setMetrics(generateMockMetrics());
            setLastRefresh(new Date());
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchMetrics();
        const interval = setInterval(fetchMetrics, 15000); // Reduced from 5s to 15s
        return () => clearInterval(interval);
    }, [fetchMetrics]);

    // Mock data generator
    const generateMockLoad = async () => {
        setGenerating(true);
        setGenStats(null);
        
        // Simulate generating mock data
        await new Promise(r => setTimeout(r, 500));
        
        const messages = Math.floor(50 + Math.random() * 100);
        const complaints = Math.floor(10 + Math.random() * 30);
        const decisions = Math.floor(messages * 0.8);
        
        setGenStats({ messages, complaints, decisions });
        
        // Update metrics with "new" data
        setMetrics(prev => ({
            ...prev,
            volume: {
                total_messages_today: (prev?.volume?.total_messages_today || 0) + messages,
                total_messages_last_hour: (prev?.volume?.total_messages_last_hour || 0) + Math.floor(messages * 0.3)
            },
            complaints: {
                current: {
                    open_count: (prev?.complaints?.current?.open_count || 0) + Math.floor(complaints * 0.7),
                    escalated_count: (prev?.complaints?.current?.escalated_count || 0) + Math.floor(complaints * 0.2),
                    sla_breached_count: prev?.complaints?.current?.sla_breached_count || 0,
                    resolved_today: (prev?.complaints?.current?.resolved_today || 0) + Math.floor(complaints * 0.5)
                }
            },
            sentiment: {
                current: {
                    very_negative_count: (prev?.sentiment?.current?.very_negative_count || 0) + Math.floor(Math.random() * 5),
                    negative_count: (prev?.sentiment?.current?.negative_count || 0) + Math.floor(Math.random() * 10),
                    neutral_count: (prev?.sentiment?.current?.neutral_count || 0) + Math.floor(Math.random() * 30),
                    positive_count: (prev?.sentiment?.current?.positive_count || 0) + Math.floor(Math.random() * 20),
                    very_positive_count: (prev?.sentiment?.current?.very_positive_count || 0) + Math.floor(Math.random() * 10),
                    avg_sentiment_score: (Math.random() - 0.3) * 0.5
                },
                angry_customers_now: Math.floor(5 + Math.random() * 10)
            },
            angry_customers_active: Math.floor(5 + Math.random() * 10),
            critical_alerts: Math.floor(Math.random() * 3)
        }));
        
        setTimeout(() => setGenerating(false), 1000);
    };

    // Sentiment Distribution Chart
    const sentimentData = metrics?.sentiment?.current;
    const sentimentPieOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item", backgroundColor: "#1a1a1a", borderColor: "#333" },
        series: [{
            type: "pie",
            radius: ["50%", "75%"],
            center: ["50%", "50%"],
            data: [
                { value: sentimentData?.very_negative_count || 0, name: "Very Negative", itemStyle: { color: "#ef4444" } },
                { value: sentimentData?.negative_count || 0, name: "Negative", itemStyle: { color: "#f97316" } },
                { value: sentimentData?.neutral_count || 0, name: "Neutral", itemStyle: { color: "#a1a1aa" } },
                { value: sentimentData?.positive_count || 0, name: "Positive", itemStyle: { color: "#22c55e" } },
                { value: sentimentData?.very_positive_count || 0, name: "Very Positive", itemStyle: { color: "#10b981" } },
            ],
            label: { show: false },
            emphasis: { scale: true, scaleSize: 5 }
        }]
    };

    // Channel Distribution Chart
    const channelData = metrics?.channel_distribution?.channel_percentages || {};
    const channelBarOption = {
        backgroundColor: "transparent",
        grid: { top: 10, right: 20, bottom: 30, left: 80 },
        xAxis: { type: "value" as const, show: false },
        yAxis: { 
            type: "category" as const, 
            data: ["App Chat", "WhatsApp", "Email", "Voice"],
            axisLabel: { color: "#999", fontSize: 11 },
            axisTick: { show: false },
            axisLine: { show: false }
        },
        series: [{
            type: "bar" as const,
            data: [
                { value: channelData["APP_CHAT"] || 45, itemStyle: { color: "#8b5cf6" } },
                { value: channelData["WHATSAPP"] || 30, itemStyle: { color: "#22c55e" } },
                { value: channelData["EMAIL"] || 15, itemStyle: { color: "#3b82f6" } },
                { value: channelData["VOICE_CALL"] || 10, itemStyle: { color: "#f59e0b" } },
            ],
            barWidth: 16,
            label: { show: true, position: "right", color: "#999", fontSize: 10, formatter: "{c}%" }
        }]
    };

    const avgSentiment = sentimentData?.avg_sentiment_score || 0;
    const sentimentColor = avgSentiment > 0.2 ? "text-emerald-400" : avgSentiment < -0.2 ? "text-rose-400" : "text-zinc-400";

    return (
        <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-fuchsia-600 rounded-xl flex items-center justify-center">
                        <Brain className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                            OmniSync Command Center
                        </h1>
                        <div className="flex items-center gap-2 text-xs mt-0.5">
                            <span className="text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> System Online
                            </span>
                            <span className="text-zinc-600">•</span>
                            <span className="text-zinc-500 flex items-center gap-1">
                                <RefreshCw className="w-3 h-3" />
                                {lastRefresh ? format(lastRefresh, "HH:mm:ss") : "--:--:--"}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={generateMockLoad}
                        disabled={generating}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition",
                            generating 
                                ? "bg-amber-500/20 text-amber-400 cursor-not-allowed"
                                : "bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white"
                        )}
                    >
                        {generating ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Generating...
                            </>
                        ) : (
                            <>
                                <Rocket className="w-3.5 h-3.5" />
                                Simulate Load
                            </>
                        )}
                    </button>
                    <span className="px-3 py-1.5 bg-violet-500/10 border border-violet-500/20 rounded-lg text-violet-400 text-xs font-medium">
                        🇮🇳 India Region
                    </span>
                </div>
            </header>

            {/* Generation Stats Toast */}
            {genStats && (
                <div className="fixed bottom-6 right-6 bg-emerald-900/90 border border-emerald-500/30 rounded-xl p-4 shadow-2xl animate-in slide-in-from-right z-50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white">Mock Data Generated!</p>
                            <p className="text-xs text-emerald-300/70">
                                +{genStats.messages} messages • +{genStats.complaints} complaints • +{genStats.decisions} decisions
                            </p>
                        </div>
                        <button 
                            onClick={() => setGenStats(null)}
                            className="ml-4 text-emerald-400 hover:text-white"
                        >
                            <XCircle className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* KPI Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                <KPI 
                    label="Active Conversations" 
                    value={metrics?.volume?.total_messages_today || 0} 
                    color="text-violet-400" 
                    icon={<MessageCircle className="w-4 h-4" />}
                    trend="+12%"
                    trendUp={true}
                />
                <KPI 
                    label="Open Complaints" 
                    value={metrics?.complaints?.current?.open_count || 0} 
                    color={metrics?.complaints?.current?.open_count! > 50 ? "text-rose-400" : "text-amber-400"}
                    icon={<AlertTriangle className="w-4 h-4" />}
                />
                <KPI 
                    label="Escalated" 
                    value={metrics?.complaints?.current?.escalated_count || 0} 
                    color="text-rose-400"
                    icon={<Zap className="w-4 h-4" />}
                />
                <KPI 
                    label="Angry Customers" 
                    value={metrics?.angry_customers_active || 0} 
                    color="text-red-500"
                    icon={<ThumbsDown className="w-4 h-4" />}
                />
                <KPI 
                    label="Agents Online" 
                    value={metrics?.agents?.agents_online || 0} 
                    color="text-emerald-400"
                    icon={<Headphones className="w-4 h-4" />}
                />
                <KPI 
                    label="AI Resolution %" 
                    value={`${(metrics?.ai_performance?.auto_resolution_rate || 42).toFixed(0)}%`} 
                    color="text-cyan-400"
                    icon={<Brain className="w-4 h-4" />}
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Sentiment Distribution */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm text-zinc-400 font-medium flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-emerald-400" /> Sentiment Distribution
                        </h3>
                        <span className={`text-xs font-bold ${sentimentColor}`}>
                            {avgSentiment >= 0 ? "+" : ""}{avgSentiment.toFixed(2)}
                        </span>
                    </div>
                    <ReactECharts option={sentimentPieOption} style={{ height: 180 }} opts={{ renderer: "canvas" }} />
                    <div className="flex justify-center gap-4 mt-2 text-[10px] text-zinc-500">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-500 rounded-full"></span>Negative</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-zinc-500 rounded-full"></span>Neutral</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-full"></span>Positive</span>
                    </div>
                </div>

                {/* Channel Distribution */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h3 className="text-sm text-zinc-400 font-medium mb-2 flex items-center gap-2">
                        <MessageCircle className="w-4 h-4 text-violet-400" /> Channel Distribution
                    </h3>
                    <ReactECharts option={channelBarOption} style={{ height: 180 }} opts={{ renderer: "canvas" }} />
                </div>

                {/* Queue & Response */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h3 className="text-sm text-zinc-400 font-medium mb-4 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-400" /> Queue Status
                    </h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-zinc-500">Queue Depth</span>
                            <span className="text-lg font-bold text-amber-400">{metrics?.agents?.queue_depth || 0}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-zinc-500">Avg Wait Time</span>
                            <span className="text-lg font-bold text-zinc-300">{(metrics?.agents?.avg_wait_time_seconds || 0).toFixed(0)}s</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-zinc-500">Resolved Today</span>
                            <span className="text-lg font-bold text-emerald-400">{metrics?.complaints?.current?.resolved_today || 0}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-zinc-500">SLA Breached</span>
                            <span className={`text-lg font-bold ${(metrics?.complaints?.current?.sla_breached_count || 0) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                {metrics?.complaints?.current?.sla_breached_count || 0}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Agent Capacity Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center gap-2 text-zinc-500 text-[11px] mb-2">
                        <Headphones className="w-4 h-4 text-emerald-400" /> Online Agents
                    </div>
                    <p className="text-2xl font-bold text-emerald-400">{metrics?.agents?.agents_online || 0}</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center gap-2 text-zinc-500 text-[11px] mb-2">
                        <Headphones className="w-4 h-4 text-amber-400" /> Busy Agents
                    </div>
                    <p className="text-2xl font-bold text-amber-400">{metrics?.agents?.agents_busy || 0}</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center gap-2 text-zinc-500 text-[11px] mb-2">
                        <Brain className="w-4 h-4 text-cyan-400" /> AI Processing Time
                    </div>
                    <p className="text-2xl font-bold text-cyan-400">{(metrics?.ai_performance?.avg_processing_time_ms || 0).toFixed(0)}ms</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <div className="flex items-center gap-2 text-zinc-500 text-[11px] mb-2">
                        <AlertTriangle className="w-4 h-4 text-rose-400" /> Critical Alerts
                    </div>
                    <p className={`text-2xl font-bold ${(metrics?.critical_alerts || 0) > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {metrics?.critical_alerts || 0}
                    </p>
                </div>
            </div>

            {/* Language Support Banner */}
            <div className="bg-gradient-to-r from-violet-900/20 to-fuchsia-900/20 border border-violet-500/20 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">🌐</span>
                        <div>
                            <h3 className="text-sm font-medium text-violet-300">Multilingual AI Support Active</h3>
                            <p className="text-xs text-zinc-500">English • हिंदी • भोजपुरी • தமிழ் • తెలుగు • मराठी • বাংলা • ગુજરાતી</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 text-[10px] rounded-full">Auto-Translation</span>
                        <span className="px-2 py-1 bg-cyan-500/20 text-cyan-400 text-[10px] rounded-full">Voice Support</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

function KPI({ 
    label, 
    value, 
    color, 
    icon,
    trend,
    trendUp
}: { 
    label: string; 
    value: any; 
    color: string; 
    icon: React.ReactNode;
    trend?: string;
    trendUp?: boolean;
}) {
    return (
        <div className="bg-[#111] border border-[#222] rounded-xl p-4 hover:border-[#333] transition-colors">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-zinc-500 text-[11px]">{icon} {label}</div>
                {trend && (
                    <span className={`text-[10px] ${trendUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {trend}
                    </span>
                )}
            </div>
            <p className={`text-2xl font-bold tracking-tight ${color}`}>{value}</p>
        </div>
    );
}

function generateMockMetrics(): DashboardMetrics {
    return {
        volume: {
            total_messages_today: 1247 + Math.floor(Math.random() * 500),
            total_messages_last_hour: 85 + Math.floor(Math.random() * 50)
        },
        sentiment: {
            current: {
                very_negative_count: 5 + Math.floor(Math.random() * 5),
                negative_count: 15 + Math.floor(Math.random() * 10),
                neutral_count: 45 + Math.floor(Math.random() * 20),
                positive_count: 25 + Math.floor(Math.random() * 15),
                very_positive_count: 10 + Math.floor(Math.random() * 10),
                avg_sentiment_score: (Math.random() - 0.3) * 0.5
            },
            angry_customers_now: 5 + Math.floor(Math.random() * 10)
        },
        complaints: {
            current: {
                open_count: 42 + Math.floor(Math.random() * 30),
                escalated_count: 8 + Math.floor(Math.random() * 10),
                sla_breached_count: Math.floor(Math.random() * 5),
                resolved_today: 156 + Math.floor(Math.random() * 50)
            }
        },
        agents: {
            agents_online: 24 + Math.floor(Math.random() * 10),
            agents_busy: 18 + Math.floor(Math.random() * 8),
            queue_depth: 12 + Math.floor(Math.random() * 20),
            avg_wait_time_seconds: 45 + Math.floor(Math.random() * 60)
        },
        ai_performance: {
            auto_resolution_rate: 0.65 + Math.random() * 0.2,
            avg_processing_time_ms: 120 + Math.floor(Math.random() * 80)
        },
        channel_distribution: {
            channel_percentages: {
                APP_CHAT: 40 + Math.floor(Math.random() * 15),
                WHATSAPP: 25 + Math.floor(Math.random() * 10),
                EMAIL: 15 + Math.floor(Math.random() * 8),
                VOICE_CALL: 10 + Math.floor(Math.random() * 5)
            }
        },
        critical_alerts: Math.floor(Math.random() * 4),
        angry_customers_active: 5 + Math.floor(Math.random() * 10)
    };
}
