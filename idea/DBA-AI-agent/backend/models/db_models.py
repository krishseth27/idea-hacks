"""
OmniSync - Unified Customer Communication Brain
Core Domain Models for Banking/Fintech Communication Platform
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from enum import Enum
import uuid


# =============================================================================
# ENUMS - Core Classification Types
# =============================================================================

class Channel(str, Enum):
    """Communication channels supported by OmniSync"""
    APP_CHAT = "APP_CHAT"
    WHATSAPP = "WHATSAPP"
    EMAIL = "EMAIL"
    VOICE_CALL = "VOICE_CALL"
    SMS = "SMS"
    AGENT_INPUT = "AGENT_INPUT"
    IVR = "IVR"
    BRANCH = "BRANCH"


class SentimentLevel(str, Enum):
    """Customer sentiment classification"""
    VERY_NEGATIVE = "VERY_NEGATIVE"
    NEGATIVE = "NEGATIVE"
    NEUTRAL = "NEUTRAL"
    POSITIVE = "POSITIVE"
    VERY_POSITIVE = "VERY_POSITIVE"


class PriorityLevel(str, Enum):
    """Interaction priority levels"""
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class IntentCategory(str, Enum):
    """Customer intent categories for banking"""
    ACCOUNT_INQUIRY = "ACCOUNT_INQUIRY"
    TRANSACTION_DISPUTE = "TRANSACTION_DISPUTE"
    CARD_SERVICES = "CARD_SERVICES"
    LOAN_INQUIRY = "LOAN_INQUIRY"
    COMPLAINT = "COMPLAINT"
    FEEDBACK = "FEEDBACK"
    KYC_UPDATE = "KYC_UPDATE"
    PAYMENT_ISSUE = "PAYMENT_ISSUE"
    FRAUD_REPORT = "FRAUD_REPORT"
    GENERAL_SUPPORT = "GENERAL_SUPPORT"
    PRODUCT_INQUIRY = "PRODUCT_INQUIRY"
    CLOSURE_REQUEST = "CLOSURE_REQUEST"


class ComplaintStatus(str, Enum):
    """Complaint lifecycle states"""
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    PENDING_CUSTOMER = "PENDING_CUSTOMER"
    ESCALATED = "ESCALATED"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"
    REOPENED = "REOPENED"


class EscalationReason(str, Enum):
    """Reasons for escalation"""
    ANGRY_CUSTOMER = "ANGRY_CUSTOMER"
    REPEATED_CONTACT = "REPEATED_CONTACT"
    HIGH_VALUE_CUSTOMER = "HIGH_VALUE_CUSTOMER"
    REGULATORY_RISK = "REGULATORY_RISK"
    FRAUD_SUSPECTED = "FRAUD_SUSPECTED"
    COMPLEX_ISSUE = "COMPLEX_ISSUE"
    SLA_BREACH = "SLA_BREACH"
    VIP_CUSTOMER = "VIP_CUSTOMER"


class Language(str, Enum):
    """Supported languages"""
    ENGLISH = "en"
    HINDI = "hi"
    BHOJPURI = "bho"
    TAMIL = "ta"
    TELUGU = "te"
    MARATHI = "mr"
    BENGALI = "bn"
    GUJARATI = "gu"


class DecisionAction(str, Enum):
    """Decision engine output actions"""
    AUTO_REPLY = "AUTO_REPLY"
    ESCALATE_TO_AGENT = "ESCALATE_TO_AGENT"
    HIGH_PRIORITY_ALERT = "HIGH_PRIORITY_ALERT"
    QUEUE_FOR_REVIEW = "QUEUE_FOR_REVIEW"
    ROUTE_TO_SPECIALIST = "ROUTE_TO_SPECIALIST"
    TRIGGER_CALLBACK = "TRIGGER_CALLBACK"


class ConsentType(str, Enum):
    """Types of customer consent"""
    MARKETING_EMAIL = "MARKETING_EMAIL"
    MARKETING_SMS = "MARKETING_SMS"
    MARKETING_WHATSAPP = "MARKETING_WHATSAPP"
    MARKETING_CALL = "MARKETING_CALL"
    TRANSACTIONAL = "TRANSACTIONAL"
    SERVICE_UPDATES = "SERVICE_UPDATES"


# =============================================================================
# CORE DOMAIN MODELS
# =============================================================================

class Customer(BaseModel):
    """Customer 360° profile"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str  # Bank's internal customer ID
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    preferred_language: Language = Language.ENGLISH
    preferred_channel: Channel = Channel.APP_CHAT
    segment: str = "RETAIL"  # RETAIL, PREMIUM, HNI, CORPORATE
    relationship_since: Optional[datetime] = None
    total_relationship_value: float = 0.0
    risk_score: float = 0.0  # 0-100, higher = more risk
    nps_score: Optional[int] = None  # -100 to 100
    is_vip: bool = False
    is_dnc: bool = False  # Do Not Contact
    tags: List[str] = []
    metadata: Dict[str, Any] = {}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ChannelMessage(BaseModel):
    """Individual message from any channel"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    interaction_id: str
    customer_id: str
    channel: Channel
    direction: str = "INBOUND"  # INBOUND or OUTBOUND
    content: str
    content_type: str = "TEXT"  # TEXT, AUDIO, IMAGE, DOCUMENT
    language_detected: Language = Language.ENGLISH
    language_confidence: float = 0.0
    sentiment: SentimentLevel = SentimentLevel.NEUTRAL
    sentiment_score: float = 0.0  # -1.0 to 1.0
    intent: Optional[IntentCategory] = None
    intent_confidence: float = 0.0
    entities_extracted: Dict[str, Any] = {}  # Named entities
    is_duplicate: bool = False
    duplicate_of: Optional[str] = None
    audio_transcription: Optional[str] = None
    translation: Optional[str] = None  # English translation if not English
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    metadata: Dict[str, Any] = {}


class Interaction(BaseModel):
    """A conversation session (may span multiple messages)"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    channel: Channel
    status: str = "ACTIVE"  # ACTIVE, WAITING, RESOLVED, TRANSFERRED
    priority: PriorityLevel = PriorityLevel.MEDIUM
    intent: Optional[IntentCategory] = None
    sentiment_trend: SentimentLevel = SentimentLevel.NEUTRAL
    avg_sentiment_score: float = 0.0
    message_count: int = 0
    assigned_agent_id: Optional[str] = None
    started_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_activity_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None
    resolution_time_minutes: Optional[int] = None
    ai_summary: Optional[str] = None
    suggested_replies: List[str] = []
    tags: List[str] = []
    metadata: Dict[str, Any] = {}


class Complaint(BaseModel):
    """Formal customer complaint tracking"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    complaint_ref: str  # Human-readable reference number
    customer_id: str
    interaction_id: Optional[str] = None
    channel_originated: Channel
    category: IntentCategory
    sub_category: Optional[str] = None
    subject: str
    description: str
    status: ComplaintStatus = ComplaintStatus.OPEN
    priority: PriorityLevel = PriorityLevel.MEDIUM
    sentiment_at_creation: SentimentLevel = SentimentLevel.NEGATIVE
    is_duplicate: bool = False
    duplicate_of_ref: Optional[str] = None
    assigned_agent_id: Optional[str] = None
    escalation_level: int = 0  # 0 = not escalated, 1, 2, 3...
    escalation_reasons: List[EscalationReason] = []
    sla_deadline: Optional[datetime] = None
    sla_breached: bool = False
    resolution_notes: Optional[str] = None
    root_cause: Optional[str] = None
    amount_disputed: Optional[float] = None
    amount_refunded: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None
    metadata: Dict[str, Any] = {}


class SentimentAnalysis(BaseModel):
    """Detailed sentiment analysis result"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    message_id: str
    overall_sentiment: SentimentLevel
    sentiment_score: float  # -1.0 to 1.0
    confidence: float
    emotions_detected: Dict[str, float] = {}  # anger, frustration, satisfaction, etc.
    key_phrases: List[str] = []
    urgency_score: float = 0.0  # 0-1
    frustration_indicators: List[str] = []
    analyzed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ConsentRecord(BaseModel):
    """Customer consent and preferences"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    customer_id: str
    consent_type: ConsentType
    is_granted: bool
    channel: Optional[Channel] = None
    granted_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    source: str = "CUSTOMER_PORTAL"  # How consent was obtained
    expiry_date: Optional[datetime] = None
    metadata: Dict[str, Any] = {}


class Escalation(BaseModel):
    """Escalation record"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    complaint_id: Optional[str] = None
    interaction_id: Optional[str] = None
    customer_id: str
    reason: EscalationReason
    from_agent_id: Optional[str] = None
    to_agent_id: Optional[str] = None
    escalation_level: int = 1
    notes: Optional[str] = None
    ai_recommendation: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None


class DecisionResult(BaseModel):
    """Output from the OmniSync decision engine"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    message_id: str
    interaction_id: str
    action: DecisionAction
    confidence: float
    reasoning: str
    suggested_response: Optional[str] = None
    suggested_response_language: Language = Language.ENGLISH
    escalation_required: bool = False
    escalation_reason: Optional[EscalationReason] = None
    priority_override: Optional[PriorityLevel] = None
    routing_suggestion: Optional[str] = None
    compliance_flags: List[str] = []
    decided_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# =============================================================================
# AGENT & DASHBOARD MODELS
# =============================================================================

class Agent(BaseModel):
    """Customer service agent"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    name: str
    email: str
    team: str = "GENERAL"
    languages: List[Language] = [Language.ENGLISH]
    skills: List[str] = []
    is_online: bool = False
    current_load: int = 0  # Active interactions
    max_capacity: int = 5
    avg_resolution_time_minutes: float = 0.0
    csat_score: float = 0.0  # Customer satisfaction
    shift_start: Optional[datetime] = None
    shift_end: Optional[datetime] = None


class Alert(BaseModel):
    """System alert for agents/supervisors"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    alert_type: str  # ANGRY_CUSTOMER, SLA_BREACH, FRAUD_SUSPECTED, etc.
    severity: PriorityLevel
    title: str
    description: str
    customer_id: Optional[str] = None
    interaction_id: Optional[str] = None
    complaint_id: Optional[str] = None
    is_acknowledged: bool = False
    acknowledged_by: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    acknowledged_at: Optional[datetime] = None


# =============================================================================
# METRICS & ANALYTICS MODELS
# =============================================================================

class ChannelMetrics(BaseModel):
    """Per-channel metrics"""
    channel: Channel
    active_interactions: int = 0
    pending_interactions: int = 0
    avg_response_time_seconds: float = 0.0
    avg_resolution_time_minutes: float = 0.0
    volume_last_hour: int = 0
    volume_today: int = 0


class SentimentMetrics(BaseModel):
    """Sentiment distribution metrics"""
    very_negative_count: int = 0
    negative_count: int = 0
    neutral_count: int = 0
    positive_count: int = 0
    very_positive_count: int = 0
    avg_sentiment_score: float = 0.0
    trend_direction: str = "STABLE"  # IMPROVING, DECLINING, STABLE


class ComplaintMetrics(BaseModel):
    """Complaint dashboard metrics"""
    open_count: int = 0
    in_progress_count: int = 0
    escalated_count: int = 0
    resolved_today: int = 0
    sla_breached_count: int = 0
    avg_resolution_time_hours: float = 0.0
    top_categories: List[Dict[str, Any]] = []


class OmniSyncSnapshot(BaseModel):
    """Real-time platform snapshot (replaces MetricSnapshot)"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Volume metrics
    total_active_interactions: int = 0
    total_pending_complaints: int = 0
    total_escalations_today: int = 0
    
    # Channel breakdown
    channel_metrics: List[ChannelMetrics] = []
    
    # Sentiment overview
    sentiment_metrics: SentimentMetrics = Field(default_factory=SentimentMetrics)
    
    # Complaint overview
    complaint_metrics: ComplaintMetrics = Field(default_factory=ComplaintMetrics)
    
    # Agent metrics
    agents_online: int = 0
    agents_busy: int = 0
    avg_agent_load_percent: float = 0.0
    
    # Alerts
    critical_alerts_count: int = 0
    high_priority_interactions: int = 0
    angry_customers_count: int = 0
    
    # Performance
    avg_first_response_seconds: float = 0.0
    ai_auto_resolved_count: int = 0
    ai_resolution_rate_percent: float = 0.0


# =============================================================================
# GOVERNANCE & COMPLIANCE
# =============================================================================

class ComplianceCheck(BaseModel):
    """Compliance validation result"""
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    interaction_id: str
    customer_id: str
    check_type: str  # CONSENT, DNC, CHANNEL_PREFERENCE, REGULATORY
    passed: bool
    details: str
    blocked_action: Optional[str] = None
    checked_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class GovernanceMetrics(BaseModel):
    """Governance dashboard metrics"""
    total_checks_today: int = 0
    passed_count: int = 0
    failed_count: int = 0
    dnc_violations_blocked: int = 0
    consent_issues: int = 0
    regulatory_flags: int = 0
    compliance_rate_percent: float = 100.0
