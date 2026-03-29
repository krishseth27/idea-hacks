"use client";

import { useState, useRef, useEffect } from "react";
import { 
    Mic, MicOff, Volume2, VolumeX, Languages, 
    Brain, Loader2, PlayCircle, StopCircle,
    ArrowRight, RefreshCw, Settings, Wand2
} from "lucide-react";
import { cn } from "@/lib/utils";

// Language configurations
const LANGUAGES = {
    hi: { name: "Hindi", nativeName: "हिंदी", flag: "🇮🇳" },
    en: { name: "English", nativeName: "English", flag: "🇬🇧" },
    bho: { name: "Bhojpuri", nativeName: "भोजपुरी", flag: "🇮🇳" }
};

// Sample transcriptions and translations for demo
const DEMO_CONVERSATIONS = [
    {
        input_lang: "hi",
        input_text: "मेरा खाता बैलेंस क्या है?",
        translation: "What is my account balance?",
        response: "Your current account balance is ₹45,230.50. Your last transaction was ₹2,500 debit on January 15th.",
        response_lang: "en"
    },
    {
        input_lang: "bho",
        input_text: "हमार ATM कार्ड काम नइखे करत, का करीं?",
        translation: "My ATM card is not working, what should I do?",
        response: "आपके ATM कार्ड में तकनीकी समस्या हो सकती है। मैं आपके लिए नया कार्ड ऑर्डर कर रहा हूं जो 5-7 दिनों में आपके पते पर पहुंच जाएगा।",
        response_lang: "hi"
    },
    {
        input_lang: "hi",
        input_text: "मुझे लोन के बारे में जानकारी चाहिए",
        translation: "I need information about loans",
        response: "Based on your profile, you're eligible for a Personal Loan up to ₹5 lakhs at 10.5% p.a. and Home Loan up to ₹50 lakhs at 8.5% p.a. Would you like me to start the application process?",
        response_lang: "en"
    },
    {
        input_lang: "en",
        input_text: "I want to report an unauthorized transaction",
        translation: "I want to report an unauthorized transaction",
        response: "मैं इस गंभीर मामले को समझता हूं। आपके खाते को तुरंत सुरक्षित कर दिया गया है। हमारी धोखाधड़ी टीम 2 घंटे के भीतर आपसे संपर्क करेगी। कृपया अपना कार्ड ब्लॉक करने की पुष्टि करें।",
        response_lang: "hi"
    }
];

export default function VoiceAssistantPage() {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [inputLanguage, setInputLanguage] = useState<keyof typeof LANGUAGES>("hi");
    const [outputLanguage, setOutputLanguage] = useState<keyof typeof LANGUAGES>("en");
    const [transcription, setTranscription] = useState("");
    const [translation, setTranslation] = useState("");
    const [aiResponse, setAiResponse] = useState("");
    const [conversationHistory, setConversationHistory] = useState<typeof DEMO_CONVERSATIONS>([]);
    const [demoIndex, setDemoIndex] = useState(0);

    // Simulate recording
    const startRecording = () => {
        setIsRecording(true);
        setTranscription("");
        setTranslation("");
        setAiResponse("");
        
        // Simulate speech recognition with demo data
        const demo = DEMO_CONVERSATIONS[demoIndex];
        let charIndex = 0;
        
        const typeInterval = setInterval(() => {
            if (charIndex < demo.input_text.length) {
                setTranscription(demo.input_text.slice(0, charIndex + 1));
                charIndex++;
            } else {
                clearInterval(typeInterval);
            }
        }, 50);
        
        // Auto-stop after 3 seconds
        setTimeout(() => {
            clearInterval(typeInterval);
            setTranscription(demo.input_text);
            stopRecording();
        }, 3000);
    };

    const stopRecording = () => {
        setIsRecording(false);
        processVoice();
    };

    const processVoice = async () => {
        setIsProcessing(true);
        const demo = DEMO_CONVERSATIONS[demoIndex];
        
        // Simulate translation
        await new Promise(r => setTimeout(r, 500));
        setTranslation(demo.translation);
        
        // Simulate AI response generation
        await new Promise(r => setTimeout(r, 1000));
        setAiResponse(demo.response);
        setOutputLanguage(demo.response_lang as keyof typeof LANGUAGES);
        
        setIsProcessing(false);
        
        // Add to history
        setConversationHistory(prev => [demo, ...prev.slice(0, 4)]);
        
        // Move to next demo
        setDemoIndex((prev) => (prev + 1) % DEMO_CONVERSATIONS.length);
    };

    const speakResponse = () => {
        if (!aiResponse) return;
        setIsSpeaking(true);
        
        // Use Web Speech API if available
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(aiResponse);
            utterance.lang = outputLanguage === "hi" ? "hi-IN" : outputLanguage === "bho" ? "hi-IN" : "en-US";
            utterance.onend = () => setIsSpeaking(false);
            speechSynthesis.speak(utterance);
        } else {
            // Simulate speaking
            setTimeout(() => setIsSpeaking(false), 3000);
        }
    };

    const stopSpeaking = () => {
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel();
        }
        setIsSpeaking(false);
    };

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center">
                        <Mic className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Multilingual Voice Assistant</h1>
                        <p className="text-sm text-zinc-500">Real-time STT → Translation → AI Response → TTS</p>
                    </div>
                </div>
            </div>

            {/* Language Selectors */}
            <div className="flex items-center gap-8 justify-center py-4">
                <div className="text-center">
                    <label className="text-xs text-zinc-500 mb-2 block">Input Language</label>
                    <select
                        value={inputLanguage}
                        onChange={(e) => setInputLanguage(e.target.value as keyof typeof LANGUAGES)}
                        className="bg-[#111] border border-[#333] rounded-lg px-4 py-2 text-white focus:outline-none focus:border-teal-500"
                    >
                        {Object.entries(LANGUAGES).map(([code, lang]) => (
                            <option key={code} value={code}>{lang.flag} {lang.name}</option>
                        ))}
                    </select>
                </div>
                
                <ArrowRight className="w-6 h-6 text-zinc-600" />
                
                <div className="text-center">
                    <label className="text-xs text-zinc-500 mb-2 block">Response Language</label>
                    <select
                        value={outputLanguage}
                        onChange={(e) => setOutputLanguage(e.target.value as keyof typeof LANGUAGES)}
                        className="bg-[#111] border border-[#333] rounded-lg px-4 py-2 text-white focus:outline-none focus:border-teal-500"
                    >
                        {Object.entries(LANGUAGES).map(([code, lang]) => (
                            <option key={code} value={code}>{lang.flag} {lang.name}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Main Voice Interface */}
            <div className="bg-[#111] border border-[#222] rounded-2xl p-8">
                {/* Recording Button */}
                <div className="flex justify-center mb-8">
                    <button
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={isProcessing}
                        className={cn(
                            "w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300",
                            isRecording 
                                ? "bg-red-600 animate-pulse shadow-lg shadow-red-500/50" 
                                : isProcessing
                                ? "bg-violet-600"
                                : "bg-gradient-to-br from-teal-500 to-emerald-600 hover:shadow-lg hover:shadow-teal-500/30"
                        )}
                    >
                        {isProcessing ? (
                            <Loader2 className="w-12 h-12 text-white animate-spin" />
                        ) : isRecording ? (
                            <MicOff className="w-12 h-12 text-white" />
                        ) : (
                            <Mic className="w-12 h-12 text-white" />
                        )}
                    </button>
                </div>
                
                <p className="text-center text-sm text-zinc-500 mb-8">
                    {isRecording ? "Listening... (Click to stop)" : 
                     isProcessing ? "Processing your voice..." : 
                     "Click microphone to start speaking"}
                </p>

                {/* Transcription & Translation */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="text-lg">{LANGUAGES[inputLanguage].flag}</span>
                            <span className="text-sm font-medium text-zinc-400">Transcription ({LANGUAGES[inputLanguage].name})</span>
                        </div>
                        <div className="min-h-[80px] text-lg text-white">
                            {transcription || <span className="text-zinc-600 italic">Voice input will appear here...</span>}
                            {isRecording && <span className="inline-block w-0.5 h-5 bg-teal-400 ml-1 animate-pulse"></span>}
                        </div>
                    </div>
                    
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Languages className="w-4 h-4 text-blue-400" />
                            <span className="text-sm font-medium text-zinc-400">Translation (English)</span>
                        </div>
                        <div className="min-h-[80px] text-lg text-blue-300">
                            {translation || <span className="text-zinc-600 italic">Translation will appear here...</span>}
                        </div>
                    </div>
                </div>

                {/* AI Response */}
                <div className="bg-gradient-to-r from-violet-900/20 to-purple-900/20 border border-violet-500/30 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <Brain className="w-4 h-4 text-violet-400" />
                            <span className="text-sm font-medium text-violet-300">AI Response ({LANGUAGES[outputLanguage].name})</span>
                        </div>
                        {aiResponse && (
                            <button
                                onClick={isSpeaking ? stopSpeaking : speakResponse}
                                className={cn(
                                    "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition",
                                    isSpeaking 
                                        ? "bg-red-600 text-white" 
                                        : "bg-violet-600 hover:bg-violet-500 text-white"
                                )}
                            >
                                {isSpeaking ? (
                                    <>
                                        <VolumeX className="w-4 h-4" /> Stop
                                    </>
                                ) : (
                                    <>
                                        <Volume2 className="w-4 h-4" /> Play
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                    <div className="min-h-[100px] text-lg text-white">
                        {aiResponse || <span className="text-zinc-600 italic">AI response will appear here...</span>}
                        {isSpeaking && (
                            <div className="flex items-center gap-1 mt-3">
                                <div className="w-1 h-4 bg-violet-500 animate-pulse rounded"></div>
                                <div className="w-1 h-6 bg-violet-400 animate-pulse rounded" style={{ animationDelay: "0.1s" }}></div>
                                <div className="w-1 h-3 bg-violet-500 animate-pulse rounded" style={{ animationDelay: "0.2s" }}></div>
                                <div className="w-1 h-5 bg-violet-400 animate-pulse rounded" style={{ animationDelay: "0.3s" }}></div>
                                <div className="w-1 h-4 bg-violet-500 animate-pulse rounded" style={{ animationDelay: "0.4s" }}></div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Conversation History */}
            {conversationHistory.length > 0 && (
                <div className="bg-[#111] border border-[#222] rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-zinc-400 mb-4">Recent Conversations</h3>
                    <div className="space-y-3">
                        {conversationHistory.map((conv, i) => (
                            <div key={i} className="bg-[#0d0d0d] rounded-lg p-3 border border-[#1a1a1a]">
                                <div className="flex items-start gap-3">
                                    <div className="text-2xl">{LANGUAGES[conv.input_lang as keyof typeof LANGUAGES].flag}</div>
                                    <div className="flex-1">
                                        <p className="text-sm text-zinc-300 mb-1">{conv.input_text}</p>
                                        <p className="text-xs text-zinc-500">{conv.translation}</p>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                                    <div className="flex-1">
                                        <div className="flex items-center gap-1 mb-1">
                                            <Brain className="w-3 h-3 text-violet-400" />
                                            <span className="text-[10px] text-violet-400">{LANGUAGES[conv.response_lang as keyof typeof LANGUAGES].name}</span>
                                        </div>
                                        <p className="text-sm text-violet-300">{conv.response.slice(0, 100)}...</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Features */}
            <div className="grid grid-cols-4 gap-4">
                <div className="bg-[#111] border border-[#222] rounded-xl p-4 text-center">
                    <Mic className="w-6 h-6 text-teal-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-white">Real-time STT</div>
                    <div className="text-xs text-zinc-500">Speech to Text</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4 text-center">
                    <Languages className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-white">Translation</div>
                    <div className="text-xs text-zinc-500">Banking Context</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4 text-center">
                    <Brain className="w-6 h-6 text-violet-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-white">AI Processing</div>
                    <div className="text-xs text-zinc-500">Intent + Response</div>
                </div>
                <div className="bg-[#111] border border-[#222] rounded-xl p-4 text-center">
                    <Volume2 className="w-6 h-6 text-amber-400 mx-auto mb-2" />
                    <div className="text-sm font-medium text-white">Voice Reply</div>
                    <div className="text-xs text-zinc-500">Natural TTS</div>
                </div>
            </div>
        </div>
    );
}
