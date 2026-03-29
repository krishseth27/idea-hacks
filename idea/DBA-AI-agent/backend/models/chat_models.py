"""
OmniSync - Unified Customer Communication Brain
Chat Agent State Models (Customer Service Chat)
"""

from typing import TypedDict, List, Dict, Any, Optional
from models.db_models import Language, IntentCategory, SentimentLevel, DecisionAction


class CustomerChatState(TypedDict):
    """
    State for the Customer Service Chat Agent.
    Handles multi-turn conversations with customers across channels.
    """
    # ========== SESSION INFO ==========
    session_id: str
    customer_id: str
    channel: str  # APP_CHAT, WHATSAPP, etc.
    interaction_id: str
    
    # ========== INPUT ==========
    user_message: str
    message_language_hint: Optional[str]
    
    # ========== CUSTOMER CONTEXT ==========
    # Fetched customer profile
    customer_name: str
    customer_segment: str  # RETAIL, PREMIUM, HNI
    customer_preferred_language: str
    customer_is_vip: bool
    customer_relationship_health: str  # EXCELLENT, GOOD, AT_RISK, CRITICAL
    
    # Customer history summary
    customer_context_summary: str  # AI-generated summary of customer profile
    active_complaints_summary: str
    recent_interactions_summary: str
    
    # ========== ANALYSIS PIPELINE ==========
    # Language detection
    detected_language: str
    language_confidence: float
    needs_translation: bool
    translated_message: str  # English translation if not English
    
    # Intent detection
    detected_intent: str
    intent_confidence: float
    extracted_entities: Dict[str, Any]  # account_number, amount, date, etc.
    
    # Sentiment detection
    detected_sentiment: str
    sentiment_score: float  # -1.0 to 1.0
    sentiment_confidence: float
    is_angry: bool
    frustration_level: str  # LOW, MEDIUM, HIGH
    
    # ========== DECISION ==========
    decision_action: str  # AUTO_REPLY, ESCALATE_TO_AGENT, etc.
    should_escalate: bool
    escalation_reason: Optional[str]
    
    # ========== RESPONSE GENERATION ==========
    # Generated response
    response_text: str
    response_language: str
    response_tone: str  # PROFESSIONAL, EMPATHETIC, APOLOGETIC
    
    # Alternative suggestions for agent
    suggested_replies: List[str]
    
    # Confidence in response
    response_confidence: float
    
    # ========== COMPLIANCE ==========
    compliance_passed: bool
    compliance_warnings: List[str]
    consent_verified: bool
    
    # ========== CONVERSATION HISTORY ==========
    chat_history: List[Dict[str, str]]  # [{role: "user/assistant", content: "..."}]
    conversation_summary: str  # Running summary of conversation
    
    # ========== INTERNAL ==========
    llm_prompt: str
    llm_response: str
    errors: List[str]
    processing_time_ms: float


class AgentAssistState(TypedDict):
    """
    State for Agent Assist mode - helping human agents respond.
    """
    # Session
    agent_id: str
    interaction_id: str
    customer_id: str
    
    # Current message
    customer_message: str
    
    # Context loaded
    customer_360_loaded: bool
    customer_summary: str
    interaction_summary: str
    sentiment_analysis: str
    
    # AI assistance
    suggested_replies: List[Dict[str, Any]]  # [{text, confidence, tone}]
    recommended_actions: List[str]
    knowledge_base_matches: List[Dict[str, Any]]
    similar_resolved_cases: List[Dict[str, Any]]
    
    # Compliance
    compliance_warnings: List[str]
    required_disclosures: List[str]
    
    # Internal
    errors: List[str]
