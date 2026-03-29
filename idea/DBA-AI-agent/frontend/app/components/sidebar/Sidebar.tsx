"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import {
    LayoutDashboard, MessageSquareCode, Users, Settings,
    AlertTriangle, TrendingUp, Shield, Phone,
    MessageCircle, BarChart3, Brain, Headphones,
    RefreshCw, ChevronDown, Check, Zap, Activity,
    Mic, Target, FileText, Bot, UserCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

const routes = [
    { label: "Command Center", icon: LayoutDashboard, href: "/dashboard", color: "text-sky-500" },
    { label: "Live Activity", icon: Activity, href: "/io", color: "text-amber-500", badge: "LIVE" },
    { label: "Customer 360°", icon: UserCircle, href: "/server", color: "text-violet-500" },
    { divider: true },
    { label: "Agent Console", icon: Headphones, href: "/workload", color: "text-orange-500" },
    { label: "Decision Engine", icon: Target, href: "/databases", color: "text-cyan-500" },
    { label: "Voice Assistant", icon: Mic, href: "/query-store", color: "text-teal-500" },
    { divider: true },
    { label: "AI Brain", icon: Brain, href: "/ai", color: "text-pink-500" },
    { label: "Self-Service", icon: Bot, href: "/configuration", color: "text-emerald-500" },
    { label: "Insights", icon: BarChart3, href: "/waits", color: "text-blue-500" },
    { divider: true },
    { label: "Governance", icon: Shield, href: "/indexes", color: "text-indigo-500" },
];

export function Sidebar() {
    const pathname = usePathname();
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState({ active: 247, escalated: 12, angry: 5 });

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            const res = await fetch("http://localhost:8000/metrics/current");
            if (res.ok) {
                const data = await res.json();
                setStats({
                    active: data?.complaints?.current?.open_count || 247,
                    escalated: data?.complaints?.current?.escalated_count || 12,
                    angry: data?.sentiment?.angry_customers_now || 5
                });
            }
        } catch (e) {
            console.error("Refresh failed:", e);
        } finally {
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        handleRefresh();
        const interval = setInterval(handleRefresh, 30000); // Reduced from 15s to 30s
        return () => clearInterval(interval);
    }, [handleRefresh]);

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] text-white border-r border-[#1a1a1a]">
            {/* Brand */}
            <div className="px-4 py-4 flex items-center border-b border-[#1a1a1a]">
                <div className="w-10 h-10 mr-3 flex items-center justify-center bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 rounded-xl shadow-lg shadow-purple-500/20">
                    <Brain className="w-5 h-5 text-white" />
                </div>
                <div>
                    <h1 className="text-base font-bold tracking-tight bg-gradient-to-r from-violet-400 via-purple-400 to-fuchsia-400 bg-clip-text text-transparent">OmniSync360</h1>
                    <p className="text-[10px] text-zinc-500 tracking-wider uppercase">Unified Brain</p>
                </div>
            </div>

            {/* Live Stats */}
            <div className="px-3 py-3 border-b border-[#1a1a1a] bg-[#0d0d0d]">
                <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#111] rounded-lg p-2 border border-[#1f1f1f]">
                        <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Active</div>
                        <div className="text-lg font-bold text-emerald-400">{stats.active}</div>
                    </div>
                    <div className="bg-[#111] rounded-lg p-2 border border-[#1f1f1f]">
                        <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Escalated</div>
                        <div className="text-lg font-bold text-orange-400">{stats.escalated}</div>
                    </div>
                    <div className="bg-[#111] rounded-lg p-2 border border-[#1f1f1f]">
                        <div className="text-[9px] text-zinc-500 uppercase tracking-wider">Angry</div>
                        <div className="text-lg font-bold text-red-400">{stats.angry}</div>
                    </div>
                </div>
            </div>

            {/* Refresh Button */}
            <div className="px-3 py-2">
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-violet-600/10 to-fuchsia-600/10 border border-violet-500/20 hover:border-violet-500/40 text-violet-400 text-xs font-medium transition disabled:opacity-50"
                >
                    <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
                    {refreshing ? "Syncing..." : "Sync Data"}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
                {routes.map((route, i) => {
                    if ('divider' in route && route.divider) {
                        return <div key={i} className="my-2 border-t border-[#1a1a1a]" />;
                    }
                    const r = route as { label: string; icon: any; href: string; color: string; badge?: string };
                    const isActive = pathname === r.href || pathname.startsWith(r.href + "/");
                    return (
                        <Link
                            key={r.href}
                            href={r.href}
                            className={cn(
                                "text-[13px] group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all relative",
                                isActive
                                    ? "text-white bg-gradient-to-r from-violet-900/60 to-fuchsia-900/40 border border-violet-500/30 shadow-lg shadow-violet-500/5"
                                    : "text-zinc-400 hover:text-white hover:bg-[#151515]"
                            )}
                        >
                            <r.icon className={cn("h-4 w-4 flex-shrink-0", isActive ? r.color : "text-zinc-500 group-hover:text-zinc-300")} />
                            <span className="font-medium flex-1">{r.label}</span>
                            {r.badge && (
                                <span className="px-1.5 py-0.5 text-[9px] font-bold bg-red-500 text-white rounded animate-pulse">
                                    {r.badge}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[#1a1a1a] bg-[#0d0d0d]">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                        <p className="text-[10px] text-zinc-500">Brain Active</p>
                    </div>
                    <p className="text-[10px] text-zinc-600 font-mono">v2.0.0</p>
                </div>
            </div>
        </div>
    );
}
