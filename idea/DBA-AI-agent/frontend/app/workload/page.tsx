"use client";

import { useEffect, useState, useMemo } from "react";
import { 
    Inbox, Search, Filter, User, MessageCircle, Clock, 
    AlertTriangle, CheckCircle2, Zap, ArrowUpRight, 
    Phone, Mail, Smartphone, Globe, Mic, Building,
    ChevronRight, Send, Edit3, Star, RotateCw, TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Complaint {
    id: string;
    customer_id: string;
    customer_name: string;
    customer_phone: string;
    customer_segment: string;
    channel: string;
    subject: string;
    last_message: string;
    sentiment: string;
    severity: string;
    status: string;
    created_at: Date;
    updated_at: Date;
    ai_summary?: string;
    suggested_reply?: string;
    product_category: string;
    is_vip: boolean;
    unread_count: number;
}

// Generate mock complaints
function generateMockComplaints(count: number): Complaint[] {
    const channels = ["APP_CHAT", "WHATSAPP", "EMAIL", "VOICE_CALL", "BRANCH"];
    const sentiments = ["VERY_NEGATIVE", "NEGATIVE", "NEUTRAL", "POSITIVE"];
    const severities = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
    const statuses = ["OPEN", "IN_PROGRESS", "PENDING_CUSTOMER", "RESOLVED"];
    const segments = ["PREMIUM", "MASS_AFFLUENT", "MASS", "BASIC"];
    const products = ["UPI", "Debit Card", "Credit Card", "Savings Account", "Loan", "FD"];
    const subjects = [
        "Payment failed but money deducted",
        "Unable to login to mobile banking",
        "Card blocked without intimation",
        "Loan EMI not reflecting",
        "ATM cash not dispensed",
        "Wrong charges debited",
        "UPI transaction pending for 3 days",
        "Interest rate changed without notice",
        "Account statement discrepancy",
        "NEFT transfer delayed"
    ];
    const names = ["Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sneha Gupta", "Vikram Singh", "Anjali Verma", "Rahul Mehta"];
    
    return Array.from({ length: count }, (_, i) => {
        const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
        return {
            id: `CMP-2025-${String(i + 1).padStart(5, '0')}`,
            customer_id: `CUST-${String(1000 + i).padStart(6, '0')}`,
            customer_name: names[i % names.length],
            customer_phone: `+91 ${String(9800000000 + Math.floor(Math.random() * 100000000))}`,
            customer_segment: segments[Math.floor(Math.random() * segments.length)],
            channel: channels[Math.floor(Math.random() * channels.length)],
            subject: subjects[Math.floor(Math.random() * subjects.length)],
            last_message: "Please help resolve this issue urgently. I have been waiting for a response.",
            sentiment,
            severity: sentiment === "VERY_NEGATIVE" ? "CRITICAL" : severities[Math.floor(Math.random() * severities.length)],
            status: statuses[Math.floor(Math.random() * statuses.length)],
            created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
            updated_at: new Date(Date.now() - Math.random() * 60 * 60 * 1000),
            ai_summary: `Customer experiencing ${subjects[Math.floor(Math.random() * subjects.length)].toLowerCase()}. Previous similar issue resolved in 2 days. Recommended action: Immediate investigation.`,
            suggested_reply: "I sincerely apologize for the inconvenience caused. I am looking into your concern right now and will have an update for you within the hour. Thank you for your patience.",
            product_category: products[Math.floor(Math.random() * products.length)],
            is_vip: Math.random() > 0.8,
            unread_count: Math.floor(Math.random() * 5)
        };
    });
}

const channelIcons: Record<string, any> = {
    APP_CHAT: Smartphone,
    WHATSAPP: MessageCircle,
    EMAIL: Mail,
    VOICE_CALL: Phone,
    BRANCH: Building,
    SMS: Mail,
    IVR: Mic,
    AGENT_INPUT: User
};

const sentimentColors: Record<string, string> = {
    VERY_NEGATIVE: "text-red-500 bg-red-500/10",
    NEGATIVE: "text-orange-400 bg-orange-400/10",
    NEUTRAL: "text-zinc-400 bg-zinc-400/10",
    POSITIVE: "text-emerald-400 bg-emerald-400/10",
    VERY_POSITIVE: "text-green-400 bg-green-400/10"
};

const severityColors: Record<string, string> = {
    CRITICAL: "text-red-500 bg-red-500/10 border-red-500/30",
    HIGH: "text-orange-400 bg-orange-400/10 border-orange-400/30",
    MEDIUM: "text-amber-400 bg-amber-400/10 border-amber-400/30",
    LOW: "text-zinc-400 bg-zinc-400/10 border-zinc-400/30"
};

export default function AgentDashboardPage() {
    const [complaints, setComplaints] = useState<Complaint[]>([]);
    const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterChannel, setFilterChannel] = useState<string>("ALL");
    const [filterStatus, setFilterStatus] = useState<string>("ALL");
    const [editReply, setEditReply] = useState("");

    useEffect(() => {
        setComplaints(generateMockComplaints(15));
    }, []);

    // Filter complaints
    const filteredComplaints = useMemo(() => {
        return complaints.filter(c => {
            const matchesSearch = searchQuery === "" || 
                c.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.customer_phone.includes(searchQuery) ||
                c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                c.subject.toLowerCase().includes(searchQuery.toLowerCase());
            
            const matchesChannel = filterChannel === "ALL" || c.channel === filterChannel;
            const matchesStatus = filterStatus === "ALL" || c.status === filterStatus;
            
            return matchesSearch && matchesChannel && matchesStatus;
        });
    }, [complaints, searchQuery, filterChannel, filterStatus]);

    // Stats
    const stats = useMemo(() => ({
        total: complaints.length,
        critical: complaints.filter(c => c.severity === "CRITICAL").length,
        angry: complaints.filter(c => c.sentiment === "VERY_NEGATIVE").length,
        pending: complaints.filter(c => c.status === "OPEN").length
    }), [complaints]);

    const selectComplaint = (complaint: Complaint) => {
        setSelectedComplaint(complaint);
        setEditReply(complaint.suggested_reply || "");
    };

    const ChannelIcon = selectedComplaint ? (channelIcons[selectedComplaint.channel] || MessageCircle) : MessageCircle;

    return (
        <div className="flex h-[calc(100vh-80px)]">
            {/* Left: Complaint List */}
            <div className="w-[400px] border-r border-[#222] flex flex-col bg-[#0a0a0a]">
                {/* Header */}
                <div className="p-4 border-b border-[#222]">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                            <Inbox className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-white">Agent Console</h1>
                            <p className="text-xs text-zinc-500">Unified Inbox</p>
                        </div>
                    </div>

                    {/* Stats Row */}
                    <div className="flex gap-2 mb-3">
                        <div className="flex-1 bg-[#111] rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">{stats.total}</div>
                            <div className="text-[10px] text-zinc-500">Total</div>
                        </div>
                        <div className="flex-1 bg-red-500/10 rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-red-400">{stats.critical}</div>
                            <div className="text-[10px] text-red-400/70">Critical</div>
                        </div>
                        <div className="flex-1 bg-orange-500/10 rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-orange-400">{stats.angry}</div>
                            <div className="text-[10px] text-orange-400/70">Angry</div>
                        </div>
                        <div className="flex-1 bg-blue-500/10 rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-blue-400">{stats.pending}</div>
                            <div className="text-[10px] text-blue-400/70">Open</div>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="relative mb-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by name, phone, ID..."
                            className="w-full bg-[#111] border border-[#333] rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                        />
                    </div>

                    {/* Filters */}
                    <div className="flex gap-2">
                        <select
                            value={filterChannel}
                            onChange={(e) => setFilterChannel(e.target.value)}
                            className="flex-1 bg-[#111] border border-[#333] rounded-lg px-2 py-1.5 text-xs text-zinc-300"
                        >
                            <option value="ALL">All Channels</option>
                            {Object.keys(channelIcons).map(ch => (
                                <option key={ch} value={ch}>{ch.replace("_", " ")}</option>
                            ))}
                        </select>
                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="flex-1 bg-[#111] border border-[#333] rounded-lg px-2 py-1.5 text-xs text-zinc-300"
                        >
                            <option value="ALL">All Status</option>
                            <option value="OPEN">Open</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="PENDING_CUSTOMER">Pending</option>
                            <option value="RESOLVED">Resolved</option>
                        </select>
                    </div>
                </div>

                {/* Complaint List */}
                <div className="flex-1 overflow-y-auto">
                    {filteredComplaints.map((complaint) => {
                        const Icon = channelIcons[complaint.channel] || MessageCircle;
                        const isSelected = selectedComplaint?.id === complaint.id;
                        
                        return (
                            <div
                                key={complaint.id}
                                onClick={() => selectComplaint(complaint)}
                                className={cn(
                                    "p-4 border-b border-[#1a1a1a] cursor-pointer transition-all",
                                    isSelected ? "bg-blue-500/10 border-l-2 border-l-blue-500" : "hover:bg-[#111]"
                                )}
                            >
                                <div className="flex items-start gap-3">
                                    <div className={cn(
                                        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                        complaint.severity === "CRITICAL" ? "bg-red-500" : 
                                        complaint.severity === "HIGH" ? "bg-orange-500" : "bg-zinc-700"
                                    )}>
                                        <Icon className="w-4 h-4 text-white" />
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-medium text-white text-sm truncate">{complaint.customer_name}</span>
                                            {complaint.is_vip && <Star className="w-3 h-3 text-amber-400 fill-amber-400 flex-shrink-0" />}
                                            {complaint.unread_count > 0 && (
                                                <span className="w-5 h-5 bg-blue-500 rounded-full text-[10px] text-white flex items-center justify-center flex-shrink-0">
                                                    {complaint.unread_count}
                                                </span>
                                            )}
                                        </div>
                                        
                                        <p className="text-xs text-zinc-300 line-clamp-1 mb-1">{complaint.subject}</p>
                                        
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={cn("px-1.5 py-0.5 rounded text-[10px]", sentimentColors[complaint.sentiment])}>
                                                {complaint.sentiment.replace("_", " ")}
                                            </span>
                                            <span className={cn("px-1.5 py-0.5 rounded text-[10px] border", severityColors[complaint.severity])}>
                                                {complaint.severity}
                                            </span>
                                            <span className="text-[10px] text-zinc-600">{complaint.id}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-col items-end gap-1 text-[10px] text-zinc-500 flex-shrink-0">
                                        <Clock className="w-3 h-3" />
                                        {new Date(complaint.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Right: Detail View */}
            <div className="flex-1 bg-[#0d0d0d] flex flex-col">
                {selectedComplaint ? (
                    <>
                        {/* Ticket Header */}
                        <div className="p-5 border-b border-[#222] bg-[#0a0a0a]">
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="flex items-center gap-3 mb-2">
                                        <h2 className="text-xl font-bold text-white">{selectedComplaint.id}</h2>
                                        <span className={cn("px-2 py-1 rounded text-xs", severityColors[selectedComplaint.severity])}>
                                            {selectedComplaint.severity}
                                        </span>
                                        <span className={cn("px-2 py-1 rounded text-xs", sentimentColors[selectedComplaint.sentiment])}>
                                            {selectedComplaint.sentiment.replace("_", " ")}
                                        </span>
                                    </div>
                                    <p className="text-zinc-300">{selectedComplaint.subject}</p>
                                </div>
                                
                                <div className="flex items-center gap-4">
                                    <div className="text-right">
                                        <div className="flex items-center gap-2 text-sm text-white">
                                            {selectedComplaint.is_vip && <Star className="w-4 h-4 text-amber-400 fill-amber-400" />}
                                            {selectedComplaint.customer_name}
                                        </div>
                                        <div className="text-xs text-zinc-500">{selectedComplaint.customer_phone}</div>
                                        <div className="text-xs text-blue-400">{selectedComplaint.customer_segment}</div>
                                    </div>
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                                        {selectedComplaint.customer_name.charAt(0)}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Info Row */}
                            <div className="flex items-center gap-6 mt-4 text-xs text-zinc-500">
                                <span className="flex items-center gap-1.5">
                                    <ChannelIcon className="w-3.5 h-3.5" />
                                    {selectedComplaint.channel.replace("_", " ")}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    {selectedComplaint.product_category}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5" />
                                    Created {selectedComplaint.created_at.toLocaleDateString()}
                                </span>
                                <span className={cn(
                                    "px-2 py-0.5 rounded",
                                    selectedComplaint.status === "RESOLVED" ? "bg-emerald-500/20 text-emerald-400" :
                                    selectedComplaint.status === "IN_PROGRESS" ? "bg-blue-500/20 text-blue-400" :
                                    "bg-amber-500/20 text-amber-400"
                                )}>
                                    {selectedComplaint.status.replace("_", " ")}
                                </span>
                            </div>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-5">
                            {/* AI Summary Card */}
                            <div className="bg-gradient-to-r from-purple-900/20 to-indigo-900/20 border border-purple-500/30 rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-3">
                                    <Zap className="w-4 h-4 text-purple-400" />
                                    <span className="text-sm font-medium text-purple-300">AI Summary</span>
                                </div>
                                <p className="text-sm text-zinc-300 leading-relaxed">{selectedComplaint.ai_summary}</p>
                            </div>

                            {/* Last Message */}
                            <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                <div className="flex items-center gap-2 mb-3">
                                    <MessageCircle className="w-4 h-4 text-zinc-400" />
                                    <span className="text-sm font-medium text-zinc-300">Last Customer Message</span>
                                    <span className="text-xs text-zinc-600">{selectedComplaint.updated_at.toLocaleString()}</span>
                                </div>
                                <p className="text-sm text-white leading-relaxed">{selectedComplaint.last_message}</p>
                            </div>

                            {/* Suggested Reply */}
                            <div className="bg-gradient-to-r from-emerald-900/20 to-teal-900/20 border border-emerald-500/30 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-emerald-400" />
                                        <span className="text-sm font-medium text-emerald-300">AI Suggested Reply</span>
                                    </div>
                                    <button className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300">
                                        <RotateCw className="w-3 h-3" />
                                        Regenerate
                                    </button>
                                </div>
                                <textarea
                                    value={editReply}
                                    onChange={(e) => setEditReply(e.target.value)}
                                    className="w-full bg-[#0d0d0d] border border-[#333] rounded-lg px-4 py-3 text-sm text-white resize-none h-24 focus:outline-none focus:border-emerald-500"
                                />
                                <div className="flex justify-end gap-2 mt-3">
                                    <button className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-sm transition flex items-center gap-2">
                                        <Edit3 className="w-3.5 h-3.5" />
                                        Edit More
                                    </button>
                                    <button className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-sm transition flex items-center gap-2">
                                        <Send className="w-3.5 h-3.5" />
                                        Send Reply
                                    </button>
                                </div>
                            </div>

                            {/* Quick Actions */}
                            <div className="grid grid-cols-4 gap-3">
                                <button className="bg-[#111] hover:bg-[#1a1a1a] border border-[#222] rounded-xl p-4 text-center transition">
                                    <Phone className="w-5 h-5 text-blue-400 mx-auto mb-2" />
                                    <span className="text-xs text-zinc-400">Call Customer</span>
                                </button>
                                <button className="bg-[#111] hover:bg-[#1a1a1a] border border-[#222] rounded-xl p-4 text-center transition">
                                    <ArrowUpRight className="w-5 h-5 text-orange-400 mx-auto mb-2" />
                                    <span className="text-xs text-zinc-400">Escalate</span>
                                </button>
                                <button className="bg-[#111] hover:bg-[#1a1a1a] border border-[#222] rounded-xl p-4 text-center transition">
                                    <User className="w-5 h-5 text-purple-400 mx-auto mb-2" />
                                    <span className="text-xs text-zinc-400">View 360°</span>
                                </button>
                                <button className="bg-[#111] hover:bg-[#1a1a1a] border border-[#222] rounded-xl p-4 text-center transition">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-2" />
                                    <span className="text-xs text-zinc-400">Mark Resolved</span>
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-zinc-600">
                        <div className="text-center">
                            <Inbox className="w-16 h-16 mx-auto mb-4 opacity-30" />
                            <p className="text-lg">Select a complaint to view details</p>
                            <p className="text-sm mt-2">Use search or filters to find specific tickets</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
