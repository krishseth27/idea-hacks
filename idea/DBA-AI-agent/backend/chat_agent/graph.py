"""
OmniSync - Unified Customer Communication Brain
Customer Service Chat Agent Graph

LangGraph-based chat agent for handling customer conversations.
Provides context-aware, empathetic responses in multiple languages.
"""

import json
import time
from typing import Dict, List
from langgraph.graph import StateGraph, END
from models.chat_models import CustomerChatState
from models.db_models import Language, IntentCategory, SentimentLevel, DecisionAction
from llm.groq_client import groq_client
from agent.persona import CHAT_AGENT_PROMPT
from utils.logger import setup_logger

logger = setup_logger(__name__)


# =============================================================================
# NODE 1: ANALYZE INPUT
# =============================================================================

def analyze_input_node(state: CustomerChatState) -> CustomerChatState:
    """Analyze customer message for language, intent, and sentiment"""
    logger.info("ChatNode: analyze_input")
    start_time = time.time()
    
    message = state.get("user_message", "")
    customer_context = f"""
Customer: {state.get('customer_name')} ({state.get('customer_segment')})
VIP: {state.get('customer_is_vip')}
Preferred Language: {state.get('customer_preferred_language')}
Relationship Health: {state.get('customer_relationship_health')}
Active Complaints: {state.get('active_complaints_summary')}
"""
    
    # Build history context
    history = state.get("chat_history", [])
    history_text = ""
    if history:
        recent = history[-5:]
        history_text = "\nRecent conversation:\n" + "\n".join(
            f"- {h.get('role', 'user').upper()}: {h.get('content', '')[:100]}" 
            for h in recent
        )
    
    prompt = f"""
Analyze this customer message for a banking chat application:

MESSAGE: "{message}"
{customer_context}
{history_text}

Return JSON with:
{{
    "language": "en|hi|bho|ta|te|mr|bn|gu",
    "language_confidence": 0.0-1.0,
    "needs_translation": true/false,
    "english_translation": "translation if not English",
    "intent": "ACCOUNT_INQUIRY|TRANSACTION_DISPUTE|CARD_SERVICES|LOAN_INQUIRY|COMPLAINT|FEEDBACK|KYC_UPDATE|PAYMENT_ISSUE|FRAUD_REPORT|GENERAL_SUPPORT|PRODUCT_INQUIRY|CLOSURE_REQUEST",
    "intent_confidence": 0.0-1.0,
    "entities": {{"amount": null, "date": null, "account_type": null}},
    "sentiment": "VERY_NEGATIVE|NEGATIVE|NEUTRAL|POSITIVE|VERY_POSITIVE",
    "sentiment_score": -1.0 to 1.0,
    "is_angry": true/false,
    "frustration_level": "LOW|MEDIUM|HIGH"
}}
"""
    
    try:
        response = groq_client.get_completion(
            system_prompt="You are a multilingual banking analysis AI. Analyze customer messages accurately.",
            user_prompt=prompt,
            response_format={"type": "json_object"}
        )
        
        if response:
            analysis = json.loads(response)
            
            state["detected_language"] = analysis.get("language", "en")
            state["language_confidence"] = float(analysis.get("language_confidence", 0.9))
            state["needs_translation"] = analysis.get("needs_translation", False)
            state["translated_message"] = analysis.get("english_translation", message)
            state["detected_intent"] = analysis.get("intent", "GENERAL_SUPPORT")
            state["intent_confidence"] = float(analysis.get("intent_confidence", 0.8))
            state["extracted_entities"] = analysis.get("entities", {})
            state["detected_sentiment"] = analysis.get("sentiment", "NEUTRAL")
            state["sentiment_score"] = float(analysis.get("sentiment_score", 0.0))
            state["sentiment_confidence"] = float(analysis.get("sentiment_confidence", 0.8))
            state["is_angry"] = analysis.get("is_angry", False)
            state["frustration_level"] = analysis.get("frustration_level", "LOW")
            
    except Exception as e:
        logger.error(f"Analysis error: {e}")
        state["errors"] = state.get("errors", []) + [str(e)]
        # Set defaults
        state["detected_language"] = "en"
        state["detected_intent"] = "GENERAL_SUPPORT"
        state["detected_sentiment"] = "NEUTRAL"
    
    state["processing_time_ms"] = (time.time() - start_time) * 1000
    return state


# =============================================================================
# NODE 2: DECIDE ACTION
# =============================================================================

def decide_action_node(state: CustomerChatState) -> CustomerChatState:
    """Decide whether to auto-reply, escalate, or take other action"""
    logger.info("ChatNode: decide_action")
    
    sentiment_score = state.get("sentiment_score", 0.0)
    is_angry = state.get("is_angry", False)
    intent = state.get("detected_intent", "GENERAL_SUPPORT")
    is_vip = state.get("customer_is_vip", False)
    intent_confidence = state.get("intent_confidence", 0.0)
    
    # Default: auto-reply
    action = "AUTO_REPLY"
    should_escalate = False
    escalation_reason = None
    
    # Escalation rules
    if is_angry or sentiment_score < -0.5:
        action = "ESCALATE_TO_AGENT"
        should_escalate = True
        escalation_reason = "ANGRY_CUSTOMER"
    elif intent == "FRAUD_REPORT":
        action = "HIGH_PRIORITY_ALERT"
        should_escalate = True
        escalation_reason = "FRAUD_SUSPECTED"
    elif is_vip and intent in ["COMPLAINT", "TRANSACTION_DISPUTE"]:
        action = "ESCALATE_TO_AGENT"
        should_escalate = True
        escalation_reason = "HIGH_VALUE_CUSTOMER"
    elif intent == "CLOSURE_REQUEST":
        action = "ROUTE_TO_SPECIALIST"
        should_escalate = True
        escalation_reason = "COMPLEX_ISSUE"
    elif intent_confidence < 0.5:
        action = "QUEUE_FOR_REVIEW"
    
    state["decision_action"] = action
    state["should_escalate"] = should_escalate
    state["escalation_reason"] = escalation_reason
    
    return state


# =============================================================================
# NODE 3: GENERATE RESPONSE
# =============================================================================

def generate_response_node(state: CustomerChatState) -> CustomerChatState:
    """Generate empathetic response in customer's language"""
    logger.info("ChatNode: generate_response")
    start_time = time.time()
    
    message = state.get("user_message", "")
    detected_lang = state.get("detected_language", "en")
    intent = state.get("detected_intent", "GENERAL_SUPPORT")
    sentiment = state.get("detected_sentiment", "NEUTRAL")
    is_angry = state.get("is_angry", False)
    customer_name = state.get("customer_name", "Customer")
    
    # Determine response tone based on sentiment
    if is_angry or sentiment in ["VERY_NEGATIVE", "NEGATIVE"]:
        tone = "APOLOGETIC"
    else:
        tone = "PROFESSIONAL"
    
    # Build history context
    history = state.get("chat_history", [])
    history_text = ""
    if history:
        recent = history[-3:]
        history_text = "\nConversation so far:\n" + "\n".join(
            f"- {h.get('role', 'user').upper()}: {h.get('content', '')[:150]}" 
            for h in recent
        )
    
    prompt = f"""
Generate a customer service response for this banking conversation:

CUSTOMER MESSAGE: "{message}"
DETECTED INTENT: {intent}
DETECTED SENTIMENT: {sentiment}
CUSTOMER NAME: {customer_name}
RESPOND IN LANGUAGE: {detected_lang}
TONE: {tone}
{history_text}

Guidelines:
- Be empathetic and professional
- If angry customer, apologize sincerely first
- Provide helpful information or next steps
- Use the customer's language ({detected_lang})
- Keep response concise but complete

Return JSON:
{{
    "response": "Your response text in the specified language",
    "tone": "{tone}",
    "suggested_alternatives": ["alternative response 1", "alternative response 2"],
    "follow_up_needed": true/false,
    "confidence": 0.0-1.0
}}
"""
    
    try:
        response = groq_client.get_completion(
            system_prompt=CHAT_AGENT_PROMPT,
            user_prompt=prompt,
            response_format={"type": "json_object"}
        )
        
        if response:
            data = json.loads(response)
            state["response_text"] = data.get("response", "I apologize, but I need a moment to process your request.")
            state["response_tone"] = data.get("tone", tone)
            state["suggested_replies"] = data.get("suggested_alternatives", [])
            state["response_confidence"] = float(data.get("confidence", 0.8))
        else:
            state["response_text"] = get_fallback_response(detected_lang, intent, is_angry)
            state["response_confidence"] = 0.5
            
    except Exception as e:
        logger.error(f"Response generation error: {e}")
        state["response_text"] = get_fallback_response(detected_lang, intent, is_angry)
        state["response_confidence"] = 0.3
        state["errors"] = state.get("errors", []) + [str(e)]
    
    state["response_language"] = detected_lang
    state["processing_time_ms"] = state.get("processing_time_ms", 0) + (time.time() - start_time) * 1000
    
    return state


def get_fallback_response(language: str, intent: str, is_angry: bool) -> str:
    """Get fallback response in specified language"""
    
    if language == "hi":
        if is_angry:
            return "मैं आपकी असुविधा के लिए क्षमा चाहता/चाहती हूं। कृपया मुझे अपनी समस्या के बारे में और बताएं ताकि मैं आपकी मदद कर सकूं।"
        return "नमस्ते! मैं आपकी कैसे मदद कर सकता/सकती हूं? कृपया अपना प्रश्न विस्तार से बताएं।"
    elif language == "bho":
        if is_angry:
            return "हम रउआ के तकलीफ खातिर माफी चाहत बानी। कृपया हमके बतावल जाव की हम रउआ के कइसे मदद कर सकत बानी।"
        return "नमस्कार! हम रउआ के कइसे मदद कर सकत बानी?"
    else:  # English default
        if is_angry:
            return "I sincerely apologize for the inconvenience you've experienced. Please share more details about your concern so I can assist you better."
        return "Hello! Thank you for reaching out. How may I assist you today?"


# =============================================================================
# NODE 4: COMPLIANCE CHECK
# =============================================================================

def compliance_check_node(state: CustomerChatState) -> CustomerChatState:
    """Check response for compliance issues"""
    logger.info("ChatNode: compliance_check")
    
    response = state.get("response_text", "")
    warnings = []
    
    # Check for sensitive info patterns
    sensitive_patterns = ["otp", "password", "cvv", "pin"]
    for pattern in sensitive_patterns:
        if pattern in response.lower():
            warnings.append(f"Response may reference sensitive data: {pattern.upper()}")
    
    # Check for financial commitments
    commitment_words = ["guaranteed", "100%", "promise", "definitely will"]
    for word in commitment_words:
        if word in response.lower():
            warnings.append("Response may contain commitment language - verify accuracy")
    
    state["compliance_passed"] = len(warnings) == 0
    state["compliance_warnings"] = warnings
    
    return state


# =============================================================================
# NODE 5: FINALIZE
# =============================================================================

def finalize_node(state: CustomerChatState) -> CustomerChatState:
    """Finalize state and prepare response"""
    logger.info("ChatNode: finalize")
    
    # Generate conversation summary
    message = state.get("user_message", "")
    response = state.get("response_text", "")
    intent = state.get("detected_intent", "GENERAL_SUPPORT")
    
    state["conversation_summary"] = f"Customer {intent} query processed. Response provided."
    
    return state


# =============================================================================
# BUILD THE GRAPH
# =============================================================================

def build_customer_chat_graph() -> StateGraph:
    """Build and compile the customer chat agent graph"""
    
    workflow = StateGraph(CustomerChatState)
    
    # Add nodes
    workflow.add_node("analyze_input", analyze_input_node)
    workflow.add_node("decide_action", decide_action_node)
    workflow.add_node("generate_response", generate_response_node)
    workflow.add_node("compliance_check", compliance_check_node)
    workflow.add_node("finalize", finalize_node)
    
    # Set entry point
    workflow.set_entry_point("analyze_input")
    
    # Add edges (linear flow for chat)
    workflow.add_edge("analyze_input", "decide_action")
    workflow.add_edge("decide_action", "generate_response")
    workflow.add_edge("generate_response", "compliance_check")
    workflow.add_edge("compliance_check", "finalize")
    workflow.add_edge("finalize", END)
    
    return workflow.compile()


# Global instance
customer_chat_graph = build_customer_chat_graph()

# Legacy alias
chat_agent_graph = customer_chat_graph
