"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { 
    Activity, MessageCircle, Phone, Mail, Smartphone, 
    Building2, Headphones, Volume2, AlertTriangle,
    TrendingUp, TrendingDown, Minus, Zap, RefreshCw,
    Play, Pause, Filter
} from "lucide-react";
import { cn } from "@/lib/utils";

// Channel configuration
const CHANNELS = {
    APP_CHAT: { icon: Smartphone, color: "text-blue-400", bg: "bg-blue-500/10", label: "App Chat" },
    WHATSAPP: { icon: MessageCircle, color: "text-green-400", bg: "bg-green-500/10", label: "WhatsApp" },
    EMAIL: { icon: Mail, color: "text-purple-400", bg: "bg-purple-500/10", label: "Email" },
    VOICE_CALL: { icon: Phone, color: "text-amber-400", bg: "bg-amber-500/10", label: "Voice Call" },
    BRANCH: { icon: Building2, color: "text-cyan-400", bg: "bg-cyan-500/10", label: "Branch" },
    AGENT_INPUT: { icon: Headphones, color: "text-orange-400", bg: "bg-orange-500/10", label: "Agent" },
    IVR: { icon: Volume2, color: "text-pink-400", bg: "bg-pink-500/10", label: "IVR" },
};

const SENTIMENTS = {
    VERY_NEGATIVE: { color: "text-red-500", bg: "bg-red-500/20", icon: TrendingDown, label: "Very Negative" },
    NEGATIVE: { color: "text-orange-400", bg: "bg-orange-500/20", icon: TrendingDown, label: "Negative" },
    NEUTRAL: { color: "text-gray-400", bg: "bg-gray-500/20", icon: Minus, label: "Neutral" },
    POSITIVE: { color: "text-green-400", bg: "bg-green-500/20", icon: TrendingUp, label: "Positive" },
    VERY_POSITIVE: { color: "text-emerald-400", bg: "bg-emerald-500/20", icon: TrendingUp, label: "Very Positive" },
};

interface LiveMessage {
    id: string;
    channel: keyof typeof CHANNELS;
    customer_name: string;
    customer_id: string;
    message: string;
    sentiment: keyof typeof SENTIMENTS;
    intent: string;
    timestamp: Date;
    is_escalated: boolean;
    language: string;
}

// Mock message generator
function generateMockMessage(): LiveMessage {
    const channels = Object.keys(CHANNELS) as (keyof typeof CHANNELS)[];
    const sentiments = Object.keys(SENTIMENTS) as (keyof typeof SENTIMENTS)[];
    const intents = ["ACCOUNT_INQUIRY", "TRANSACTION_DISPUTE", "CARD_SERVICES", "LOAN_INQUIRY", "COMPLAINT", "FRAUD_REPORT", "PAYMENT_ISSUE"];
    const names = ["Rajesh Kumar", "Priya Sharma", "Amit Singh", "Sunita Verma", "Deepak Gupta", "Anjali Patel", "Vikram Yadav", "Neha Agarwal"];
    const messages = [
        "My account balance shows wrong amount",
        "मेरा ATM कार्ड काम नहीं कर रहा है",
        "UPI payment failed but money debited",
        "Need to update KYC documents urgently",
        "Credit card bill not showing correctly",
        "हम लोन के बारे में जानना चाहते हैं",
        "Unauthorized transaction on my account!",
        "Mobile banking app crashes frequently",
        "Want to close my fixed deposit",
        "हमार पइसा कहाँ गइल बा?",
        "EMI not deducted this month",
        "Cheque bounce charges query",
        "Need account statement for visa",
        "My debit card is stuck in ATM",
        "Interest rate seems too high"
    ];
    
    const channel = channels[Math.floor(Math.random() * channels.length)];
    const sentiment = Math.random() > 0.6 ? 
        sentiments[Math.floor(Math.random() * 2)] : // 40% negative
        sentiments[2 + Math.floor(Math.random() * 3)]; // 60% neutral/positive
    
    return {
        id: `MSG-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        channel,
        customer_name: names[Math.floor(Math.random() * names.length)],
        customer_id: `CUST-${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`,
        message: messages[Math.floor(Math.random() * messages.length)],
        sentiment,
        intent: intents[Math.floor(Math.random() * intents.length)],
        timestamp: new Date(),
        is_escalated: sentiment === "VERY_NEGATIVE" || Math.random() > 0.9,
        language: Math.random() > 0.7 ? "hi" : Math.random() > 0.9 ? "bho" : "en"
    };
}

export default function LiveFeedPage() {
    const [messages, setMessages] = useState<LiveMessage[]>([]);
    const [isPaused, setIsPaused] = useState(false);
    const [filter, setFilter] = useState<string>("ALL");
    const [stats, setStats] = useState({ total: 0, perMinute: 0, escalated: 0, negative: 0 });
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Generate initial messages
    useEffect(() => {
        const initial = Array.from({ length: 10 }, () => generateMockMessage());
        setMessages(initial);
    }, []);

    // Live message simulation - OPTIMIZED: slower interval, batch updates
    useEffect(() => {
        if (isPaused) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return;
        }

        intervalRef.current = setInterval(() => {
            const newMsg = generateMockMessage();
            setMessages(prev => [newMsg, ...prev.slice(0, 49)]); // Reduced max messages to 50
        }, 3000); // Fixed 3 second interval instead of random

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isPaused]);

    // Separate stats update - runs less frequently
    useEffect(() => {
        const statsInterval = setInterval(() => {
            setStats({
                total: messages.length,
                perMinute: messages.filter(m => Date.now() - m.timestamp.getTime() < 60000).length,
                escalated: messages.filter(m => m.is_escalated).length,
                negative: messages.filter(m => m.sentiment === "VERY_NEGATIVE" || m.sentiment === "NEGATIVE").length
            });
        }, 5000); // Update stats every 5 seconds

        return () => clearInterval(statsInterval);
    }, [messages.length]); // Only re-run when message count changes

    const filteredMessages = filter === "ALL" 
        ? messages 
        : filter === "ESCALATED" 
            ? messages.filter(m => m.is_escalated)
            : messages.filter(m => m.channel === filter);

    const ChannelIcon = ({ channel }: { channel: keyof typeof CHANNELS }) => {
        const config = CHANNELS[channel];
        const Icon = config.icon;
        return (
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", config.bg)}>
                <Icon className={cn("w-4 h-4", config.color)} />
            </div>
        );
    };

    return (
        <div className="p-6 space-y-6 max-w-[1800px] mx-auto h-screen flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                        <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                            Live Channel Activity
                            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                        </h1>
                        <p className="text-sm text-zinc-500">Real-time customer interactions across all channels</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-3">
                    {/* Stats */}
                    <div className="flex gap-2">
                        <div className="bg-[#111] border border-[#222] rounded-lg px-3 py-2">
                            <div className="text-[10px] text-zinc-500 uppercase">Rate</div>
                            <div className="text-lg font-bold text-blue-400">{stats.perMinute}/min</div>
                        </div>
                        <div className="bg-[#111] border border-[#222] rounded-lg px-3 py-2">
                            <div className="text-[10px] text-zinc-500 uppercase">Escalated</div>
                            <div className="text-lg font-bold text-red-400">{stats.escalated}</div>
                        </div>
                        <div className="bg-[#111] border border-[#222] rounded-lg px-3 py-2">
                            <div className="text-[10px] text-zinc-500 uppercase">Negative</div>
                            <div className="text-lg font-bold text-orange-400">{stats.negative}</div>
                        </div>
                    </div>
                    
                    {/* Controls */}
                    <button
                        onClick={() => setIsPaused(!isPaused)}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition",
                            isPaused 
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white" 
                                : "bg-red-600 hover:bg-red-500 text-white"
                        )}
                    >
                        {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        {isPaused ? "Resume" : "Pause"}
                    </button>
                </div>
            </div>

            {/* Channel Filters */}
            <div className="flex gap-2 flex-wrap flex-shrink-0">
                <button
                    onClick={() => setFilter("ALL")}
                    className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium transition",
                        filter === "ALL" ? "bg-violet-600 text-white" : "bg-[#1a1a1a] text-zinc-400 hover:text-white"
                    )}
                >
                    All Channels
                </button>
                {Object.entries(CHANNELS).map(([key, config]) => (
                    <button
                        key={key}
                        onClick={() => setFilter(key)}
                        className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5",
                            filter === key ? "bg-violet-600 text-white" : "bg-[#1a1a1a] text-zinc-400 hover:text-white"
                        )}
                    >
                        <config.icon className="w-3 h-3" />
                        {config.label}
                    </button>
                ))}
                <button
                    onClick={() => setFilter("ESCALATED")}
                    className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5",
                        filter === "ESCALATED" ? "bg-red-600 text-white" : "bg-[#1a1a1a] text-zinc-400 hover:text-white"
                    )}
                >
                    <AlertTriangle className="w-3 h-3" />
                    Escalated Only
                </button>
            </div>

            {/* Live Feed */}
            <div className="flex-1 bg-[#0d0d0d] border border-[#1a1a1a] rounded-xl overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-[#1a1a1a] flex items-center justify-between bg-[#111]">
                    <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        <span className="text-sm font-medium text-zinc-300">Live Stream</span>
                        <span className="text-xs text-zinc-500">({filteredMessages.length} messages)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                        Receiving...
                    </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                    {filteredMessages.map((msg, index) => {
                        const channelConfig = CHANNELS[msg.channel];
                        const sentimentConfig = SENTIMENTS[msg.sentiment];
                        const SentimentIcon = sentimentConfig.icon;
                        
                        return (
                            <div 
                                key={msg.id}
                                className={cn(
                                    "bg-[#111] border rounded-lg p-3 transition-all duration-300",
                                    index === 0 && !isPaused ? "animate-pulse border-violet-500/50 shadow-lg shadow-violet-500/10" : "border-[#1f1f1f]",
                                    msg.is_escalated && "border-l-2 border-l-red-500"
                                )}
                            >
                                <div className="flex items-start gap-3">
                                    <ChannelIcon channel={msg.channel} />
                                    
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-medium text-white text-sm">{msg.customer_name}</span>
                                            <span className="text-[10px] text-zinc-600 font-mono">{msg.customer_id}</span>
                                            <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", channelConfig.bg, channelConfig.color)}>
                                                {channelConfig.label}
                                            </span>
                                            {msg.is_escalated && (
                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/20 text-red-400 flex items-center gap-1">
                                                    <AlertTriangle className="w-2.5 h-2.5" /> ESCALATED
                                                </span>
                                            )}
                                        </div>
                                        
                                        <p className="text-sm text-zinc-300 mb-2">{msg.message}</p>
                                        
                                        <div className="flex items-center gap-3 text-[11px]">
                                            <span className={cn("flex items-center gap-1 px-2 py-0.5 rounded", sentimentConfig.bg, sentimentConfig.color)}>
                                                <SentimentIcon className="w-3 h-3" />
                                                {sentimentConfig.label}
                                            </span>
                                            <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400">
                                                {msg.intent.replace(/_/g, " ")}
                                            </span>
                                            <span className="text-zinc-600 uppercase">{msg.language}</span>
                                            <span className="text-zinc-600 ml-auto">
                                                {msg.timestamp.toLocaleTimeString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>
            </div>
        </div>
    );
}
