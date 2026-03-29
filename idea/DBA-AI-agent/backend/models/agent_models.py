"""
OmniSync - Unified Customer Communication Brain
LangGraph Agent State Models
"""

from typing import TypedDict, List, Dict, Any, Optional
from models.db_models import (
    OmniSyncSnapshot, ChannelMessage, Interaction, Customer, Complaint,
    SentimentLevel, IntentCategory, Language, DecisionResult, DecisionAction,
    EscalationReason, PriorityLevel
)


class OmniSyncBrainState(TypedDict):
    """
    State for the OmniSync Brain LangGraph agent.
    Processes customer communications through intent, sentiment, language,
    duplicate detection, and decision engine nodes.
    """
    # ========== INPUTS ==========
    # The incoming message to process
    incoming_message: Optional[ChannelMessage]
    
    # Customer context
    customer: Optional[Customer]
    customer_id: str
    
    # Interaction context
    current_interaction: Optional[Interaction]
    interaction_id: str
    conversation_history: List[ChannelMessage]
    
    # ========== ANALYSIS RESULTS ==========
    # Language detection
    language_detected: Language
    language_confidence: float
    original_text: str
    translated_text: str  # English translation if not English
    
    # Intent detection
    intent_detected: IntentCategory
    intent_confidence: float
    intent_entities: Dict[str, Any]  # Extracted entities (account numbers, dates, amounts)
    
    # Sentiment analysis
    sentiment: SentimentLevel
    sentiment_score: float  # -1.0 to 1.0
    sentiment_confidence: float
    emotions: Dict[str, float]  # anger, frustration, satisfaction, etc.
    frustration_indicators: List[str]
    urgency_score: float
    
    # Duplicate detection
    is_duplicate: bool
    duplicate_of_message_id: Optional[str]
    duplicate_of_complaint_ref: Optional[str]
    similarity_score: float
    
    # ========== DECISION ENGINE ==========
    # Decision output
    decision_action: DecisionAction
    decision_confidence: float
    decision_reasoning: str
    
    # Escalation
    should_escalate: bool
    escalation_reason: Optional[EscalationReason]
    escalation_priority: PriorityLevel
    
    # Auto-reply
    should_auto_reply: bool
    suggested_reply: str
    suggested_reply_language: Language
    alternative_replies: List[str]
    
    # Routing
    route_to_team: Optional[str]
    route_to_agent_id: Optional[str]
    
    # ========== GOVERNANCE ==========
    # Compliance checks
    compliance_passed: bool
    compliance_flags: List[str]
    consent_verified: bool
    dnc_check_passed: bool
    
    # ========== OUTPUTS ==========
    # Final decision result
    decision_result: Optional[DecisionResult]
    
    # Summary for agent dashboard
    ai_summary: str
    
    # Alert if needed
    should_alert: bool
    alert_type: Optional[str]
    alert_message: Optional[str]
    
    # ========== INTERNAL ==========
    llm_prompt: str
    llm_response: str
    errors: List[str]
    processing_time_ms: float


class ChatAgentState(TypedDict):
    """
    State for the Customer Service Chat Agent.
    Handles conversational interactions with context-aware responses.
    """
    # ========== INPUTS ==========
    user_message: str
    customer_id: str
    session_id: str
    channel: str
    language_hint: Optional[str]
    
    # ========== CONTEXT ==========
    # Customer profile
    customer_profile: Optional[Dict[str, Any]]
    customer_segment: str
    is_vip: bool
    relationship_health: str
    
    # Conversation history
    conversation_history: List[Dict[str, Any]]
    current_interaction_summary: str
    
    # Active issues
    active_complaints: List[Dict[str, Any]]
    pending_actions: List[str]
    
    # ========== ANALYSIS ==========
    # Language
    detected_language: Language
    needs_translation: bool
    translated_input: str
    
    # Intent & sentiment (from OmniSync Brain)
    detected_intent: IntentCategory
    detected_sentiment: SentimentLevel
    sentiment_score: float
    
    # ========== RESPONSE GENERATION ==========
    # Generated response
    response_text: str
    response_language: Language
    response_tone: str  # PROFESSIONAL, EMPATHETIC, APOLOGETIC
    
    # Suggested alternatives
    suggested_replies: List[str]
    
    # Actions taken
    action_taken: DecisionAction
    escalation_triggered: bool
    
    # ========== OUTPUT ==========
    confidence: float
    compliance_flags: List[str]
    
    # ========== INTERNAL ==========
    llm_prompt: str
    llm_response: str
    errors: List[str]
    processing_time_ms: float


class BatchProcessingState(TypedDict):
    """
    State for batch processing of messages (e.g., overnight processing).
    """
    # Messages to process
    pending_messages: List[ChannelMessage]
    processed_messages: List[ChannelMessage]
    failed_messages: List[ChannelMessage]
    
    # Statistics
    total_count: int
    processed_count: int
    failed_count: int
    auto_replied_count: int
    escalated_count: int
    
    # Processing state
    is_running: bool
    started_at: Optional[str]
    completed_at: Optional[str]
    
    # Errors
    errors: List[str]
