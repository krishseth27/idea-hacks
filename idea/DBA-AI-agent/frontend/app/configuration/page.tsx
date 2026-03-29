"use client";

import { useState, useRef, useEffect } from "react";
import { 
    Bot, Send, Loader2, User, Phone, Search,
    MessageCircle, CheckCircle2, AlertTriangle,
    ArrowRight, Headphones, Clock, Star
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: Date;
    intent?: string;
    sentiment?: string;
    escalated?: boolean;
}

interface CustomerProfile {
    id: string;
    name: string;
    phone: string;
    segment: string;
    is_vip: boolean;
    active_complaints: number;
    last_interaction: string;
    preferred_language: string;
}

// Mock customer lookup
const MOCK_CUSTOMERS: Record<string, CustomerProfile> = {
    "9876543210": {
        id: "CUST-000001",
        name: "Rajesh Kumar",
        phone: "+91 98765 43210",
        segment: "PREMIUM",
        is_vip: true,
        active_complaints: 0,
        last_interaction: "2 hours ago",
        preferred_language: "Hindi"
    },
    "8765432109": {
        id: "CUST-000002",
        name: "Priya Sharma",
        phone: "+91 87654 32109",
        segment: "MASS_AFFLUENT",
        is_vip: false,
        active_complaints: 2,
        last_interaction: "1 day ago",
        preferred_language: "English"
    }
};

// AI Response generator
function generateAIResponse(message: string, customer: CustomerProfile | null): { response: string; intent: string; escalate: boolean } {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes("balance") || lowerMessage.includes("बैलेंस")) {
        return {
            response: customer?.is_vip 
                ? `Good to see you, ${customer.name}! Your Premium Savings Account balance is ₹4,52,350.75. Your FD portfolio is worth ₹15,00,000. Would you like a detailed statement?`
                : "Your current account balance is ₹45,230.50. Your last transaction was ₹2,500 debit on January 15th.",
            intent: "ACCOUNT_INQUIRY",
            escalate: false
        };
    }
    
    if (lowerMessage.includes("fraud") || lowerMessage.includes("unauthorized") || lowerMessage.includes("stolen")) {
        return {
            response: "⚠️ I understand this is urgent. For your security, I'm immediately escalating this to our Fraud Investigation Team. Your card has been temporarily blocked. A specialist will call you within 5 minutes. Reference: FRD-2025-78432",
            intent: "FRAUD_REPORT",
            escalate: true
        };
    }
    
    if (lowerMessage.includes("loan") || lowerMessage.includes("लोन")) {
        return {
            response: `Based on your profile${customer ? `, ${customer.name}` : ''}, you're pre-approved for:\n\n• Personal Loan: Up to ₹5,00,000 at 10.5% p.a.\n• Home Loan: Up to ₹50,00,000 at 8.5% p.a.\n\nWould you like to proceed with an application?`,
            intent: "LOAN_INQUIRY",
            escalate: false
        };
    }
    
    if (lowerMessage.includes("complaint") || lowerMessage.includes("problem") || lowerMessage.includes("issue")) {
        if (customer?.active_complaints && customer.active_complaints > 0) {
            return {
                response: `I see you have ${customer.active_complaints} active complaint(s). Let me check the status for you. Would you like to:\n\n1. Check existing complaint status\n2. File a new complaint\n3. Speak with an agent`,
                intent: "COMPLAINT",
                escalate: false
            };
        }
        return {
            response: "I'm sorry to hear you're facing an issue. Could you please describe your concern in detail so I can assist you better or connect you with the right team?",
            intent: "COMPLAINT",
            escalate: false
        };
    }
    
    if (lowerMessage.includes("card") || lowerMessage.includes("atm")) {
        return {
            response: "I can help you with card services. Available options:\n\n• Block/Unblock card\n• Request new card\n• Change PIN\n• Report card issue\n\nWhat would you like to do?",
            intent: "CARD_SERVICES",
            escalate: false
        };
    }
    
    if (lowerMessage.includes("agent") || lowerMessage.includes("human") || lowerMessage.includes("talk to someone")) {
        return {
            response: "I'll connect you with a live agent right away. Your conversation history has been shared for context. Average wait time: 2 minutes.",
            intent: "ESCALATE_REQUEST",
            escalate: true
        };
    }
    
    return {
        response: `Thank you for reaching out${customer ? `, ${customer.name}` : ''}! I'm here to help with your banking needs. You can ask me about:\n\n• Account balance & statements\n• Fund transfers\n• Loans & credit cards\n• File complaints\n• General inquiries\n\nHow can I assist you today?`,
        intent: "GENERAL_SUPPORT",
        escalate: false
    };
}

export default function SelfServicePage() {
    const [phoneNumber, setPhoneNumber] = useState("");
    const [customer, setCustomer] = useState<CustomerProfile | null>(null);
    const [isVerified, setIsVerified] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handlePhoneLookup = () => {
        const cleanPhone = phoneNumber.replace(/\D/g, '').slice(-10);
        const foundCustomer = MOCK_CUSTOMERS[cleanPhone];
        
        if (foundCustomer) {
            setCustomer(foundCustomer);
            setIsVerified(true);
            setMessages([{
                id: "welcome",
                role: "assistant",
                content: `Welcome back, ${foundCustomer.name}! 🙏\n\nI can see your profile and recent activity. How may I assist you today?${foundCustomer.active_complaints > 0 ? `\n\n📋 Note: You have ${foundCustomer.active_complaints} active complaint(s) on record.` : ''}`,
                timestamp: new Date()
            }]);
        } else {
            setCustomer(null);
            setIsVerified(true);
            setMessages([{
                id: "welcome-new",
                role: "assistant",
                content: "Welcome to OmniSync360 Self-Service! 🏦\n\nI couldn't find an account with that number. You can still:\n\n• Check our services and offers\n• Get general information\n• Connect with an agent\n\nHow can I help you today?",
                timestamp: new Date()
            }]);
        }
    };

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;
        
        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: "user",
            content: input.trim(),
            timestamp: new Date()
        };
        
        setMessages(prev => [...prev, userMessage]);
        setInput("");
        setIsLoading(true);
        
        // Simulate AI processing
        await new Promise(r => setTimeout(r, 1000 + Math.random() * 1000));
        
        const { response, intent, escalate } = generateAIResponse(input, customer);
        
        const aiMessage: Message = {
            id: `ai-${Date.now()}`,
            role: "assistant",
            content: response,
            timestamp: new Date(),
            intent,
            escalated: escalate
        };
        
        setMessages(prev => [...prev, aiMessage]);
        setIsLoading(false);
    };

    const resetChat = () => {
        setPhoneNumber("");
        setCustomer(null);
        setIsVerified(false);
        setMessages([]);
    };

    return (
        <div className="p-6 max-w-[1200px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Self-Service Portal</h1>
                        <p className="text-sm text-zinc-500">Customer-facing AI assistant simulation</p>
                    </div>
                </div>
                {isVerified && (
                    <button
                        onClick={resetChat}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-sm transition"
                    >
                        New Session
                    </button>
                )}
            </div>

            {!isVerified ? (
                /* Phone Verification Screen */
                <div className="bg-[#111] border border-[#222] rounded-2xl p-8 max-w-md mx-auto mt-20">
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Phone className="w-10 h-10 text-white" />
                        </div>
                        <h2 className="text-xl font-bold text-white mb-2">Welcome to Self-Service</h2>
                        <p className="text-zinc-500 text-sm">Enter your registered mobile number to get personalized assistance</p>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">+91</span>
                            <input
                                type="tel"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                placeholder="98765 43210"
                                className="w-full bg-[#0d0d0d] border border-[#333] rounded-xl pl-12 pr-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                                maxLength={14}
                            />
                        </div>
                        
                        <button
                            onClick={handlePhoneLookup}
                            disabled={phoneNumber.replace(/\D/g, '').length < 10}
                            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-medium py-3 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            <Search className="w-4 h-4" />
                            Continue
                        </button>
                        
                        <p className="text-center text-xs text-zinc-600">
                            Demo numbers: 9876543210 (VIP) or 8765432109 (Regular)
                        </p>
                    </div>
                </div>
            ) : (
                /* Chat Interface */
                <div className="bg-[#111] border border-[#222] rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-200px)]">
                    {/* Customer Info Bar */}
                    {customer && (
                        <div className="px-4 py-3 bg-gradient-to-r from-emerald-900/30 to-teal-900/20 border-b border-emerald-500/20 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold">
                                    {customer.name.charAt(0)}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-medium text-white">{customer.name}</span>
                                        {customer.is_vip && <Star className="w-4 h-4 text-amber-400 fill-amber-400" />}
                                        <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs rounded">{customer.segment}</span>
                                    </div>
                                    <div className="text-xs text-zinc-500">{customer.phone} • Last: {customer.last_interaction}</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-500">Language: {customer.preferred_language}</span>
                            </div>
                        </div>
                    )}
                    
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.map((msg) => (
                            <div 
                                key={msg.id}
                                className={cn(
                                    "flex",
                                    msg.role === "user" ? "justify-end" : "justify-start"
                                )}
                            >
                                <div className={cn(
                                    "max-w-[80%] rounded-2xl px-4 py-3",
                                    msg.role === "user" 
                                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white"
                                        : "bg-[#1a1a1a] border border-[#2a2a2a] text-zinc-200"
                                )}>
                                    {msg.role === "assistant" && (
                                        <div className="flex items-center gap-2 mb-2">
                                            <Bot className="w-4 h-4 text-emerald-400" />
                                            <span className="text-xs text-emerald-400">OmniSync AI</span>
                                        </div>
                                    )}
                                    
                                    <p className="whitespace-pre-line text-sm">{msg.content}</p>
                                    
                                    {msg.escalated && (
                                        <div className="mt-3 pt-2 border-t border-orange-500/30 flex items-center gap-2">
                                            <Headphones className="w-4 h-4 text-orange-400" />
                                            <span className="text-xs text-orange-400">Escalating to live agent...</span>
                                        </div>
                                    )}
                                    
                                    {msg.role === "assistant" && msg.intent && (
                                        <div className="mt-2 flex items-center gap-2">
                                            <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-[10px]">
                                                {msg.intent.replace(/_/g, " ")}
                                            </span>
                                            <span className="text-[10px] text-zinc-600">
                                                {msg.timestamp.toLocaleTimeString()}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl px-4 py-3 flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                                    <span className="text-sm text-zinc-400">Thinking...</span>
                                </div>
                            </div>
                        )}
                        
                        <div ref={messagesEndRef} />
                    </div>
                    
                    {/* Input */}
                    <div className="p-4 border-t border-[#222] bg-[#0d0d0d]">
                        <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-3">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Type your message..."
                                className="flex-1 bg-[#111] border border-[#333] rounded-xl px-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                                disabled={isLoading}
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isLoading}
                                className="px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white rounded-xl transition flex items-center gap-2"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </form>
                        
                        {/* Quick Actions */}
                        <div className="flex gap-2 mt-3 flex-wrap">
                            {["Check Balance", "Loan Info", "Card Services", "Talk to Agent"].map((action) => (
                                <button
                                    key={action}
                                    onClick={() => setInput(action)}
                                    className="px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#222] text-zinc-400 hover:text-white text-xs rounded-lg transition"
                                >
                                    {action}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
