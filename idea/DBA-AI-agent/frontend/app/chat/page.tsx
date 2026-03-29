"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, MessageSquare, AlertTriangle, Bot, Trash2, User, Flag, Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface OmniSyncMessage {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    intent?: string;
    sentiment?: string;
    sentimentScore?: number;
    language?: string;
    suggestedReplies?: string[];
    action?: string;
    escalated?: boolean;
    processingTimeMs?: number;
    error?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function ChatPage() {
    const [messages, setMessages] = useState<OmniSyncMessage[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [customerId] = useState("CUST-000001");
    const [sessionId] = useState(() => `session-${Date.now()}`);
    const [selectedLanguage, setSelectedLanguage] = useState<"en" | "hi" | "bho">("en");

    const messagesEndRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMsg: OmniSyncMessage = {
            id: Date.now().toString(),
            role: "user",
            content: input.trim(),
        };

        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setIsLoading(true);

        try {
            const res = await fetch(`${API_BASE}/chat/message`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: userMsg.content,
                    customer_id: customerId,
                    channel: "APP_CHAT",
                    session_id: sessionId,
                    language_hint: selectedLanguage
                })
            });
            
            if (!res.ok) throw new Error(`API Error: ${res.status}`);
            const data = await res.json();

            const aiMsg: OmniSyncMessage = {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content: data.response || "I'm here to help. How can I assist you today?",
                intent: data.intent_detected,
                sentiment: data.sentiment_detected,
                sentimentScore: data.sentiment_score,
                language: data.response_language,
                suggestedReplies: data.suggested_replies,
                action: data.action_taken,
                escalated: data.escalation_triggered,
                processingTimeMs: data.processing_time_ms
            };

            setMessages((prev) => [...prev, aiMsg]);
        } catch (error: any) {
            // Fallback mock response for demo
            const mockResponse: OmniSyncMessage = {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content: getMockResponse(userMsg.content, selectedLanguage),
                intent: "GENERAL_SUPPORT",
                sentiment: "NEUTRAL",
                sentimentScore: 0.0,
                language: selectedLanguage,
                suggestedReplies: getMockSuggestions(selectedLanguage),
                action: "AUTO_REPLY",
                escalated: false,
                processingTimeMs: 120
            };
            setMessages((prev) => [...prev, mockResponse]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleClear = () => {
        setMessages([]);
    };

    const handleSuggestionClick = (suggestion: string) => {
        setInput(suggestion);
    };

    return (
        <div className="flex flex-col h-screen w-full bg-[#0a0a0a]">
            {/* Chat Header */}
            <div className="flex-none p-4 border-b border-[#222] bg-[#111] flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <div className="bg-purple-500/10 p-2 rounded-lg">
                        <MessageSquare className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-zinc-100">OmniSync Chat</h1>
                        <p className="text-xs text-zinc-400">AI-powered customer service • {customerId}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Languages className="w-4 h-4 text-zinc-500" />
                        <select
                            value={selectedLanguage}
                            onChange={(e) => setSelectedLanguage(e.target.value as "en" | "hi" | "bho")}
                            className="bg-zinc-800 text-zinc-300 text-sm rounded px-2 py-1 border border-zinc-700 focus:outline-none focus:border-purple-500"
                        >
                            <option value="en">English</option>
                            <option value="hi">हिंदी (Hindi)</option>
                            <option value="bho">भोजपुरी (Bhojpuri)</option>
                        </select>
                    </div>
                    <button
                        onClick={handleClear}
                        className="p-2 text-zinc-400 hover:text-red-400 transition"
                        title="Clear Conversation"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Scrollable Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
                {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-zinc-500 space-y-4">
                        <Bot className="w-16 h-16 opacity-20" />
                        <div className="text-center">
                            <p className="text-lg font-medium text-zinc-400">Welcome to OmniSync</p>
                            <p className="text-sm">How can I assist you with your banking needs today?</p>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs justify-center max-w-lg">
                            <span className="bg-zinc-800 px-3 py-1.5 rounded-full cursor-pointer hover:bg-purple-900/50 hover:text-purple-300 transition" onClick={() => setInput("Check my account balance")}>
                                💳 Check account balance
                            </span>
                            <span className="bg-zinc-800 px-3 py-1.5 rounded-full cursor-pointer hover:bg-purple-900/50 hover:text-purple-300 transition" onClick={() => setInput("I have a transaction dispute")}>
                                ⚠️ Report transaction dispute
                            </span>
                            <span className="bg-zinc-800 px-3 py-1.5 rounded-full cursor-pointer hover:bg-purple-900/50 hover:text-purple-300 transition" onClick={() => setInput("मुझे लोन के बारे में जानकारी चाहिए")}>
                                🏦 Loan inquiry (Hindi)
                            </span>
                            <span className="bg-zinc-800 px-3 py-1.5 rounded-full cursor-pointer hover:bg-purple-900/50 hover:text-purple-300 transition" onClick={() => setInput("Block my credit card")}>
                                🔒 Block credit card
                            </span>
                        </div>
                    </div>
                )}

                {messages.map((msg) => (
                    <div key={msg.id} className={cn("flex w-full", msg.role === "user" ? "justify-end" : "justify-start")}>
                        <div className={cn(
                            "max-w-[85%] rounded-xl p-5",
                            msg.role === "user" 
                                ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white" 
                                : "bg-[#111] border border-[#222] text-zinc-200"
                        )}>
                            {/* Avatar for Assistant */}
                            {msg.role === "assistant" && (
                                <div className="flex items-center gap-2 mb-3">
                                    <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center">
                                        <Bot className="w-4 h-4 text-purple-400" />
                                    </div>
                                    <span className="text-xs text-zinc-500">OmniSync AI</span>
                                    {msg.processingTimeMs && (
                                        <span className="text-[10px] text-zinc-600 ml-auto">
                                            {msg.processingTimeMs}ms
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Error Rendering */}
                            {msg.error && (
                                <div className="mb-4 bg-red-950/30 border border-red-900/50 p-4 rounded text-red-400 flex items-start gap-3">
                                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                    <p className="text-sm leading-relaxed">{msg.error}</p>
                                </div>
                            )}

                            {/* Escalation Alert */}
                            {msg.escalated && (
                                <div className="mb-3 bg-orange-950/30 border border-orange-800/50 p-3 rounded flex items-center gap-2">
                                    <Flag className="w-4 h-4 text-orange-400" />
                                    <span className="text-sm text-orange-300">This conversation has been escalated to a human agent.</span>
                                </div>
                            )}

                            {/* Core Text Content */}
                            {msg.content && (
                                <div className="prose prose-invert max-w-none text-[15px] leading-relaxed">
                                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                                </div>
                            )}

                            {/* AI Metadata for Assistant */}
                            {msg.role === "assistant" && (msg.intent || msg.sentiment) && (
                                <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap gap-2 text-xs">
                                    {msg.intent && (
                                        <span className="px-2 py-1 bg-blue-500/10 text-blue-400 rounded">
                                            🎯 {msg.intent.replace(/_/g, " ")}
                                        </span>
                                    )}
                                    {msg.sentiment && (
                                        <span className={cn(
                                            "px-2 py-1 rounded",
                                            msg.sentiment === "VERY_NEGATIVE" || msg.sentiment === "NEGATIVE" 
                                                ? "bg-red-500/10 text-red-400"
                                                : msg.sentiment === "POSITIVE" || msg.sentiment === "VERY_POSITIVE"
                                                ? "bg-green-500/10 text-green-400"
                                                : "bg-zinc-700 text-zinc-400"
                                        )}>
                                            {msg.sentiment === "POSITIVE" || msg.sentiment === "VERY_POSITIVE" ? "😊" : 
                                             msg.sentiment === "NEGATIVE" || msg.sentiment === "VERY_NEGATIVE" ? "😠" : "😐"} {msg.sentiment}
                                        </span>
                                    )}
                                    {msg.language && (
                                        <span className="px-2 py-1 bg-purple-500/10 text-purple-400 rounded uppercase">
                                            🌐 {msg.language}
                                        </span>
                                    )}
                                    {msg.action && (
                                        <span className="px-2 py-1 bg-zinc-700 text-zinc-400 rounded">
                                            ⚡ {msg.action.replace(/_/g, " ")}
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Suggested Replies */}
                            {msg.suggestedReplies && msg.suggestedReplies.length > 0 && (
                                <div className="mt-4 pt-3 border-t border-zinc-800">
                                    <p className="text-xs text-zinc-500 mb-2">Quick replies:</p>
                                    <div className="flex flex-wrap gap-2">
                                        {msg.suggestedReplies.map((reply, i) => (
                                            <button
                                                key={i}
                                                onClick={() => handleSuggestionClick(reply)}
                                                className="px-3 py-1.5 bg-zinc-800 text-zinc-300 text-sm rounded-full hover:bg-purple-900/50 hover:text-purple-300 transition"
                                            >
                                                {reply}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-[#111] border border-[#222] p-4 rounded-lg flex items-center space-x-3 text-zinc-400">
                            <Loader2 className="w-5 h-5 animate-spin text-purple-500" />
                            <span className="text-sm font-medium animate-pulse">Analyzing your request...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Form Footer */}
            <div className="flex-none p-4 md:p-6 bg-[#0a0a0a] border-t border-[#222]">
                <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={selectedLanguage === "hi" ? "अपना प्रश्न यहाँ लिखें..." : selectedLanguage === "bho" ? "आपन सवाल इहाँ लिखीं..." : "Type your message here..."}
                        className="w-full bg-[#111] border border-[#333] text-white rounded-xl pl-4 pr-14 py-4 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-shadow"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || !input.trim()}
                        className="absolute right-2 top-2 bottom-2 p-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                        <Send className="w-5 h-5 ml-1" />
                    </button>
                </form>
            </div>
        </div>
    );
}

// Mock responses for demo when API is not available
function getMockResponse(input: string, lang: "en" | "hi" | "bho"): string {
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes("balance") || lowerInput.includes("बैलेंस")) {
        if (lang === "hi") return "आपके खाते का वर्तमान शेष ₹45,230.50 है। आपका अंतिम लेनदेन 15 जनवरी को ₹2,500 का था।";
        if (lang === "bho") return "रउआ खाता में अभी ₹45,230.50 बाटे। पिछला लेनदेन 15 जनवरी के ₹2,500 के रहे।";
        return "Your current account balance is ₹45,230.50. Your last transaction was ₹2,500 on January 15th.";
    }
    
    if (lowerInput.includes("dispute") || lowerInput.includes("fraud") || lowerInput.includes("धोखाधड़ी")) {
        if (lang === "hi") return "मैं समझता हूं कि आप एक लेनदेन विवाद की रिपोर्ट करना चाहते हैं। यह एक गंभीर मामला है और मैं इसे उच्च प्राथमिकता के रूप में चिह्नित कर रहा हूं। हमारी धोखाधड़ी टीम जल्द ही आपसे संपर्क करेगी।";
        return "I understand you want to report a transaction dispute. This is a serious matter and I'm marking it as high priority. Our fraud investigation team will contact you within 2 hours. In the meantime, would you like me to temporarily block your card?";
    }
    
    if (lowerInput.includes("loan") || lowerInput.includes("लोन")) {
        if (lang === "hi") return "आपकी प्रोफ़ाइल के आधार पर, आप ₹5 लाख तक के पर्सनल लोन के लिए योग्य हैं। वर्तमान ब्याज दर 10.5% प्रति वर्ष से शुरू होती है। क्या आप आवेदन प्रक्रिया शुरू करना चाहेंगे?";
        return "Based on your profile, you're eligible for a personal loan up to ₹5 lakhs at competitive rates starting from 10.5% p.a. Would you like me to initiate the application process?";
    }
    
    if (lowerInput.includes("block") || lowerInput.includes("card")) {
        return "I can help you block your card immediately. For security verification, please confirm the last 4 digits of your card number, and I'll process this right away.";
    }
    
    // Default response
    if (lang === "hi") return "धन्यवाद आपके संदेश के लिए। मैं आपकी बैंकिंग आवश्यकताओं में आपकी सहायता करने के लिए यहां हूं। कृपया मुझे बताएं कि मैं आपकी कैसे मदद कर सकता हूं।";
    if (lang === "bho") return "रउआ संदेश खातिर धन्यवाद। हम रउआ के बैंकिंग काम में मदद करे खातिर इहाँ बानी। बताईं, का मदद करीं?";
    return "Thank you for reaching out. I'm here to help with your banking needs. Could you please provide more details about your query?";
}

function getMockSuggestions(lang: "en" | "hi" | "bho"): string[] {
    if (lang === "hi") return ["खाता शेष देखें", "हाल के लेनदेन", "शिकायत दर्ज करें"];
    if (lang === "bho") return ["खाता के बैलेंस देखीं", "पिछला लेनदेन", "शिकायत करीं"];
    return ["Check my balance", "View recent transactions", "File a complaint"];
}
