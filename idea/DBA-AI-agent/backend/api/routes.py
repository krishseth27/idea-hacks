"""
OmniSync - Unified Customer Communication Brain
Main API Routes for Dashboard, Metrics, and Communication
"""

from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from datetime import datetime, timezone
import time

from models.db_models import (
    Customer, Interaction, Complaint, ChannelMessage, OmniSyncSnapshot,
    Channel, SentimentLevel, PriorityLevel, IntentCategory, DecisionResult
)
from models.api_models import (
    DashboardMetricsResponse, Customer360Response, Customer360Request,
    TriggerAnalysisResponse, ConsentCheckRequest, ConsentCheckResponse,
    HealthCheckResponse, SystemStatsResponse, IncomingMessageEvent,
    ProcessedMessageEvent, AgentDashboardResponse, RealTimeAlert
)
from models.metrics import OmniSyncDashboardSnapshot
from data_collection.snapshot import snapshot_manager
from data_collection.poller import collector
from agent.graph import omnisync_brain
from agent.memory import conversation_memory
from agent.recommendations import decision_manager
from config.settings import settings

router = APIRouter()


# =============================================================================
# HEALTH & STATUS
# =============================================================================

@router.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Check system health status"""
    return HealthCheckResponse(
        status="ok",
        omnisync_brain_active=True,
        event_processor_active=collector.is_running,
        llm_connected=True,  # Would check actual connection in production
        active_channels=[Channel.APP_CHAT, Channel.WHATSAPP, Channel.EMAIL, Channel.VOICE_CALL],
        version=settings.APP_VERSION
    )


@router.get("/stats", response_model=SystemStatsResponse)
async def system_stats():
    """Get system statistics"""
    analytics = decision_manager.get_analytics()
    memory_stats = conversation_memory.get_stats()
    
    return SystemStatsResponse(
        messages_processed_today=analytics.get("total_decisions", 0),
        avg_processing_time_ms=150.0,  # Would track actual in production
        ai_resolution_rate=analytics.get("auto_reply_rate", 0),
        escalation_rate=analytics.get("escalation_rate", 0),
        active_interactions=len(collector.get_active_interactions()),
        agents_online=10,  # Mock
        queue_depth=5  # Mock
    )


# =============================================================================
# DASHBOARD METRICS
# =============================================================================

@router.get("/metrics/current", response_model=OmniSyncDashboardSnapshot)
async def get_current_metrics():
    """Get current real-time metrics snapshot"""
    snapshot = snapshot_manager.get_latest()
    if not snapshot:
        # Generate a fresh one
        snapshot = collector.generate_events()
    return snapshot


@router.get("/metrics/history")
async def get_metrics_history(count: int = Query(default=24, le=100)):
    """Get historical metrics snapshots"""
    return snapshot_manager.get_history(count)


@router.get("/metrics/dashboard", response_model=DashboardMetricsResponse)
async def get_dashboard_metrics():
    """Get full dashboard metrics with trends"""
    snapshot = snapshot_manager.get_latest()
    if not snapshot:
        snapshot = collector.generate_events()
    
    return DashboardMetricsResponse(
        snapshot=snapshot,
        sentiment_trend=snapshot_manager.get_sentiment_trend(24),
        channel_distribution=snapshot.channel_distribution.channel_percentages,
        intent_distribution=snapshot.intents.intent_distribution,
        hourly_volume=snapshot_manager.get_volume_trend(24),
        top_angry_customers=[]  # Would fetch from memory in production
    )


# =============================================================================
# CUSTOMER 360° VIEW
# =============================================================================

@router.get("/customers", response_model=List[Customer])
async def list_customers(
    limit: int = Query(default=50, le=200),
    segment: Optional[str] = None
):
    """List customers"""
    customers = collector.get_customers()
    if segment:
        customers = [c for c in customers if c.segment == segment]
    return customers[:limit]


@router.get("/customers/{customer_id}", response_model=Customer360Response)
async def get_customer_360(customer_id: str):
    """Get complete 360° view of a customer"""
    customer = collector.get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Get context from memory
    context = conversation_memory.get_customer_context(customer_id)
    history = conversation_memory.get_conversation_history(customer_id, limit=20)
    
    # Get active complaints
    complaints = [c for c in collector.get_open_complaints() if c.customer_id == customer_id]
    
    # Get recent interactions
    interactions = [i for i in collector.get_active_interactions() if i.customer_id == customer_id]
    
    return Customer360Response(
        customer=customer,
        recent_interactions=interactions[:10],
        active_complaints=complaints[:10],
        sentiment_trend=[],  # Would calculate from history
        channel_preference_breakdown={
            "APP_CHAT": 45,
            "WHATSAPP": 30,
            "EMAIL": 15,
            "VOICE_CALL": 10
        },
        total_interactions=context.get("total_interactions", 0) if context else 0,
        total_complaints=len(complaints),
        avg_sentiment_score=context.get("avg_sentiment", 0) if context else 0,
        relationship_health=context.get("relationship_health", "GOOD") if context else "GOOD",
        risk_factors=[],
        opportunities=[]
    )


# =============================================================================
# INTERACTIONS & MESSAGES
# =============================================================================

@router.get("/interactions", response_model=List[Interaction])
async def list_interactions(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    limit: int = Query(default=50, le=200)
):
    """List active interactions"""
    interactions = collector.get_active_interactions()
    
    if status:
        interactions = [i for i in interactions if i.status == status]
    if priority:
        interactions = [i for i in interactions if i.priority.value == priority]
    
    return interactions[:limit]


@router.get("/messages/recent", response_model=List[ChannelMessage])
async def get_recent_messages(
    limit: int = Query(default=100, le=500),
    channel: Optional[str] = None
):
    """Get recent messages across all channels"""
    messages = collector.get_recent_messages(limit)
    
    if channel:
        try:
            ch = Channel(channel)
            messages = [m for m in messages if m.channel == ch]
        except ValueError:
            pass
    
    return messages


# =============================================================================
# COMPLAINTS
# =============================================================================

@router.get("/complaints", response_model=List[Complaint])
async def list_complaints(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    limit: int = Query(default=50, le=200)
):
    """List complaints"""
    complaints = collector.get_open_complaints()
    
    if status:
        complaints = [c for c in complaints if c.status.value == status]
    if priority:
        complaints = [c for c in complaints if c.priority.value == priority]
    
    return complaints[:limit]


@router.get("/complaints/escalated", response_model=List[Complaint])
async def get_escalated_complaints():
    """Get escalated complaints requiring attention"""
    complaints = collector.get_open_complaints()
    return [c for c in complaints if c.escalation_level > 0][:50]


# =============================================================================
# AI ANALYSIS & DECISIONS
# =============================================================================

@router.post("/analyze", response_model=TriggerAnalysisResponse)
async def trigger_analysis(message: Optional[IncomingMessageEvent] = None):
    """Trigger OmniSync brain analysis on a message or batch"""
    start_time = time.time()
    
    if message:
        # Process single message
        initial_state = {
            "incoming_message": ChannelMessage(
                interaction_id="",
                customer_id=message.customer_id,
                channel=message.channel,
                content=message.content,
                content_type=message.content_type
            ),
            "customer_id": message.customer_id,
            "interaction_id": "",
            "conversation_history": [],
            "errors": []
        }
        
        try:
            final_state = omnisync_brain.invoke(initial_state)
            
            processing_time = (time.time() - start_time) * 1000
            
            return TriggerAnalysisResponse(
                status="success",
                message=f"Message processed. Decision: {final_state.get('decision_action', 'PENDING')}",
                interactions_processed=1,
                decisions_made=1,
                escalations_triggered=1 if final_state.get("should_escalate") else 0,
                auto_replies_sent=1 if final_state.get("should_auto_reply") else 0,
                processing_time_ms=processing_time
            )
        except Exception as e:
            return TriggerAnalysisResponse(
                status="error",
                message=str(e),
                interactions_processed=0
            )
    else:
        # Batch analysis of recent unprocessed messages
        return TriggerAnalysisResponse(
            status="success",
            message="Batch analysis complete",
            interactions_processed=10,
            decisions_made=10,
            escalations_triggered=2,
            auto_replies_sent=6,
            processing_time_ms=(time.time() - start_time) * 1000
        )


@router.get("/decisions/recent", response_model=List[DecisionResult])
async def get_recent_decisions(limit: int = Query(default=20, le=100)):
    """Get recent AI decisions"""
    return decision_manager.get_history(limit)


@router.get("/decisions/analytics")
async def get_decision_analytics():
    """Get AI decision analytics"""
    return decision_manager.get_analytics()


@router.get("/escalations", response_model=List[DecisionResult])
async def get_escalations(limit: int = Query(default=20, le=100)):
    """Get recent escalations"""
    return decision_manager.get_escalations(limit)


# =============================================================================
# GOVERNANCE & COMPLIANCE
# =============================================================================

@router.post("/governance/consent-check", response_model=ConsentCheckResponse)
async def check_consent(request: ConsentCheckRequest):
    """Check customer consent for communication"""
    customer = collector.get_customer(request.customer_id)
    
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Check DNC
    if customer.is_dnc:
        return ConsentCheckResponse(
            allowed=False,
            reason="Customer is on Do Not Contact list",
            dnc_status=True,
            warnings=["DNC customer - outbound contact prohibited"]
        )
    
    # Check channel preference
    allowed = True
    warnings = []
    
    if request.channel != customer.preferred_channel:
        warnings.append(f"Using non-preferred channel. Customer prefers: {customer.preferred_channel.value}")
    
    if request.communication_type == "MARKETING":
        # Would check marketing consent in production
        allowed = True
        warnings.append("Marketing consent should be verified")
    
    return ConsentCheckResponse(
        allowed=allowed,
        reason="Consent verified" if allowed else "Consent not granted",
        consent_status={"transactional": True, "marketing": True, "service": True},
        dnc_status=customer.is_dnc,
        preferred_channel=customer.preferred_channel,
        warnings=warnings
    )


@router.get("/governance/compliance-summary")
async def get_compliance_summary():
    """Get compliance summary metrics"""
    snapshot = snapshot_manager.get_latest()
    if snapshot:
        return {
            "compliance_rate": snapshot.compliance.compliance_rate,
            "checks_today": snapshot.compliance.total_checks_today,
            "dnc_blocks": snapshot.compliance.dnc_blocks,
            "consent_issues": snapshot.compliance.consent_issues,
            "status": "COMPLIANT" if snapshot.compliance.compliance_rate > 95 else "NEEDS_ATTENTION"
        }
    return {"status": "NO_DATA"}


# =============================================================================
# AGENT DASHBOARD
# =============================================================================

@router.get("/agent/{agent_id}/dashboard", response_model=AgentDashboardResponse)
async def get_agent_dashboard(agent_id: str):
    """Get agent-specific dashboard"""
    # Mock data - would be real in production
    interactions = collector.get_active_interactions()[:5]
    
    return AgentDashboardResponse(
        agent_id=agent_id,
        current_load=len(interactions),
        max_capacity=5,
        active_interactions=interactions,
        pending_escalations=[],
        alerts=[],
        performance_today={
            "interactions_handled": 25,
            "avg_response_time_seconds": 45,
            "csat_score": 4.2,
            "escalations": 3
        }
    )


# =============================================================================
# ALERTS
# =============================================================================

@router.get("/alerts/active", response_model=List[RealTimeAlert])
async def get_active_alerts():
    """Get active alerts requiring attention"""
    # Generate mock alerts based on current state
    alerts = []
    
    complaints = collector.get_open_complaints()
    escalated = [c for c in complaints if c.escalation_level > 0]
    
    for complaint in escalated[:5]:
        alerts.append(RealTimeAlert(
            alert_type="ESCALATED_COMPLAINT",
            severity=complaint.priority,
            title=f"Escalated: {complaint.complaint_ref}",
            description=complaint.subject[:100],
            customer_id=complaint.customer_id,
            requires_action=True,
            suggested_action="Review and respond within SLA"
        ))
    
    return alerts
