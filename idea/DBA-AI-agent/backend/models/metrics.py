"""
OmniSync - Unified Customer Communication Brain
Real-time Metrics Models for Banking Communication Platform
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from models.db_models import (
    Channel, SentimentLevel, PriorityLevel, IntentCategory, Language,
    ComplaintStatus, EscalationReason
)


# =============================================================================
# SECTION 1: REAL-TIME VOLUME METRICS
# =============================================================================

class VolumeMetrics(BaseModel):
    """Real-time communication volume metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_messages_last_minute: int = 0
    total_messages_last_hour: int = 0
    total_messages_today: int = 0
    inbound_count: int = 0
    outbound_count: int = 0
    peak_hour: Optional[int] = None  # Hour of peak volume (0-23)
    trend_direction: str = "STABLE"  # INCREASING, DECREASING, STABLE


class ChannelVolumeMetrics(BaseModel):
    """Per-channel volume breakdown"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    channel: Channel
    active_interactions: int = 0
    pending_messages: int = 0
    avg_response_time_seconds: float = 0.0
    volume_last_hour: int = 0
    volume_today: int = 0
    trend: str = "STABLE"


class ChannelDistribution(BaseModel):
    """Channel distribution snapshot"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    channels: List[ChannelVolumeMetrics] = []
    dominant_channel: Optional[Channel] = None
    channel_percentages: Dict[str, float] = {}


# =============================================================================
# SECTION 2: SENTIMENT METRICS
# =============================================================================

class SentimentSnapshot(BaseModel):
    """Current sentiment distribution"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    very_negative_count: int = 0
    negative_count: int = 0
    neutral_count: int = 0
    positive_count: int = 0
    very_positive_count: int = 0
    avg_sentiment_score: float = 0.0
    sentiment_trend: str = "STABLE"  # IMPROVING, DECLINING, STABLE


class SentimentTrend(BaseModel):
    """Sentiment trend over time"""
    timestamp: datetime
    avg_score: float
    negative_pct: float
    positive_pct: float
    angry_customer_count: int


class SentimentAnalyticsSnapshot(BaseModel):
    """Complete sentiment analytics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    current: SentimentSnapshot = Field(default_factory=SentimentSnapshot)
    trend_24h: List[SentimentTrend] = []
    angry_customers_now: int = 0
    frustration_hotspots: List[Dict[str, Any]] = []  # Categories with high frustration


# =============================================================================
# SECTION 3: COMPLAINT METRICS
# =============================================================================

class ComplaintSnapshot(BaseModel):
    """Current complaint status"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    open_count: int = 0
    in_progress_count: int = 0
    pending_customer_count: int = 0
    escalated_count: int = 0
    sla_breached_count: int = 0
    resolved_today: int = 0
    new_today: int = 0


class ComplaintCategoryBreakdown(BaseModel):
    """Complaints by category"""
    category: IntentCategory
    count: int = 0
    avg_resolution_hours: float = 0.0
    sla_breach_rate: float = 0.0


class ComplaintAnalyticsSnapshot(BaseModel):
    """Complete complaint analytics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    current: ComplaintSnapshot = Field(default_factory=ComplaintSnapshot)
    category_breakdown: List[ComplaintCategoryBreakdown] = []
    avg_resolution_time_hours: float = 0.0
    sla_compliance_rate: float = 100.0
    repeat_complaint_rate: float = 0.0
    escalation_rate: float = 0.0


# =============================================================================
# SECTION 4: AGENT PERFORMANCE METRICS
# =============================================================================

class AgentMetrics(BaseModel):
    """Individual agent metrics"""
    agent_id: str
    agent_name: str
    is_online: bool = False
    current_load: int = 0
    max_capacity: int = 5
    interactions_handled_today: int = 0
    avg_response_time_seconds: float = 0.0
    avg_resolution_time_minutes: float = 0.0
    csat_score: float = 0.0
    escalations_today: int = 0


class AgentTeamSnapshot(BaseModel):
    """Team-wide agent metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    agents_online: int = 0
    agents_busy: int = 0
    agents_available: int = 0
    total_capacity: int = 0
    current_utilization_pct: float = 0.0
    queue_depth: int = 0
    avg_wait_time_seconds: float = 0.0
    agents: List[AgentMetrics] = []


# =============================================================================
# SECTION 5: AI PERFORMANCE METRICS
# =============================================================================

class AIPerformanceSnapshot(BaseModel):
    """AI/ML model performance metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    messages_processed_today: int = 0
    auto_replies_sent: int = 0
    auto_resolution_rate: float = 0.0
    avg_processing_time_ms: float = 0.0
    intent_detection_accuracy: float = 0.0  # Based on feedback
    sentiment_detection_accuracy: float = 0.0
    escalation_prediction_accuracy: float = 0.0
    duplicate_detection_count: int = 0
    language_detection_count: int = 0


# =============================================================================
# SECTION 6: ESCALATION METRICS
# =============================================================================

class EscalationMetrics(BaseModel):
    """Escalation tracking"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_escalations_today: int = 0
    pending_escalations: int = 0
    avg_escalation_resolution_hours: float = 0.0
    by_reason: Dict[str, int] = {}  # EscalationReason -> count
    by_priority: Dict[str, int] = {}  # PriorityLevel -> count


# =============================================================================
# SECTION 7: LANGUAGE & MULTILINGUAL METRICS
# =============================================================================

class LanguageMetrics(BaseModel):
    """Language distribution metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    language_distribution: Dict[str, int] = {}  # Language code -> count
    translation_requests_today: int = 0
    avg_translation_time_ms: float = 0.0
    non_english_percentage: float = 0.0


# =============================================================================
# SECTION 8: GOVERNANCE & COMPLIANCE METRICS
# =============================================================================

class ComplianceSnapshot(BaseModel):
    """Compliance and governance metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_checks_today: int = 0
    passed_checks: int = 0
    failed_checks: int = 0
    dnc_blocks: int = 0
    consent_issues: int = 0
    regulatory_flags: int = 0
    compliance_rate: float = 100.0


# =============================================================================
# SECTION 9: INTENT ANALYTICS
# =============================================================================

class IntentMetrics(BaseModel):
    """Intent distribution metrics"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    intent_distribution: Dict[str, int] = {}  # IntentCategory -> count
    top_intents: List[Dict[str, Any]] = []
    emerging_intents: List[Dict[str, Any]] = []  # New trending topics
    avg_intent_confidence: float = 0.0


# =============================================================================
# SECTION 10: UNIFIED DASHBOARD SNAPSHOT
# =============================================================================

class OmniSyncDashboardSnapshot(BaseModel):
    """Complete dashboard snapshot (replaces SQL Server metrics)"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Volume
    volume: VolumeMetrics = Field(default_factory=VolumeMetrics)
    channel_distribution: ChannelDistribution = Field(default_factory=ChannelDistribution)
    
    # Sentiment
    sentiment: SentimentAnalyticsSnapshot = Field(default_factory=SentimentAnalyticsSnapshot)
    
    # Complaints
    complaints: ComplaintAnalyticsSnapshot = Field(default_factory=ComplaintAnalyticsSnapshot)
    
    # Agents
    agents: AgentTeamSnapshot = Field(default_factory=AgentTeamSnapshot)
    
    # AI
    ai_performance: AIPerformanceSnapshot = Field(default_factory=AIPerformanceSnapshot)
    
    # Escalations
    escalations: EscalationMetrics = Field(default_factory=EscalationMetrics)
    
    # Language
    languages: LanguageMetrics = Field(default_factory=LanguageMetrics)
    
    # Compliance
    compliance: ComplianceSnapshot = Field(default_factory=ComplianceSnapshot)
    
    # Intents
    intents: IntentMetrics = Field(default_factory=IntentMetrics)
    
    # Alerts summary
    critical_alerts: int = 0
    high_priority_items: int = 0
    angry_customers_active: int = 0


# =============================================================================
# SECTION 11: HISTORICAL TREND MODELS
# =============================================================================

class HourlyTrend(BaseModel):
    """Hourly trend data point"""
    hour: int  # 0-23
    volume: int = 0
    avg_sentiment: float = 0.0
    escalations: int = 0
    complaints: int = 0


class DailyTrend(BaseModel):
    """Daily trend data point"""
    date: str  # YYYY-MM-DD
    volume: int = 0
    avg_sentiment: float = 0.0
    resolution_rate: float = 0.0
    csat_avg: float = 0.0


class TrendAnalytics(BaseModel):
    """Trend analytics over time"""
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    hourly_trends_24h: List[HourlyTrend] = []
    daily_trends_30d: List[DailyTrend] = []
    volume_change_pct: float = 0.0
    sentiment_change_pct: float = 0.0
    resolution_time_change_pct: float = 0.0
