"""
OmniSync - Unified Customer Communication Brain
Chat API Routes - Customer Service Chat Interface
"""

from fastapi import APIRouter, HTTPException
from typing import Optional
import time

from models.api_models import ChatRequest, ChatResponse, AgentAssistResponse, SuggestedReply
from models.chat_models import CustomerChatState
from models.db_models import (
    Channel, Language, IntentCategory, SentimentLevel, DecisionAction
)
from chat_agent.graph import customer_chat_graph
from chat_agent.memory import chat_memory
from data_collection.poller import collector
from agent.memory import conversation_memory
from utils.logger import setup_logger

logger = setup_logger(__name__)
router = APIRouter()


@router.post("/message", response_model=ChatResponse)
async def process_chat_message(request: ChatRequest):
    """
    Process a customer chat message through the OmniSync chat agent.
    Returns AI-generated response with sentiment, intent, and suggested actions.
    """
    start_time = time.time()
    
    try:
        # Get customer context
        customer = collector.get_customer(request.customer_id)
        customer_name = customer.name if customer else "Customer"
        customer_segment = customer.segment if customer else "RETAIL"
        is_vip = customer.is_vip if customer else False
        preferred_lang = customer.preferred_language.value if customer else "en"
        
        # Get customer history summary
        context = conversation_memory.get_customer_context(request.customer_id)
        relationship_health = context.get("relationship_health", "GOOD") if context else "GOOD"
        
        # Get conversation history
        history = chat_memory.get_history(request.session_id)
        
        # Get active complaints for context
        complaints = [c for c in collector.get_open_complaints() if c.customer_id == request.customer_id]
        complaints_summary = f"{len(complaints)} active complaints" if complaints else "No active complaints"
        
        # Build initial state
        initial_state: CustomerChatState = {
            "session_id": request.session_id,
            "customer_id": request.customer_id,
            "channel": request.channel.value,
            "interaction_id": "",
            
            # Input
            "user_message": request.message,
            "message_language_hint": request.language_hint.value if request.language_hint else None,
            
            # Customer context
            "customer_name": customer_name,
            "customer_segment": customer_segment,
            "customer_preferred_language": preferred_lang,
            "customer_is_vip": is_vip,
            "customer_relationship_health": relationship_health,
            "customer_context_summary": f"{customer_segment} customer since relationship established",
            "active_complaints_summary": complaints_summary,
            "recent_interactions_summary": f"{context.get('total_interactions', 0)} total interactions" if context else "New customer",
            
            # Analysis (will be filled by graph)
            "detected_language": "en",
            "language_confidence": 0.0,
            "needs_translation": False,
            "translated_message": "",
            "detected_intent": "GENERAL_SUPPORT",
            "intent_confidence": 0.0,
            "extracted_entities": {},
            "detected_sentiment": "NEUTRAL",
            "sentiment_score": 0.0,
            "sentiment_confidence": 0.0,
            "is_angry": False,
            "frustration_level": "LOW",
            
            # Decision
            "decision_action": "AUTO_REPLY",
            "should_escalate": False,
            "escalation_reason": None,
            
            # Response
            "response_text": "",
            "response_language": preferred_lang,
            "response_tone": "PROFESSIONAL",
            "suggested_replies": [],
            "response_confidence": 0.0,
            
            # Compliance
            "compliance_passed": True,
            "compliance_warnings": [],
            "consent_verified": True,
            
            # History
            "chat_history": history,
            "conversation_summary": "",
            
            # Internal
            "llm_prompt": "",
            "llm_response": "",
            "errors": [],
            "processing_time_ms": 0.0
        }
        
        # Invoke the chat graph
        final_state = customer_chat_graph.invoke(initial_state)
        
        processing_time = (time.time() - start_time) * 1000
        
        # Save to conversation memory
        chat_memory.add_message(request.session_id, "user", request.message)
        chat_memory.add_message(request.session_id, "assistant", final_state.get("response_text", ""))
        
        # Parse detected values
        try:
            intent = IntentCategory(final_state.get("detected_intent", "GENERAL_SUPPORT"))
        except ValueError:
            intent = IntentCategory.GENERAL_SUPPORT
            
        try:
            sentiment = SentimentLevel(final_state.get("detected_sentiment", "NEUTRAL"))
        except ValueError:
            sentiment = SentimentLevel.NEUTRAL
            
        try:
            action = DecisionAction(final_state.get("decision_action", "AUTO_REPLY"))
        except ValueError:
            action = DecisionAction.AUTO_REPLY
        
        # Build response
        return ChatResponse(
            response=final_state.get("response_text", "I apologize, I couldn't process your request. Please try again."),
            response_language=Language(final_state.get("response_language", "en")),
            intent_detected=intent,
            intent_confidence=float(final_state.get("intent_confidence", 0.0)),
            sentiment_detected=sentiment,
            sentiment_score=float(final_state.get("sentiment_score", 0.0)),
            action_taken=action,
            suggested_replies=final_state.get("suggested_replies", []),
            escalation_triggered=final_state.get("should_escalate", False),
            escalation_reason=final_state.get("escalation_reason"),
            interaction_id=final_state.get("interaction_id", ""),
            confidence=float(final_state.get("response_confidence", 0.0)),
            processing_time_ms=processing_time,
            compliance_flags=final_state.get("compliance_warnings", [])
        )
        
    except Exception as e:
        logger.error(f"Chat processing failed: {e}")
        return ChatResponse(
            response="I apologize, but I encountered an error processing your message. Please try again or contact our support team.",
            response_language=Language.ENGLISH,
            intent_detected=IntentCategory.GENERAL_SUPPORT,
            sentiment_detected=SentimentLevel.NEUTRAL,
            action_taken=DecisionAction.QUEUE_FOR_REVIEW,
            confidence=0.0,
            processing_time_ms=(time.time() - start_time) * 1000,
            compliance_flags=[f"Processing error: {str(e)}"]
        )


@router.post("/agent-assist", response_model=AgentAssistResponse)
async def get_agent_assist(
    interaction_id: str,
    customer_id: str,
    customer_message: str
):
    """
    Get AI assistance for a human agent handling a customer conversation.
    Provides suggested replies, context summary, and compliance warnings.
    """
    try:
        # Get customer context
        customer = collector.get_customer(customer_id)
        context = conversation_memory.get_customer_context(customer_id)
        
        # Generate customer summary
        if customer:
            customer_summary = f"{customer.name} ({customer.segment})"
            if customer.is_vip:
                customer_summary += " - VIP Customer"
            customer_summary += f"\nRelationship Health: {context.get('relationship_health', 'GOOD') if context else 'GOOD'}"
        else:
            customer_summary = "Customer details not available"
        
        # Generate interaction summary
        interaction_summary = f"Customer message: {customer_message[:200]}..."
        
        # Simple sentiment analysis (would use LLM in production)
        negative_words = ["angry", "frustrated", "terrible", "worst", "fraud", "cheat"]
        is_negative = any(word in customer_message.lower() for word in negative_words)
        sentiment = "Negative - Customer appears frustrated" if is_negative else "Neutral to Positive"
        
        # Generate suggested replies
        suggested_replies = []
        
        if is_negative:
            suggested_replies.append(SuggestedReply(
                text="I sincerely apologize for the inconvenience you've faced. I understand your frustration and I'm here to help resolve this immediately.",
                language=Language.ENGLISH,
                confidence=0.9,
                tone="APOLOGETIC"
            ))
        
        suggested_replies.append(SuggestedReply(
            text="Thank you for reaching out. I'd be happy to help you with this. Could you please provide a few more details?",
            language=Language.ENGLISH,
            confidence=0.85,
            tone="PROFESSIONAL"
        ))
        
        suggested_replies.append(SuggestedReply(
            text="I understand your concern completely. Let me look into this right away and find the best solution for you.",
            language=Language.ENGLISH,
            confidence=0.8,
            tone="EMPATHETIC"
        ))
        
        return AgentAssistResponse(
            customer_summary=customer_summary,
            interaction_summary=interaction_summary,
            sentiment_analysis=sentiment,
            suggested_replies=suggested_replies,
            recommended_actions=["Acknowledge concern", "Request details if needed", "Provide resolution timeline"],
            compliance_warnings=["Ensure customer verification before sharing account details"],
            similar_past_cases=[]
        )
        
    except Exception as e:
        logger.error(f"Agent assist failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_chat_history(session_id: str = "default_session"):
    """Get conversation history for a session"""
    return chat_memory.get_history(session_id)


@router.delete("/history")
async def clear_chat_history(session_id: str = "default_session"):
    """Clear conversation history for a session"""
    chat_memory.clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}


@router.get("/sessions")
async def list_chat_sessions():
    """List all active chat sessions"""
    return chat_memory.list_sessions()
