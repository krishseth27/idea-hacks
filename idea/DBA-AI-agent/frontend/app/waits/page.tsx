"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { 
    BarChart3, TrendingUp, TrendingDown, AlertTriangle,
    MessageCircle, Phone, Mail, Smartphone, Building,
    Flame, Clock, Users, Target, Zap, PieChart
} from "lucide-react";
import { cn } from "@/lib/utils";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

interface InsightData {
    channels: { name: string; value: number }[];
    sentimentTrend: { date: string; positive: number; negative: number; neutral: number }[];
    topIssues: { issue: string; count: number; trend: number }[];
    hourlyVolume: { hour: number; volume: number }[];
    products: { name: string; complaints: number; resolved: number }[];
    rootCauses: { cause: string; count: number }[];
}

function generateMockInsights(): InsightData {
    const channels = [
        { name: "APP_CHAT", value: 2450 },
        { name: "WHATSAPP", value: 1820 },
        { name: "EMAIL", value: 980 },
        { name: "VOICE_CALL", value: 1240 },
        { name: "BRANCH", value: 560 },
        { name: "IVR", value: 890 }
    ];
    
    const sentimentTrend = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return {
            date: date.toLocaleDateString('en-US', { weekday: 'short' }),
            positive: 40 + Math.floor(Math.random() * 20),
            negative: 15 + Math.floor(Math.random() * 15),
            neutral: 30 + Math.floor(Math.random() * 10)
        };
    });
    
    const topIssues = [
        { issue: "UPI Transaction Failed", count: 847, trend: 23 },
        { issue: "Card Blocked Without Notice", count: 523, trend: -12 },
        { issue: "ATM Cash Not Dispensed", count: 412, trend: 8 },
        { issue: "Loan EMI Mismatch", count: 356, trend: 5 },
        { issue: "Mobile Banking Login Issue", count: 298, trend: 45 },
        { issue: "Wrong Charges Debited", count: 276, trend: -8 },
        { issue: "Account Statement Error", count: 234, trend: 2 }
    ];
    
    const hourlyVolume = Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        volume: i >= 9 && i <= 18 
            ? 100 + Math.floor(Math.random() * 150) 
            : 20 + Math.floor(Math.random() * 40)
    }));
    
    const products = [
        { name: "Savings Account", complaints: 892, resolved: 756 },
        { name: "Credit Card", complaints: 645, resolved: 534 },
        { name: "UPI / IMPS", complaints: 1243, resolved: 987 },
        { name: "Home Loan", complaints: 234, resolved: 198 },
        { name: "Debit Card", complaints: 567, resolved: 489 },
        { name: "FD / RD", complaints: 123, resolved: 112 }
    ];
    
    const rootCauses = [
        { cause: "Technical Glitch", count: 1234 },
        { cause: "System Downtime", count: 876 },
        { cause: "Third Party Failure", count: 654 },
        { cause: "User Error", count: 543 },
        { cause: "Policy Confusion", count: 432 },
        { cause: "Communication Gap", count: 321 }
    ];
    
    return { channels, sentimentTrend, topIssues, hourlyVolume, products, rootCauses };
}

const channelIcons: Record<string, any> = {
    APP_CHAT: Smartphone,
    WHATSAPP: MessageCircle,
    EMAIL: Mail,
    VOICE_CALL: Phone,
    BRANCH: Building,
    IVR: Phone,
    SMS: Mail
};

const channelColors: Record<string, string> = {
    APP_CHAT: "#10b981",
    WHATSAPP: "#22c55e",
    EMAIL: "#3b82f6",
    VOICE_CALL: "#f59e0b",
    BRANCH: "#8b5cf6",
    IVR: "#ec4899"
};

export default function InsightsPage() {
    const [data, setData] = useState<InsightData | null>(null);

    useEffect(() => {
        setData(generateMockInsights());
        
        const interval = setInterval(() => {
            setData(generateMockInsights());
        }, 30000);
        
        return () => clearInterval(interval);
    }, []);

    // Summary stats
    const stats = useMemo(() => {
        if (!data) return null;
        const totalComplaints = data.channels.reduce((a, b) => a + b.value, 0);
        const totalResolved = data.products.reduce((a, b) => a + b.resolved, 0);
        const resolutionRate = Math.round((totalResolved / data.products.reduce((a, b) => a + b.complaints, 0)) * 100);
        const peakHour = data.hourlyVolume.reduce((a, b) => a.volume > b.volume ? a : b).hour;
        
        return {
            totalComplaints,
            totalResolved,
            resolutionRate,
            peakHour: `${peakHour}:00 - ${peakHour + 1}:00`
        };
    }, [data]);

    if (!data || !stats) return <div className="p-6 text-zinc-500">Loading insights...</div>;

    // Charts
    const channelPieOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "item", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        series: [{
            type: "pie",
            radius: ["45%", "70%"],
            center: ["50%", "50%"],
            data: data.channels.map(c => ({ name: c.name.replace("_", " "), value: c.value, itemStyle: { color: channelColors[c.name] || "#666" } })),
            label: { show: false },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: "rgba(0,0,0,0.5)" } }
        }]
    };

    const sentimentLineOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        legend: { data: ["Positive", "Negative", "Neutral"], bottom: 0, textStyle: { color: "#666" } },
        grid: { left: 40, right: 20, top: 20, bottom: 40 },
        xAxis: { type: "category", data: data.sentimentTrend.map(d => d.date), axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#666" } },
        yAxis: { type: "value", axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#666" }, splitLine: { lineStyle: { color: "#222" } } },
        series: [
            { name: "Positive", type: "line", data: data.sentimentTrend.map(d => d.positive), smooth: true, lineStyle: { color: "#10b981" }, itemStyle: { color: "#10b981" }, areaStyle: { color: "rgba(16,185,129,0.1)" } },
            { name: "Negative", type: "line", data: data.sentimentTrend.map(d => d.negative), smooth: true, lineStyle: { color: "#ef4444" }, itemStyle: { color: "#ef4444" }, areaStyle: { color: "rgba(239,68,68,0.1)" } },
            { name: "Neutral", type: "line", data: data.sentimentTrend.map(d => d.neutral), smooth: true, lineStyle: { color: "#6b7280" }, itemStyle: { color: "#6b7280" } }
        ]
    };

    const hourlyBarOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        grid: { left: 40, right: 20, top: 20, bottom: 30 },
        xAxis: { type: "category", data: data.hourlyVolume.map(d => `${d.hour}:00`), axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#666", fontSize: 10 } },
        yAxis: { type: "value", axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#666" }, splitLine: { lineStyle: { color: "#222" } } },
        series: [{ type: "bar", data: data.hourlyVolume.map(d => ({ value: d.volume, itemStyle: { color: d.hour >= 9 && d.hour <= 18 ? "#3b82f6" : "#1e3a5f" } })), barWidth: "60%" }]
    };

    const rootCauseOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "axis", backgroundColor: "#1a1a1a", borderColor: "#333", textStyle: { color: "#fff" } },
        grid: { left: 120, right: 40, top: 10, bottom: 10 },
        xAxis: { type: "value", axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#666" }, splitLine: { lineStyle: { color: "#222" } } },
        yAxis: { type: "category", data: data.rootCauses.map(r => r.cause).reverse(), axisLine: { lineStyle: { color: "#333" } }, axisLabel: { color: "#999", fontSize: 11 } },
        series: [{ type: "bar", data: data.rootCauses.map(r => r.count).reverse(), barWidth: "60%", itemStyle: { color: "#8b5cf6", borderRadius: [0, 4, 4, 0] } }]
    };

    return (
        <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Insights & Analytics</h1>
                    <p className="text-sm text-zinc-500">Platform intelligence and trend analysis</p>
                </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <MessageCircle className="w-4 h-4 text-blue-400" />
                        <span className="text-xs text-zinc-500">Total Complaints (7d)</span>
                    </div>
                    <p className="text-3xl font-bold text-white">{stats.totalComplaints.toLocaleString()}</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Target className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs text-zinc-500">Resolution Rate</span>
                    </div>
                    <p className="text-3xl font-bold text-emerald-400">{stats.resolutionRate}%</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span className="text-xs text-zinc-500">Peak Hours</span>
                    </div>
                    <p className="text-2xl font-bold text-amber-400">{stats.peakHour}</p>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                        <Flame className="w-4 h-4 text-red-400" />
                        <span className="text-xs text-zinc-500">Top Issue</span>
                    </div>
                    <p className="text-sm font-medium text-white truncate">{data.topIssues[0].issue}</p>
                    <p className="text-xs text-red-400 mt-1">{data.topIssues[0].count} complaints</p>
                </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Channel Distribution */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <PieChart className="w-5 h-5 text-indigo-400" />
                        Channel Distribution
                    </h2>
                    <div className="flex items-center">
                        <div className="w-1/2">
                            <ReactECharts option={channelPieOption} style={{ height: 200 }} />
                        </div>
                        <div className="w-1/2 space-y-2">
                            {data.channels.map(ch => {
                                const Icon = channelIcons[ch.name] || MessageCircle;
                                return (
                                    <div key={ch.name} className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-3 h-3 rounded" style={{ backgroundColor: channelColors[ch.name] }} />
                                            <Icon className="w-4 h-4 text-zinc-500" />
                                            <span className="text-sm text-zinc-400">{ch.name.replace("_", " ")}</span>
                                        </div>
                                        <span className="text-sm text-white font-medium">{ch.value.toLocaleString()}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Sentiment Trend */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-indigo-400" />
                        Sentiment Trend (7 Days)
                    </h2>
                    <ReactECharts option={sentimentLineOption} style={{ height: 200 }} />
                </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Hourly Volume */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-indigo-400" />
                        Hourly Complaint Volume
                    </h2>
                    <ReactECharts option={hourlyBarOption} style={{ height: 200 }} />
                </div>

                {/* Root Cause Analysis */}
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-indigo-400" />
                        Root Cause Analysis
                    </h2>
                    <ReactECharts option={rootCauseOption} style={{ height: 200 }} />
                </div>
            </div>

            {/* Top Issues Table */}
            <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    Top Issues This Week
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="border-b border-[#333] text-zinc-400 text-xs">
                            <tr>
                                <th className="text-left py-2 px-3">#</th>
                                <th className="text-left py-2 px-3">Issue Category</th>
                                <th className="text-right py-2 px-3">Complaints</th>
                                <th className="text-right py-2 px-3">Trend</th>
                                <th className="text-left py-2 px-3">Impact</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1a1a1a]">
                            {data.topIssues.map((issue, i) => (
                                <tr key={i} className="hover:bg-[#1a1a1a]">
                                    <td className="py-3 px-3 text-zinc-600">{i + 1}</td>
                                    <td className="py-3 px-3 text-white font-medium">{issue.issue}</td>
                                    <td className="py-3 px-3 text-right text-zinc-300">{issue.count.toLocaleString()}</td>
                                    <td className="py-3 px-3 text-right">
                                        <span className={cn(
                                            "flex items-center justify-end gap-1",
                                            issue.trend > 0 ? "text-red-400" : "text-emerald-400"
                                        )}>
                                            {issue.trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                            {Math.abs(issue.trend)}%
                                        </span>
                                    </td>
                                    <td className="py-3 px-3">
                                        <div className="w-full bg-zinc-800 rounded-full h-2">
                                            <div 
                                                className={cn(
                                                    "h-2 rounded-full",
                                                    i === 0 ? "bg-red-500" : i < 3 ? "bg-amber-500" : "bg-blue-500"
                                                )}
                                                style={{ width: `${(issue.count / data.topIssues[0].count) * 100}%` }}
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Product Breakdown */}
            <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-400" />
                    Complaints by Product
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {data.products.map((product) => {
                        const rate = Math.round((product.resolved / product.complaints) * 100);
                        return (
                            <div key={product.name} className="bg-[#0d0d0d] rounded-lg p-4 text-center">
                                <p className="text-xs text-zinc-500 mb-2">{product.name}</p>
                                <p className="text-xl font-bold text-white">{product.complaints}</p>
                                <div className="mt-2 flex items-center justify-center gap-1">
                                    <div className={cn(
                                        "w-2 h-2 rounded-full",
                                        rate >= 80 ? "bg-emerald-400" : rate >= 60 ? "bg-amber-400" : "bg-red-400"
                                    )} />
                                    <span className={cn(
                                        "text-xs",
                                        rate >= 80 ? "text-emerald-400" : rate >= 60 ? "text-amber-400" : "text-red-400"
                                    )}>
                                        {rate}% resolved
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
