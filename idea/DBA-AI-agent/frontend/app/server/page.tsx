"use client";

import { useEffect, useState, useCallback } from "react";
import { 
    UserCircle, Search, Phone, Mail, MessageCircle, 
    Clock, TrendingUp, TrendingDown, Minus, AlertTriangle,
    CreditCard, Building2, FileText, ChevronRight,
    Smartphone, PhoneCall, X, Star, Shield
} from "lucide-react";
import ReactECharts from "echarts-for-react";
import { cn } from "@/lib/utils";

// Mock customer data
const MOCK_CUSTOMERS = [
    {
        id: "CUST-000001",
        name: "Rajesh Kumar",
        phone: "+91 98765 43210",
        email: "rajesh.kumar@email.com",
        segment: "PREMIUM",
        is_vip: true,
        relationship_since: "2019-03-15",
        total_value: 1250000,
        risk_score: 15,
        nps_score: 9,
        language: "hi",
        preferred_channel: "WHATSAPP",
        active_complaints: 0,
        total_interactions: 47,
        avg_sentiment: 0.72,
        products: ["Savings Account", "Credit Card", "FD", "Mutual Funds"],
        tags: ["digital_first", "high_value", "responsive"]
    },
    {
        id: "CUST-000002", 
        name: "Priya Sharma",
        phone: "+91 87654 32109",
        email: "priya.sharma@email.com",
        segment: "MASS_AFFLUENT",
        is_vip: false,
        relationship_since: "2021-06-22",
        total_value: 450000,
        risk_score: 68,
        nps_score: 4,
        language: "en",
        preferred_channel: "APP_CHAT",
        active_complaints: 2,
        total_interactions: 23,
        avg_sentiment: -0.35,
        products: ["Savings Account", "Debit Card", "Personal Loan"],
        tags: ["at_risk", "frequent_complainer"]
    },
    {
        id: "CUST-000003",
        name: "Amit Singh",
        phone: "+91 76543 21098",
        email: "amit.singh@email.com",
        segment: "RETAIL",
        is_vip: false,
        relationship_since: "2022-01-10",
        total_value: 125000,
        risk_score: 35,
        nps_score: 7,
        language: "hi",
        preferred_channel: "VOICE_CALL",
        active_complaints: 1,
        total_interactions: 12,
        avg_sentiment: 0.15,
        products: ["Savings Account", "Debit Card"],
        tags: ["branch_pref", "new_customer"]
    },
    {
        id: "CUST-000004",
        name: "Sunita Verma",
        phone: "+91 65432 10987",
        email: "sunita.verma@email.com",
        segment: "SME",
        is_vip: true,
        relationship_since: "2018-09-05",
        total_value: 3500000,
        risk_score: 22,
        nps_score: 8,
        language: "hi",
        preferred_channel: "EMAIL",
        active_complaints: 0,
        total_interactions: 89,
        avg_sentiment: 0.65,
        products: ["Current Account", "OD Facility", "Trade Finance", "Corporate Card"],
        tags: ["business", "high_value", "loyal"]
    }
];

// Mock interaction history
function generateInteractions(customerId: string) {
    const channels = ["APP_CHAT", "WHATSAPP", "EMAIL", "VOICE_CALL", "BRANCH"];
    const intents = ["ACCOUNT_INQUIRY", "TRANSACTION_DISPUTE", "CARD_SERVICES", "LOAN_INQUIRY", "COMPLAINT"];
    const sentiments = ["POSITIVE", "NEUTRAL", "NEGATIVE", "VERY_NEGATIVE"];
    
    return Array.from({ length: 15 }, (_, i) => ({
        id: `INT-${customerId}-${i}`,
        channel: channels[Math.floor(Math.random() * channels.length)],
        intent: intents[Math.floor(Math.random() * intents.length)],
        sentiment: sentiments[Math.floor(Math.random() * sentiments.length)],
        summary: [
            "Customer inquired about account balance",
            "Reported unauthorized transaction",
            "Requested new debit card",
            "Asked about loan eligibility",
            "Filed complaint about service delay",
            "Updated contact information",
            "Inquired about FD rates"
        ][Math.floor(Math.random() * 7)],
        timestamp: new Date(Date.now() - (i * 86400000 * Math.random() * 3)),
        resolved: Math.random() > 0.2
    }));
}

const CHANNEL_ICONS: Record<string, any> = {
    APP_CHAT: Smartphone,
    WHATSAPP: MessageCircle,
    EMAIL: Mail,
    VOICE_CALL: PhoneCall,
    BRANCH: Building2
};

const SENTIMENT_CONFIG: Record<string, { color: string; icon: any }> = {
    VERY_POSITIVE: { color: "text-emerald-400", icon: TrendingUp },
    POSITIVE: { color: "text-green-400", icon: TrendingUp },
    NEUTRAL: { color: "text-gray-400", icon: Minus },
    NEGATIVE: { color: "text-orange-400", icon: TrendingDown },
    VERY_NEGATIVE: { color: "text-red-500", icon: TrendingDown }
};

export default function Customer360Page() {
    const [searchQuery, setSearchQuery] = useState("");
    const [customers, setCustomers] = useState(MOCK_CUSTOMERS);
    const [selectedCustomer, setSelectedCustomer] = useState<typeof MOCK_CUSTOMERS[0] | null>(null);
    const [interactions, setInteractions] = useState<any[]>([]);

    const handleSearch = useCallback((query: string) => {
        setSearchQuery(query);
        if (!query.trim()) {
            setCustomers(MOCK_CUSTOMERS);
            return;
        }
        const filtered = MOCK_CUSTOMERS.filter(c => 
            c.name.toLowerCase().includes(query.toLowerCase()) ||
            c.phone.includes(query) ||
            c.id.toLowerCase().includes(query.toLowerCase())
        );
        setCustomers(filtered);
    }, []);

    const handleSelectCustomer = (customer: typeof MOCK_CUSTOMERS[0]) => {
        setSelectedCustomer(customer);
        setInteractions(generateInteractions(customer.id));
    };

    // Sentiment trend chart for selected customer
    const sentimentTrendOption = {
        backgroundColor: "transparent",
        tooltip: { trigger: "axis" },
        grid: { top: 20, right: 20, bottom: 30, left: 40 },
        xAxis: { 
            type: "category", 
            data: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
            axisLabel: { color: "#666" },
            axisLine: { lineStyle: { color: "#333" } }
        },
        yAxis: { 
            type: "value", 
            min: -1, 
            max: 1,
            axisLabel: { color: "#666" },
            splitLine: { lineStyle: { color: "#222" } }
        },
        series: [{
            type: "line",
            smooth: true,
            data: [0.2, 0.4, -0.1, 0.3, 0.6, selectedCustomer?.avg_sentiment || 0],
            areaStyle: { 
                opacity: 0.3,
                color: {
                    type: "linear",
                    x: 0, y: 0, x2: 0, y2: 1,
                    colorStops: [
                        { offset: 0, color: "#8b5cf6" },
                        { offset: 1, color: "transparent" }
                    ]
                }
            },
            lineStyle: { color: "#8b5cf6", width: 2 },
            itemStyle: { color: "#8b5cf6" }
        }]
    };

    return (
        <div className="p-6 space-y-6 max-w-[1800px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                        <UserCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Customer 360°</h1>
                        <p className="text-sm text-zinc-500">Complete customer profile and interaction history</p>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="Search by name, phone number, or customer ID..."
                    className="w-full bg-[#111] border border-[#222] rounded-xl pl-12 pr-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-violet-500 transition"
                />
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* Customer List */}
                <div className="col-span-4 space-y-3">
                    <div className="text-sm text-zinc-500 mb-2">{customers.length} customers found</div>
                    {customers.map(customer => (
                        <div
                            key={customer.id}
                            onClick={() => handleSelectCustomer(customer)}
                            className={cn(
                                "bg-[#111] border rounded-xl p-4 cursor-pointer transition-all",
                                selectedCustomer?.id === customer.id 
                                    ? "border-violet-500 shadow-lg shadow-violet-500/10" 
                                    : "border-[#222] hover:border-zinc-700"
                            )}
                        >
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center text-white font-bold",
                                        customer.risk_score > 50 ? "bg-red-500" : customer.is_vip ? "bg-amber-500" : "bg-violet-500"
                                    )}>
                                        {customer.name.charAt(0)}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-white">{customer.name}</span>
                                            {customer.is_vip && <Star className="w-3 h-3 text-amber-400 fill-amber-400" />}
                                        </div>
                                        <div className="text-xs text-zinc-500">{customer.id}</div>
                                    </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-zinc-600" />
                            </div>
                            
                            <div className="flex items-center gap-2 text-xs mb-2">
                                <Phone className="w-3 h-3 text-zinc-500" />
                                <span className="text-zinc-400">{customer.phone}</span>
                            </div>
                            
                            <div className="flex flex-wrap gap-1">
                                <span className={cn(
                                    "px-2 py-0.5 rounded text-[10px] font-medium",
                                    customer.segment === "PREMIUM" ? "bg-amber-500/20 text-amber-400" :
                                    customer.segment === "SME" ? "bg-blue-500/20 text-blue-400" :
                                    "bg-zinc-700 text-zinc-400"
                                )}>
                                    {customer.segment}
                                </span>
                                {customer.active_complaints > 0 && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-500/20 text-red-400">
                                        {customer.active_complaints} complaints
                                    </span>
                                )}
                                {customer.risk_score > 50 && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-orange-500/20 text-orange-400">
                                        AT RISK
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Customer Detail View */}
                <div className="col-span-8">
                    {selectedCustomer ? (
                        <div className="space-y-4">
                            {/* Profile Header */}
                            <div className="bg-gradient-to-r from-violet-900/50 to-purple-900/30 border border-violet-500/30 rounded-xl p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={cn(
                                            "w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold text-white",
                                            selectedCustomer.risk_score > 50 ? "bg-red-500" : selectedCustomer.is_vip ? "bg-amber-500" : "bg-violet-500"
                                        )}>
                                            {selectedCustomer.name.charAt(0)}
                                        </div>
                                        <div>
                                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                                {selectedCustomer.name}
                                                {selectedCustomer.is_vip && <Star className="w-5 h-5 text-amber-400 fill-amber-400" />}
                                            </h2>
                                            <p className="text-sm text-zinc-400">{selectedCustomer.id}</p>
                                            <div className="flex items-center gap-4 mt-2 text-sm">
                                                <span className="flex items-center gap-1 text-zinc-400">
                                                    <Phone className="w-3 h-3" /> {selectedCustomer.phone}
                                                </span>
                                                <span className="flex items-center gap-1 text-zinc-400">
                                                    <Mail className="w-3 h-3" /> {selectedCustomer.email}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium rounded-lg transition">
                                        Contact Customer
                                    </button>
                                </div>
                            </div>

                            {/* KPI Cards */}
                            <div className="grid grid-cols-4 gap-4">
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <div className="text-xs text-zinc-500 mb-1">Relationship Value</div>
                                    <div className="text-2xl font-bold text-emerald-400">₹{(selectedCustomer.total_value / 100000).toFixed(1)}L</div>
                                </div>
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <div className="text-xs text-zinc-500 mb-1">NPS Score</div>
                                    <div className={cn("text-2xl font-bold", 
                                        selectedCustomer.nps_score >= 9 ? "text-emerald-400" :
                                        selectedCustomer.nps_score >= 7 ? "text-amber-400" : "text-red-400"
                                    )}>{selectedCustomer.nps_score}/10</div>
                                </div>
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <div className="text-xs text-zinc-500 mb-1">Risk Score</div>
                                    <div className={cn("text-2xl font-bold",
                                        selectedCustomer.risk_score > 70 ? "text-red-400" :
                                        selectedCustomer.risk_score > 40 ? "text-orange-400" : "text-emerald-400"
                                    )}>{selectedCustomer.risk_score}%</div>
                                </div>
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <div className="text-xs text-zinc-500 mb-1">Total Interactions</div>
                                    <div className="text-2xl font-bold text-blue-400">{selectedCustomer.total_interactions}</div>
                                </div>
                            </div>

                            {/* Products & Sentiment */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <h3 className="text-sm font-semibold text-zinc-300 mb-3">Products Held</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedCustomer.products.map((product, i) => (
                                            <span key={i} className="px-3 py-1.5 bg-violet-500/10 text-violet-400 rounded-lg text-sm">
                                                {product}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                    <h3 className="text-sm font-semibold text-zinc-300 mb-3">Sentiment Trend</h3>
                                    <ReactECharts option={sentimentTrendOption} style={{ height: 120 }} />
                                </div>
                            </div>

                            {/* Interaction Timeline */}
                            <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                                <h3 className="text-sm font-semibold text-zinc-300 mb-4">Interaction Timeline</h3>
                                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                                    {interactions.map((interaction, i) => {
                                        const ChannelIcon = CHANNEL_ICONS[interaction.channel] || MessageCircle;
                                        const sentimentConfig = SENTIMENT_CONFIG[interaction.sentiment] || SENTIMENT_CONFIG.NEUTRAL;
                                        const SentimentIcon = sentimentConfig.icon;
                                        
                                        return (
                                            <div key={interaction.id} className="flex items-start gap-3 p-3 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a]">
                                                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0">
                                                    <ChannelIcon className="w-4 h-4 text-zinc-400" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="text-sm font-medium text-zinc-300">{interaction.intent.replace(/_/g, " ")}</span>
                                                        <span className={cn("flex items-center gap-1 text-xs", sentimentConfig.color)}>
                                                            <SentimentIcon className="w-3 h-3" />
                                                            {interaction.sentiment}
                                                        </span>
                                                        {interaction.resolved && (
                                                            <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] rounded">RESOLVED</span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-zinc-500">{interaction.summary}</p>
                                                    <div className="flex items-center gap-2 mt-1 text-xs text-zinc-600">
                                                        <Clock className="w-3 h-3" />
                                                        {interaction.timestamp.toLocaleDateString()} {interaction.timestamp.toLocaleTimeString()}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center bg-[#111] border border-[#222] rounded-xl">
                            <div className="text-center">
                                <UserCircle className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
                                <p className="text-zinc-500">Select a customer to view their 360° profile</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
