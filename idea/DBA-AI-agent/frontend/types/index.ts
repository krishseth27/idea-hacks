// =============================================================================
// OmniSync - Frontend Types
// =============================================================================

// Enums
export type Channel = "APP_CHAT" | "WHATSAPP" | "EMAIL" | "VOICE_CALL" | "SMS" | "AGENT_INPUT" | "IVR" | "BRANCH";
export type SentimentLevel = "VERY_NEGATIVE" | "NEGATIVE" | "NEUTRAL" | "POSITIVE" | "VERY_POSITIVE";
export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type IntentCategory = "ACCOUNT_INQUIRY" | "TRANSACTION_DISPUTE" | "CARD_SERVICES" | "LOAN_INQUIRY" | "COMPLAINT" | "FEEDBACK" | "KYC_UPDATE" | "PAYMENT_ISSUE" | "FRAUD_REPORT" | "GENERAL_SUPPORT" | "PRODUCT_INQUIRY" | "CLOSURE_REQUEST";
export type ComplaintStatus = "OPEN" | "IN_PROGRESS" | "PENDING_CUSTOMER" | "ESCALATED" | "RESOLVED" | "CLOSED" | "REOPENED";
export type DecisionAction = "AUTO_REPLY" | "ESCALATE_TO_AGENT" | "HIGH_PRIORITY_ALERT" | "QUEUE_FOR_REVIEW" | "ROUTE_TO_SPECIALIST" | "TRIGGER_CALLBACK";
export type Language = "en" | "hi" | "bho" | "ta" | "te" | "mr" | "bn" | "gu";

// Core Models
export interface Customer {
    id: string;
    customer_id: string;
    name: string;
    email?: string;
    phone?: string;
    preferred_language: Language;
    preferred_channel: Channel;
    segment: string;
    relationship_since?: string;
    total_relationship_value: number;
    risk_score: number;
    nps_score?: number;
    is_vip: boolean;
    is_dnc: boolean;
    tags: string[];
}

export interface ChannelMessage {
    id: string;
    interaction_id: string;
    customer_id: string;
    channel: Channel;
    direction: string;
    content: string;
    content_type: string;
    language_detected: Language;
    sentiment: SentimentLevel;
    sentiment_score: number;
    intent?: IntentCategory;
    intent_confidence: number;
    timestamp: string;
}

export interface Interaction {
    id: string;
    customer_id: string;
    channel: Channel;
    status: string;
    priority: PriorityLevel;
    intent?: IntentCategory;
    sentiment_trend: SentimentLevel;
    message_count: number;
    assigned_agent_id?: string;
    started_at: string;
    ai_summary?: string;
    suggested_replies: string[];
}

export interface Complaint {
    id: string;
    complaint_ref: string;
    customer_id: string;
    channel_originated: Channel;
    category: IntentCategory;
    subject: string;
    description: string;
    status: ComplaintStatus;
    priority: PriorityLevel;
    sentiment_at_creation: SentimentLevel;
    escalation_level: number;
    sla_deadline?: string;
    sla_breached: boolean;
    created_at: string;
}

// Metrics Models
export interface VolumeMetrics {
    total_messages_last_minute: number;
    total_messages_last_hour: number;
    total_messages_today: number;
    inbound_count: number;
    outbound_count: number;
}

export interface SentimentSnapshot {
    very_negative_count: number;
    negative_count: number;
    neutral_count: number;
    positive_count: number;
    very_positive_count: number;
    avg_sentiment_score: number;
}

export interface ComplaintSnapshot {
    open_count: number;
    in_progress_count: number;
    escalated_count: number;
    sla_breached_count: number;
    resolved_today: number;
    new_today: number;
}

export interface AgentTeamSnapshot {
    agents_online: number;
    agents_busy: number;
    agents_available: number;
    queue_depth: number;
    avg_wait_time_seconds: number;
}

export interface AIPerformanceSnapshot {
    messages_processed_today: number;
    auto_replies_sent: number;
    auto_resolution_rate: number;
    avg_processing_time_ms: number;
}

export interface ChannelDistribution {
    channel_percentages: Record<string, number>;
}

export interface OmniSyncDashboardSnapshot {
    timestamp: string;
    volume: VolumeMetrics;
    channel_distribution: ChannelDistribution;
    sentiment: {
        current: SentimentSnapshot;
        angry_customers_now: number;
    };
    complaints: {
        current: ComplaintSnapshot;
    };
    agents: AgentTeamSnapshot;
    ai_performance: AIPerformanceSnapshot;
    intents: {
        intent_distribution: Record<string, number>;
    };
    compliance: {
        compliance_rate: number;
    };
    critical_alerts: number;
    angry_customers_active: number;
}

// API Response Models
export interface ChatRequest {
    message: string;
    customer_id: string;
    channel: Channel;
    session_id: string;
    language_hint?: Language;
}

export interface ChatResponse {
    response: string;
    response_language: Language;
    intent_detected?: IntentCategory;
    intent_confidence: number;
    sentiment_detected: SentimentLevel;
    sentiment_score: number;
    action_taken: DecisionAction;
    suggested_replies: string[];
    escalation_triggered: boolean;
    escalation_reason?: string;
    confidence: number;
    processing_time_ms: number;
    compliance_flags: string[];
}

export interface Customer360Response {
    customer: Customer;
    recent_interactions: Interaction[];
    active_complaints: Complaint[];
    sentiment_trend: any[];
    channel_preference_breakdown: Record<string, number>;
    total_interactions: number;
    total_complaints: number;
    avg_sentiment_score: number;
    relationship_health: string;
    risk_factors: string[];
    opportunities: string[];
}

export interface HealthCheck {
    status: string;
    omnisync_brain_active: boolean;
    event_processor_active: boolean;
    llm_connected: boolean;
    version: string;
}

export interface Alert {
    id: string;
    alert_type: string;
    severity: PriorityLevel;
    title: string;
    description: string;
    customer_id?: string;
    timestamp: string;
    requires_action: boolean;
}
