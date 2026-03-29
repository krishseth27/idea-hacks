"use client";

import { useEffect, useState, useMemo } from "react";
import { 
    Shield, CheckCircle2, XCircle, AlertTriangle, Clock,
    Phone, Mail, MessageCircle, Lock, Unlock, Eye,
    FileText, User, Filter, Search, RefreshCw,
    ThumbsUp, ThumbsDown, AlertCircle, Ban
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ConsentRecord {
    id: string;
    customer_id: string;
    customer_name: string;
    customer_phone: string;
    channel: string;
    consent_type: string;
    status: "GRANTED" | "REVOKED" | "PENDING";
    granted_at?: Date;
    revoked_at?: Date;
    expires_at?: Date;
}

interface ComplianceCheck {
    id: string;
    message_id: string;
    customer_name: string;
    channel: string;
    check_type: string;
    status: "PASSED" | "FAILED" | "WARNING" | "PENDING";
    details: string;
    checked_at: Date;
}

interface DNCRecord {
    id: string;
    customer_id: string;
    customer_name: string;
    phone: string;
    dnc_type: "DO_NOT_CALL" | "DO_NOT_DISTURB" | "DO_NOT_EMAIL" | "DO_NOT_SMS";
    reason: string;
    registered_at: Date;
    valid_until?: Date;
    active: boolean;
}

// Generate mock data
function generateMockConsents(): ConsentRecord[] {
    const channels = ["WHATSAPP", "EMAIL", "SMS", "VOICE_CALL"];
    const types = ["MARKETING", "SERVICE_UPDATES", "PROMOTIONAL", "TRANSACTIONAL"];
    const statuses: ("GRANTED" | "REVOKED" | "PENDING")[] = ["GRANTED", "GRANTED", "GRANTED", "REVOKED", "PENDING"];
    const names = ["Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sneha Gupta", "Vikram Singh"];
    
    return Array.from({ length: 12 }, (_, i) => ({
        id: `CON-${String(i + 1).padStart(4, '0')}`,
        customer_id: `CUST-${String(1000 + i).padStart(6, '0')}`,
        customer_name: names[i % names.length],
        customer_phone: `+91 ${String(9800000000 + Math.floor(Math.random() * 100000000))}`,
        channel: channels[Math.floor(Math.random() * channels.length)],
        consent_type: types[Math.floor(Math.random() * types.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        granted_at: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
        expires_at: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000)
    }));
}

function generateMockChecks(): ComplianceCheck[] {
    const types = ["CONSENT_VALID", "DNC_CHECK", "CONTENT_SAFETY", "REGULATORY", "CHANNEL_PREFERENCE", "DATA_PRIVACY"];
    const statuses: ("PASSED" | "FAILED" | "WARNING" | "PENDING")[] = ["PASSED", "PASSED", "PASSED", "FAILED", "WARNING", "PENDING"];
    const channels = ["WHATSAPP", "EMAIL", "SMS", "VOICE_CALL"];
    const names = ["Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sneha Gupta", "Vikram Singh"];
    
    return Array.from({ length: 20 }, (_, i) => {
        const type = types[Math.floor(Math.random() * types.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        return {
            id: `CHK-${String(i + 1).padStart(5, '0')}`,
            message_id: `MSG-${String(1000 + i).padStart(6, '0')}`,
            customer_name: names[Math.floor(Math.random() * names.length)],
            channel: channels[Math.floor(Math.random() * channels.length)],
            check_type: type,
            status,
            details: status === "FAILED" ? `${type} validation failed - requires review` :
                     status === "WARNING" ? `${type} check raised concern` :
                     `${type} validated successfully`,
            checked_at: new Date(Date.now() - Math.random() * 60 * 60 * 1000)
        };
    });
}

function generateMockDNC(): DNCRecord[] {
    const types: DNCRecord["dnc_type"][] = ["DO_NOT_CALL", "DO_NOT_DISTURB", "DO_NOT_EMAIL", "DO_NOT_SMS"];
    const reasons = ["Customer request", "Regulatory requirement", "Previous complaint", "Opt-out via IVR"];
    const names = ["Amit Sharma", "Neha Gupta", "Ravi Patel", "Pooja Singh"];
    
    return Array.from({ length: 8 }, (_, i) => ({
        id: `DNC-${String(i + 1).padStart(4, '0')}`,
        customer_id: `CUST-${String(2000 + i).padStart(6, '0')}`,
        customer_name: names[i % names.length],
        phone: `+91 ${String(9700000000 + Math.floor(Math.random() * 100000000))}`,
        dnc_type: types[i % types.length],
        reason: reasons[Math.floor(Math.random() * reasons.length)],
        registered_at: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000),
        valid_until: Math.random() > 0.5 ? new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000) : undefined,
        active: Math.random() > 0.2
    }));
}

const checkStatusConfig = {
    PASSED: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-400/10" },
    FAILED: { icon: XCircle, color: "text-red-400", bg: "bg-red-400/10" },
    WARNING: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-400/10" },
    PENDING: { icon: Clock, color: "text-blue-400", bg: "bg-blue-400/10" }
};

const channelIcons: Record<string, any> = {
    WHATSAPP: MessageCircle,
    EMAIL: Mail,
    SMS: Mail,
    VOICE_CALL: Phone
};

export default function GovernanceConsolePage() {
    const [activeTab, setActiveTab] = useState<"checks" | "consent" | "dnc">("checks");
    const [consents, setConsents] = useState<ConsentRecord[]>([]);
    const [checks, setChecks] = useState<ComplianceCheck[]>([]);
    const [dncRecords, setDncRecords] = useState<DNCRecord[]>([]);
    const [filterStatus, setFilterStatus] = useState("ALL");

    useEffect(() => {
        setConsents(generateMockConsents());
        setChecks(generateMockChecks());
        setDncRecords(generateMockDNC());
        
        // Simulate real-time updates
        const interval = setInterval(() => {
            setChecks(prev => {
                const newCheck = generateMockChecks().slice(0, 1);
                return [...newCheck, ...prev].slice(0, 25);
            });
        }, 8000);
        
        return () => clearInterval(interval);
    }, []);

    // Stats
    const stats = useMemo(() => ({
        totalChecks: checks.length,
        passed: checks.filter(c => c.status === "PASSED").length,
        failed: checks.filter(c => c.status === "FAILED").length,
        warnings: checks.filter(c => c.status === "WARNING").length,
        activeConsents: consents.filter(c => c.status === "GRANTED").length,
        activeDNC: dncRecords.filter(d => d.active).length
    }), [checks, consents, dncRecords]);

    const filteredChecks = useMemo(() => {
        if (filterStatus === "ALL") return checks;
        return checks.filter(c => c.status === filterStatus);
    }, [checks, filterStatus]);

    return (
        <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                        <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Governance Console</h1>
                        <p className="text-sm text-zinc-500">Compliance, Consent & DNC Management</p>
                    </div>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm transition">
                    <RefreshCw className="w-4 h-4" />
                    Refresh All
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <StatsCard label="Total Checks" value={stats.totalChecks} icon={FileText} />
                <StatsCard label="Passed" value={stats.passed} icon={CheckCircle2} color="text-emerald-400" />
                <StatsCard label="Failed" value={stats.failed} icon={XCircle} color="text-red-400" />
                <StatsCard label="Warnings" value={stats.warnings} icon={AlertTriangle} color="text-amber-400" />
                <StatsCard label="Active Consents" value={stats.activeConsents} icon={ThumbsUp} color="text-blue-400" />
                <StatsCard label="DNC Registry" value={stats.activeDNC} icon={Ban} color="text-orange-400" />
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-[#222] pb-4">
                <button
                    onClick={() => setActiveTab("checks")}
                    className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition",
                        activeTab === "checks" 
                            ? "bg-violet-600 text-white" 
                            : "bg-[#111] text-zinc-400 hover:text-white"
                    )}
                >
                    <Eye className="w-4 h-4 inline mr-2" />
                    Compliance Checks
                </button>
                <button
                    onClick={() => setActiveTab("consent")}
                    className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition",
                        activeTab === "consent" 
                            ? "bg-violet-600 text-white" 
                            : "bg-[#111] text-zinc-400 hover:text-white"
                    )}
                >
                    <Lock className="w-4 h-4 inline mr-2" />
                    Consent Management
                </button>
                <button
                    onClick={() => setActiveTab("dnc")}
                    className={cn(
                        "px-4 py-2 rounded-lg text-sm font-medium transition",
                        activeTab === "dnc" 
                            ? "bg-violet-600 text-white" 
                            : "bg-[#111] text-zinc-400 hover:text-white"
                    )}
                >
                    <Ban className="w-4 h-4 inline mr-2" />
                    DNC Registry
                </button>
            </div>

            {/* Content based on tab */}
            {activeTab === "checks" && (
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Eye className="w-5 h-5 text-violet-400" />
                            Real-time Compliance Checks
                        </h2>
                        <div className="flex gap-2">
                            {(["ALL", "PASSED", "FAILED", "WARNING", "PENDING"] as const).map(status => (
                                <button
                                    key={status}
                                    onClick={() => setFilterStatus(status)}
                                    className={cn(
                                        "px-3 py-1 rounded text-xs transition",
                                        filterStatus === status 
                                            ? "bg-violet-600 text-white" 
                                            : "bg-zinc-800 text-zinc-400 hover:text-white"
                                    )}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    <div className="space-y-2 max-h-[500px] overflow-y-auto">
                        {filteredChecks.map((check, i) => {
                            const config = checkStatusConfig[check.status];
                            const StatusIcon = config.icon;
                            const ChannelIcon = channelIcons[check.channel] || Mail;
                            
                            return (
                                <div 
                                    key={check.id}
                                    className={cn(
                                        "flex items-center gap-4 p-3 rounded-lg border transition-all",
                                        i === 0 ? "animate-pulse border-violet-500/50" : "border-[#222]",
                                        "bg-[#0d0d0d] hover:bg-[#151515]"
                                    )}
                                >
                                    <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", config.bg)}>
                                        <StatusIcon className={cn("w-5 h-5", config.color)} />
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-xs text-zinc-500">{check.id}</span>
                                            <span className={cn("px-2 py-0.5 rounded text-xs", config.bg, config.color)}>
                                                {check.check_type.replace("_", " ")}
                                            </span>
                                            <ChannelIcon className="w-3.5 h-3.5 text-zinc-500" />
                                        </div>
                                        <p className="text-sm text-white mt-1">{check.details}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <User className="w-3 h-3 text-zinc-600" />
                                            <span className="text-xs text-zinc-500">{check.customer_name}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="text-right">
                                        <span className={cn("px-2 py-1 rounded text-xs font-medium", config.bg, config.color)}>
                                            {check.status}
                                        </span>
                                        <div className="text-xs text-zinc-600 mt-1">
                                            {check.checked_at.toLocaleTimeString()}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {activeTab === "consent" && (
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Lock className="w-5 h-5 text-violet-400" />
                        Consent Records
                    </h2>
                    
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-[#333] text-zinc-400 text-xs">
                                <tr>
                                    <th className="text-left py-2 px-3">Customer</th>
                                    <th className="text-left py-2 px-3">Channel</th>
                                    <th className="text-left py-2 px-3">Consent Type</th>
                                    <th className="text-left py-2 px-3">Status</th>
                                    <th className="text-left py-2 px-3">Granted</th>
                                    <th className="text-left py-2 px-3">Expires</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1a1a1a]">
                                {consents.map((consent) => {
                                    const ChannelIcon = channelIcons[consent.channel] || Mail;
                                    return (
                                        <tr key={consent.id} className="hover:bg-[#1a1a1a]">
                                            <td className="py-3 px-3">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center text-white text-xs font-bold">
                                                        {consent.customer_name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div className="text-white">{consent.customer_name}</div>
                                                        <div className="text-xs text-zinc-500">{consent.customer_phone}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <span className="flex items-center gap-1.5 text-zinc-300">
                                                    <ChannelIcon className="w-3.5 h-3.5" />
                                                    {consent.channel}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-zinc-400">{consent.consent_type}</td>
                                            <td className="py-3 px-3">
                                                <span className={cn(
                                                    "px-2 py-1 rounded text-xs",
                                                    consent.status === "GRANTED" ? "bg-emerald-500/10 text-emerald-400" :
                                                    consent.status === "REVOKED" ? "bg-red-500/10 text-red-400" :
                                                    "bg-amber-500/10 text-amber-400"
                                                )}>
                                                    {consent.status}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-zinc-500 text-xs">
                                                {consent.granted_at?.toLocaleDateString()}
                                            </td>
                                            <td className="py-3 px-3 text-zinc-500 text-xs">
                                                {consent.expires_at?.toLocaleDateString() || "—"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === "dnc" && (
                <div className="bg-[#111] border border-[#222] rounded-xl p-5">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Ban className="w-5 h-5 text-orange-400" />
                        Do Not Contact Registry
                    </h2>
                    
                    <div className="grid gap-3">
                        {dncRecords.map((dnc) => (
                            <div 
                                key={dnc.id}
                                className={cn(
                                    "p-4 rounded-xl border flex items-center gap-4",
                                    dnc.active 
                                        ? "bg-orange-500/5 border-orange-500/30" 
                                        : "bg-zinc-800/30 border-zinc-700/50"
                                )}
                            >
                                <div className={cn(
                                    "w-12 h-12 rounded-full flex items-center justify-center",
                                    dnc.active ? "bg-orange-500/20" : "bg-zinc-700"
                                )}>
                                    {dnc.active ? (
                                        <Ban className="w-6 h-6 text-orange-400" />
                                    ) : (
                                        <Unlock className="w-6 h-6 text-zinc-500" />
                                    )}
                                </div>
                                
                                <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                        <span className="font-medium text-white">{dnc.customer_name}</span>
                                        <span className={cn(
                                            "px-2 py-0.5 rounded text-xs",
                                            dnc.dnc_type === "DO_NOT_CALL" ? "bg-red-500/10 text-red-400" :
                                            dnc.dnc_type === "DO_NOT_DISTURB" ? "bg-orange-500/10 text-orange-400" :
                                            dnc.dnc_type === "DO_NOT_EMAIL" ? "bg-amber-500/10 text-amber-400" :
                                            "bg-yellow-500/10 text-yellow-400"
                                        )}>
                                            {dnc.dnc_type.replace(/_/g, " ")}
                                        </span>
                                        <span className={cn(
                                            "px-2 py-0.5 rounded text-xs",
                                            dnc.active ? "bg-red-500/10 text-red-400" : "bg-zinc-700 text-zinc-400"
                                        )}>
                                            {dnc.active ? "ACTIVE" : "INACTIVE"}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-4 mt-1 text-xs text-zinc-500">
                                        <span>{dnc.phone}</span>
                                        <span>Reason: {dnc.reason}</span>
                                        <span>Since: {dnc.registered_at.toLocaleDateString()}</span>
                                        {dnc.valid_until && (
                                            <span>Until: {dnc.valid_until.toLocaleDateString()}</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function StatsCard({ label, value, icon: Icon, color = "text-white" }: { 
    label: string; 
    value: number; 
    icon: any; 
    color?: string;
}) {
    return (
        <div className="bg-[#111] border border-[#222] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
                <Icon className={cn("w-4 h-4", color)} />
                <span className="text-xs text-zinc-500">{label}</span>
            </div>
            <p className={cn("text-2xl font-bold", color)}>{value}</p>
        </div>
    );
}
