"""
OmniSync - Unified Customer Communication Brain
LangGraph-based Central Agent for Customer Communication Intelligence

This is the heart of OmniSync - processes customer messages through:
1. Language Detection
2. Intent Classification
3. Sentiment Analysis
4. Duplicate Detection
5. Decision Engine (auto-reply / escalate / alert)
"""

import json
import time
from typing import Dict, Any, List
from langgraph.graph import StateGraph, END
from models.agent_models import OmniSyncBrainState
from models.db_models import (
    ChannelMessage, Customer, DecisionResult, DecisionAction,
    SentimentLevel, IntentCategory, Language, EscalationReason, PriorityLevel
)
from llm.groq_client import groq_client
from agent.persona import OMNISYNC_BRAIN_PROMPT
from agent.memory import conversation_memory
from agent.recommendations import decision_manager
from config.settings import settings
from utils.logger import setup_logger

logger = setup_logger(__name__)


# =============================================================================
# NODE 1: LOAD CONTEXT
# =============================================================================

def load_context_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Load customer context and conversation history"""
    logger.info("OmniSync Node: load_context")
    start_time = time.time()
    
    try:
        # Get customer info from memory
        customer_id = state.get("customer_id", "")
        if customer_id:
            customer_data = conversation_memory.get_customer_context(customer_id)
            if customer_data:
                state["customer"] = customer_data.get("customer")
            
            # Get recent conversation history
            history = conversation_memory.get_conversation_history(customer_id, limit=10)
            state["conversation_history"] = history
        
        if "errors" not in state:
            state["errors"] = []
            
    except Exception as e:
        logger.error(f"Error loading context: {e}")
        state["errors"] = state.get("errors", []) + [f"Context load error: {str(e)}"]
    
    state["processing_time_ms"] = (time.time() - start_time) * 1000
    return state


# =============================================================================
# NODE 2: ANALYZE MESSAGE (Intent, Sentiment, Language)
# =============================================================================

def analyze_message_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Analyze message for intent, sentiment, and language using LLM"""
    logger.info("OmniSync Node: analyze_message")
    start_time = time.time()
    
    message = state.get("incoming_message")
    if not message:
        state["errors"] = state.get("errors", []) + ["No message to analyze"]
        return state
    
    # Build context for LLM
    customer = state.get("customer")
    customer_context = ""
    if customer:
        customer_context = f"""
Customer Profile:
- Name: {customer.name}
- Segment: {customer.segment}
- VIP: {customer.is_vip}
- Preferred Language: {customer.preferred_language.value}
- Relationship Health: Based on NPS {customer.nps_score}
"""
    
    conversation_context = ""
    history = state.get("conversation_history", [])
    if history:
        recent = history[-3:]  # Last 3 messages
        conversation_context = "\nRecent conversation:\n" + "\n".join(
            f"- {h.direction}: {h.content[:100]}..." for h in recent
        )
    
    prompt = f"""
Analyze this customer message for a banking application:

MESSAGE: "{message.content}"
CHANNEL: {message.channel.value}
{customer_context}
{conversation_context}

Perform comprehensive analysis and return JSON response as specified.
"""
    
    state["llm_prompt"] = prompt
    
    try:
        response = groq_client.get_completion(
            system_prompt=OMNISYNC_BRAIN_PROMPT,
            user_prompt=prompt,
            response_format={"type": "json_object"}
        )
        state["llm_response"] = response or "{}"
        
        # Parse the response
        if response:
            analysis = json.loads(response)
            
            # Extract intent
            intent_str = analysis.get("intent", "GENERAL_SUPPORT")
            try:
                state["intent_detected"] = IntentCategory(intent_str)
            except ValueError:
                state["intent_detected"] = IntentCategory.GENERAL_SUPPORT
            state["intent_confidence"] = float(analysis.get("intent_confidence", 0.8))
            state["intent_entities"] = analysis.get("key_entities", {})
            
            # Extract sentiment
            sentiment_str = analysis.get("sentiment", "NEUTRAL")
            try:
                state["sentiment"] = SentimentLevel(sentiment_str)
            except ValueError:
                state["sentiment"] = SentimentLevel.NEUTRAL
            state["sentiment_score"] = float(analysis.get("sentiment_score", 0.0))
            state["sentiment_confidence"] = float(analysis.get("sentiment_confidence", 0.8))
            state["emotions"] = analysis.get("emotions", {})
            state["frustration_indicators"] = []
            if analysis.get("emotions", {}).get("frustration", 0) > 0.5:
                state["frustration_indicators"].append("High frustration detected")
            state["urgency_score"] = float(analysis.get("emotions", {}).get("urgency", 0.5))
            
            # Extract language
            lang_str = analysis.get("language", "en")
            try:
                state["language_detected"] = Language(lang_str)
            except ValueError:
                state["language_detected"] = Language.ENGLISH
            state["language_confidence"] = float(analysis.get("language_confidence", 0.9))
            state["original_text"] = message.content
            state["translated_text"] = analysis.get("english_translation") or message.content
            
            # Store suggested response for later
            state["suggested_reply"] = analysis.get("suggested_response", "")
            state["alternative_replies"] = analysis.get("suggested_alternatives", [])
            
            # Initial duplicate flag
            state["is_duplicate"] = analysis.get("is_potential_duplicate", False)
            
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse LLM response: {e}")
        state["errors"] = state.get("errors", []) + [f"LLM parse error: {str(e)}"]
        # Set defaults
        state["intent_detected"] = IntentCategory.GENERAL_SUPPORT
        state["sentiment"] = SentimentLevel.NEUTRAL
        state["language_detected"] = Language.ENGLISH
        
    except Exception as e:
        logger.error(f"Analysis error: {e}")
        state["errors"] = state.get("errors", []) + [f"Analysis error: {str(e)}"]
    
    state["processing_time_ms"] = state.get("processing_time_ms", 0) + (time.time() - start_time) * 1000
    return state


# =============================================================================
# NODE 3: CHECK DUPLICATES
# =============================================================================

def check_duplicates_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Check if this message is a duplicate of recent complaints"""
    logger.info("OmniSync Node: check_duplicates")
    
    message = state.get("incoming_message")
    customer_id = state.get("customer_id", "")
    
    if not message or not customer_id:
        return state
    
    # Check recent complaints from same customer
    recent_complaints = conversation_memory.get_recent_complaints(customer_id, hours=24)
    
    if recent_complaints:
        # Simple similarity check (in production, use vector similarity)
        message_lower = message.content.lower()
        for complaint in recent_complaints:
            complaint_text = complaint.get("description", "").lower()
            # Check for significant word overlap
            message_words = set(message_lower.split())
            complaint_words = set(complaint_text.split())
            overlap = len(message_words & complaint_words)
            similarity = overlap / max(len(message_words), 1)
            
            if similarity > settings.DUPLICATE_SIMILARITY_THRESHOLD:
                state["is_duplicate"] = True
                state["duplicate_of_complaint_ref"] = complaint.get("complaint_ref")
                state["similarity_score"] = similarity
                break
    
    return state


# =============================================================================
# NODE 4: COMPLIANCE CHECK
# =============================================================================

def compliance_check_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Check governance and compliance rules"""
    logger.info("OmniSync Node: compliance_check")
    
    customer = state.get("customer")
    state["compliance_passed"] = True
    state["compliance_flags"] = []
    state["consent_verified"] = True
    state["dnc_check_passed"] = True
    
    if customer:
        # Check DNC status
        if customer.is_dnc:
            state["dnc_check_passed"] = False
            state["compliance_flags"].append("Customer is on DNC list - outbound contact restricted")
        
        # Check consent (simplified - would query consent records in production)
        # For now, assume consent is verified for inbound messages
        
    return state


# =============================================================================
# NODE 5: DECISION ENGINE
# =============================================================================

def decision_engine_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Make decision: auto-reply, escalate, or alert"""
    logger.info("OmniSync Node: decision_engine")
    
    sentiment = state.get("sentiment", SentimentLevel.NEUTRAL)
    sentiment_score = state.get("sentiment_score", 0.0)
    intent = state.get("intent_detected", IntentCategory.GENERAL_SUPPORT)
    customer = state.get("customer")
    intent_confidence = state.get("intent_confidence", 0.0)
    
    # Default decision
    decision = DecisionAction.AUTO_REPLY
    escalation_reason = None
    priority = PriorityLevel.MEDIUM
    confidence = intent_confidence
    reasoning = "Standard query handling"
    
    # RULE 1: Very angry customer → Escalate
    if sentiment == SentimentLevel.VERY_NEGATIVE or sentiment_score < settings.ANGRY_CUSTOMER_SENTIMENT_THRESHOLD:
        decision = DecisionAction.ESCALATE_TO_AGENT
        escalation_reason = EscalationReason.ANGRY_CUSTOMER
        priority = PriorityLevel.HIGH
        reasoning = f"Very negative sentiment detected (score: {sentiment_score:.2f})"
    
    # RULE 2: Fraud report → High priority alert
    elif intent == IntentCategory.FRAUD_REPORT:
        decision = DecisionAction.HIGH_PRIORITY_ALERT
        escalation_reason = EscalationReason.FRAUD_SUSPECTED
        priority = PriorityLevel.CRITICAL
        reasoning = "Fraud report requires immediate attention"
    
    # RULE 3: VIP customer with complaint → Escalate
    elif customer and customer.is_vip and intent in [IntentCategory.COMPLAINT, IntentCategory.TRANSACTION_DISPUTE]:
        decision = DecisionAction.ESCALATE_TO_AGENT
        escalation_reason = EscalationReason.HIGH_VALUE_CUSTOMER
        priority = PriorityLevel.HIGH
        reasoning = "VIP customer complaint requires personal attention"
    
    # RULE 4: Duplicate complaint → Escalate (repeated contact)
    elif state.get("is_duplicate"):
        decision = DecisionAction.ESCALATE_TO_AGENT
        escalation_reason = EscalationReason.REPEATED_CONTACT
        priority = PriorityLevel.HIGH
        reasoning = f"Duplicate of existing complaint: {state.get('duplicate_of_complaint_ref')}"
    
    # RULE 5: Complex issues → Route to specialist
    elif intent in [IntentCategory.LOAN_INQUIRY, IntentCategory.CLOSURE_REQUEST]:
        decision = DecisionAction.ROUTE_TO_SPECIALIST
        priority = PriorityLevel.MEDIUM
        reasoning = f"Complex query type ({intent.value}) requires specialist"
        state["route_to_team"] = "LOANS" if intent == IntentCategory.LOAN_INQUIRY else "RETENTION"
    
    # RULE 6: Low confidence → Queue for review
    elif intent_confidence < 0.6:
        decision = DecisionAction.QUEUE_FOR_REVIEW
        priority = PriorityLevel.LOW
        reasoning = f"Low intent confidence ({intent_confidence:.2f}) - needs human review"
    
    # RULE 7: High confidence, positive/neutral sentiment → Auto-reply
    elif intent_confidence >= settings.AUTO_REPLY_CONFIDENCE_THRESHOLD and sentiment_score >= -0.2:
        decision = DecisionAction.AUTO_REPLY
        reasoning = f"High confidence ({intent_confidence:.2f}), acceptable sentiment"
    
    # Store decision
    state["decision_action"] = decision
    state["decision_confidence"] = confidence
    state["decision_reasoning"] = reasoning
    state["should_escalate"] = decision in [DecisionAction.ESCALATE_TO_AGENT, DecisionAction.HIGH_PRIORITY_ALERT]
    state["escalation_reason"] = escalation_reason
    state["escalation_priority"] = priority
    state["should_auto_reply"] = decision == DecisionAction.AUTO_REPLY
    
    # Set language for response
    state["suggested_reply_language"] = state.get("language_detected", Language.ENGLISH)
    
    return state


# =============================================================================
# NODE 6: GENERATE RESPONSE (if auto-reply)
# =============================================================================

def generate_response_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Generate auto-reply if decision is AUTO_REPLY"""
    logger.info("OmniSync Node: generate_response")
    
    if not state.get("should_auto_reply"):
        return state
    
    # Use the suggested reply from analysis if available
    if state.get("suggested_reply"):
        return state
    
    # Otherwise generate one
    message = state.get("incoming_message")
    if not message:
        return state
    
    intent = state.get("intent_detected", IntentCategory.GENERAL_SUPPORT)
    language = state.get("language_detected", Language.ENGLISH)
    
    prompt = f"""
Generate a helpful, empathetic response for this banking customer query:

Customer message: "{message.content}"
Intent: {intent.value}
Respond in: {language.value}

Return JSON:
{{
    "response": "Your response text",
    "tone": "EMPATHETIC"
}}
"""
    
    try:
        response = groq_client.get_completion(
            system_prompt="You are a helpful banking customer service agent. Be empathetic and professional.",
            user_prompt=prompt,
            response_format={"type": "json_object"}
        )
        if response:
            data = json.loads(response)
            state["suggested_reply"] = data.get("response", "")
    except Exception as e:
        logger.error(f"Response generation error: {e}")
    
    return state


# =============================================================================
# NODE 7: FINALIZE & STORE
# =============================================================================

def finalize_node(state: OmniSyncBrainState) -> OmniSyncBrainState:
    """Finalize decision and store results"""
    logger.info("OmniSync Node: finalize")
    
    # Create decision result
    message = state.get("incoming_message")
    
    decision_result = DecisionResult(
        message_id=message.id if message else "",
        interaction_id=state.get("interaction_id", ""),
        action=state.get("decision_action", DecisionAction.QUEUE_FOR_REVIEW),
        confidence=state.get("decision_confidence", 0.0),
        reasoning=state.get("decision_reasoning", ""),
        suggested_response=state.get("suggested_reply"),
        suggested_response_language=state.get("suggested_reply_language", Language.ENGLISH),
        escalation_required=state.get("should_escalate", False),
        escalation_reason=state.get("escalation_reason"),
        priority_override=state.get("escalation_priority"),
        routing_suggestion=state.get("route_to_team"),
        compliance_flags=state.get("compliance_flags", [])
    )
    
    state["decision_result"] = decision_result
    
    # Generate AI summary
    intent = state.get("intent_detected", IntentCategory.GENERAL_SUPPORT)
    sentiment = state.get("sentiment", SentimentLevel.NEUTRAL)
    state["ai_summary"] = f"{intent.value} query with {sentiment.value} sentiment. Decision: {state.get('decision_action', 'PENDING').value}"
    
    # Store decision
    decision_manager.add_decision(decision_result)
    
    # Check if alert needed
    if state.get("decision_action") == DecisionAction.HIGH_PRIORITY_ALERT:
        state["should_alert"] = True
        state["alert_type"] = state.get("escalation_reason", EscalationReason.COMPLEX_ISSUE).value
        state["alert_message"] = f"High priority: {state.get('decision_reasoning')}"
    else:
        state["should_alert"] = False
    
    return state


# =============================================================================
# CONDITIONAL EDGES
# =============================================================================

def check_needs_response(state: OmniSyncBrainState) -> str:
    """Check if we need to generate a response"""
    if state.get("should_auto_reply") and not state.get("suggested_reply"):
        return "generate_response"
    return "finalize"


# =============================================================================
# BUILD THE GRAPH
# =============================================================================

def build_omnisync_brain() -> StateGraph:
    """Build and compile the OmniSync Brain graph"""
    
    workflow = StateGraph(OmniSyncBrainState)
    
    # Add nodes
    workflow.add_node("load_context", load_context_node)
    workflow.add_node("analyze_message", analyze_message_node)
    workflow.add_node("check_duplicates", check_duplicates_node)
    workflow.add_node("compliance_check", compliance_check_node)
    workflow.add_node("decision_engine", decision_engine_node)
    workflow.add_node("generate_response", generate_response_node)
    workflow.add_node("finalize", finalize_node)
    
    # Set entry point
    workflow.set_entry_point("load_context")
    
    # Add edges
    workflow.add_edge("load_context", "analyze_message")
    workflow.add_edge("analyze_message", "check_duplicates")
    workflow.add_edge("check_duplicates", "compliance_check")
    workflow.add_edge("compliance_check", "decision_engine")
    
    # Conditional: generate response if needed
    workflow.add_conditional_edges(
        "decision_engine",
        check_needs_response,
        {
            "generate_response": "generate_response",
            "finalize": "finalize"
        }
    )
    
    workflow.add_edge("generate_response", "finalize")
    workflow.add_edge("finalize", END)
    
    return workflow.compile()


# Global instance
omnisync_brain = build_omnisync_brain()

# Legacy alias for backward compatibility
dba_agent = omnisync_brain
