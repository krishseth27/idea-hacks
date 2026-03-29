"""
OmniSync - Unified Customer Communication Brain
API Models for Request/Response Handling
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from models.db_models import (
    OmniSyncSnapshot, Customer, Interaction, Complaint, ChannelMessage,
    SentimentLevel, PriorityLevel, IntentCategory, Channel, Language,
    DecisionAction, EscalationReason, ComplaintStatus, DecisionResult,
    SentimentMetrics, ComplaintMetrics, ChannelMetrics, GovernanceMetrics,
    Alert, Escalation
)


# =============================================================================
# CHAT & INTERACTION API MODELS
# =============================================================================

class ChatRequest(BaseModel):
    """Customer chat message request"""
    message: str
    customer_id: str
    channel: Channel = Channel.APP_CHAT
    session_id: str = "default_session"
    language_hint: Optional[Language] = None
    metadata: Dict[str, Any] = {}


class ChatResponse(BaseModel):
    """AI-generated chat response"""
    response: str
    response_language: Language = Language.ENGLISH
    intent_detected: Optional[IntentCategory] = None
    intent_confidence: float = 0.0
    sentiment_detected: SentimentLevel = SentimentLevel.NEUTRAL
    sentiment_score: float = 0.0
    action_taken: DecisionAction = DecisionAction.AUTO_REPLY
    suggested_replies: List[str] = []
    escalation_triggered: bool = False
    escalation_reason: Optional[EscalationReason] = None
    interaction_id: str = ""
    confidence: float = 0.0
    processing_time_ms: float = 0.0
    compliance_flags: List[str] = []


class SuggestedReply(BaseModel):
    """AI-suggested reply for agent"""
    text: str
    language: Language = Language.ENGLISH
    confidence: float = 0.0
    tone: str = "PROFESSIONAL"  # PROFESSIONAL, EMPATHETIC, APOLOGETIC, INFORMATIVE


class AgentAssistResponse(BaseModel):
    """Response for agent assist requests"""
    customer_summary: str
    interaction_summary: str
    sentiment_analysis: str
    suggested_replies: List[SuggestedReply] = []
    recommended_actions: List[str] = []
    compliance_warnings: List[str] = []
    similar_past_cases: List[Dict[str, Any]] = []


# =============================================================================
# CUSTOMER 360° API MODELS
# =============================================================================

class Customer360Request(BaseModel):
    """Request for customer 360 view"""
    customer_id: str
    include_interactions: bool = True
    include_complaints: bool = True
    include_sentiment_history: bool = True
    interaction_limit: int = 20


class Customer360Response(BaseModel):
    """Complete customer 360° view"""
    customer: Customer
    recent_interactions: List[Interaction] = []
    active_complaints: List[Complaint] = []
    sentiment_trend: List[Dict[str, Any]] = []  # Historical sentiment
    channel_preference_breakdown: Dict[str, int] = {}
    total_interactions: int = 0
    total_complaints: int = 0
    avg_sentiment_score: float = 0.0
    relationship_health: str = "GOOD"  # EXCELLENT, GOOD, AT_RISK, CRITICAL
    risk_factors: List[str] = []
    opportunities: List[str] = []


# =============================================================================
# DASHBOARD & METRICS API MODELS
# =============================================================================

class DashboardMetricsResponse(BaseModel):
    """Main dashboard metrics"""
    snapshot: OmniSyncSnapshot
    sentiment_trend: List[Dict[str, Any]] = []  # Last 24h sentiment
    channel_distribution: Dict[str, int] = {}
    intent_distribution: Dict[str, int] = {}
    hourly_volume: List[Dict[str, Any]] = []
    top_angry_customers: List[Dict[str, Any]] = []


class RealTimeAlert(BaseModel):
    """Real-time alert for WebSocket push"""
    alert_type: str
    severity: PriorityLevel
    title: str
    description: str
    customer_id: Optional[str] = None
    interaction_id: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    requires_action: bool = False
    suggested_action: Optional[str] = None


class AgentDashboardResponse(BaseModel):
    """Agent-specific dashboard"""
    agent_id: str
    current_load: int = 0
    max_capacity: int = 5
    active_interactions: List[Interaction] = []
    pending_escalations: List[Escalation] = []
    alerts: List[Alert] = []
    performance_today: Dict[str, Any] = {}


# =============================================================================
# GOVERNANCE & COMPLIANCE API MODELS
# =============================================================================

class ConsentCheckRequest(BaseModel):
    """Request to check customer consent"""
    customer_id: str
    channel: Channel
    communication_type: str  # MARKETING, TRANSACTIONAL, SERVICE


class ConsentCheckResponse(BaseModel):
    """Consent check result"""
    allowed: bool
    reason: str
    consent_status: Dict[str, bool] = {}
    dnc_status: bool = False
    preferred_channel: Optional[Channel] = None
    warnings: List[str] = []


class ComplianceReportRequest(BaseModel):
    """Request compliance report"""
    start_date: datetime
    end_date: datetime
    include_violations: bool = True


class ComplianceReportResponse(BaseModel):
    """Compliance report response"""
    period_start: datetime
    period_end: datetime
    metrics: GovernanceMetrics
    violations: List[Dict[str, Any]] = []
    recommendations: List[str] = []


# =============================================================================
# INGESTION & EVENT API MODELS
# =============================================================================

class IncomingMessageEvent(BaseModel):
    """Incoming message from any channel (Kafka-style event)"""
    event_id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    event_type: str = "MESSAGE_RECEIVED"
    channel: Channel
    customer_id: str
    content: str
    content_type: str = "TEXT"  # TEXT, AUDIO, IMAGE, DOCUMENT
    audio_url: Optional[str] = None  # For voice messages
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    metadata: Dict[str, Any] = {}


class ProcessedMessageEvent(BaseModel):
    """Processed message output (after OmniSync Brain)"""
    event_id: str
    original_event_id: str
    customer_id: str
    channel: Channel
    
    # Analysis results
    language_detected: Language
    language_confidence: float
    sentiment: SentimentLevel
    sentiment_score: float
    intent: IntentCategory
    intent_confidence: float
    
    # Decision
    decision: DecisionResult
    
    # If duplicate
    is_duplicate: bool = False
    duplicate_of_id: Optional[str] = None
    
    processed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# =============================================================================
# ANALYSIS TRIGGER API MODELS
# =============================================================================

class TriggerAnalysisRequest(BaseModel):
    """Manually trigger OmniSync brain analysis"""
    interaction_id: Optional[str] = None
    message_id: Optional[str] = None
    force_reprocess: bool = False


class TriggerAnalysisResponse(BaseModel):
    """Analysis trigger response"""
    status: str  # success, error, skipped
    message: str
    interactions_processed: int = 0
    decisions_made: int = 0
    escalations_triggered: int = 0
    auto_replies_sent: int = 0
    processing_time_ms: float = 0.0


# =============================================================================
# VOICE LAYER API MODELS
# =============================================================================

class VoiceTranscriptionRequest(BaseModel):
    """Voice call transcription request"""
    call_id: str
    customer_id: str
    audio_url: str
    language_hint: Optional[Language] = None


class VoiceTranscriptionResponse(BaseModel):
    """Voice transcription result"""
    call_id: str
    transcription: str
    language_detected: Language
    confidence: float
    translation: Optional[str] = None  # English translation
    sentiment: SentimentLevel
    key_topics: List[str] = []
    action_items: List[str] = []
    processing_time_ms: float = 0.0


# =============================================================================
# HEALTH & STATUS API MODELS
# =============================================================================

class HealthCheckResponse(BaseModel):
    """System health check"""
    status: str  # ok, degraded, error
    omnisync_brain_active: bool = True
    event_processor_active: bool = True
    llm_connected: bool = True
    active_channels: List[Channel] = []
    uptime_seconds: int = 0
    version: str = "1.0.0"


class SystemStatsResponse(BaseModel):
    """System statistics"""
    messages_processed_today: int = 0
    avg_processing_time_ms: float = 0.0
    ai_resolution_rate: float = 0.0
    escalation_rate: float = 0.0
    active_interactions: int = 0
    agents_online: int = 0
    queue_depth: int = 0
