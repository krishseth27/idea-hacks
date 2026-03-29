"""
OmniSync - Unified Customer Communication Brain
Decision Manager

Stores and manages AI decision history for tracking and analytics.
"""

from collections import deque
from typing import List, Optional, Dict, Any
import threading
from datetime import datetime, timezone
from models.db_models import DecisionResult, DecisionAction, EscalationReason
from config.settings import settings


class DecisionManager:
    """
    Manages AI decision history and provides analytics.
    """
    
    def __init__(self, max_len: int = settings.RECOMMENDATION_HISTORY_LIMIT):
        self._decisions: deque[DecisionResult] = deque(maxlen=max_len)
        self._lock = threading.Lock()
        
        # Counters for analytics
        self._counters = {
            "total": 0,
            "auto_replies": 0,
            "escalations": 0,
            "alerts": 0,
            "queued": 0
        }

    def add_decision(self, decision: DecisionResult):
        """Add a new decision to history"""
        with self._lock:
            self._decisions.append(decision)
            self._counters["total"] += 1
            
            if decision.action == DecisionAction.AUTO_REPLY:
                self._counters["auto_replies"] += 1
            elif decision.action in [DecisionAction.ESCALATE_TO_AGENT, DecisionAction.HIGH_PRIORITY_ALERT]:
                self._counters["escalations"] += 1
            if decision.action == DecisionAction.HIGH_PRIORITY_ALERT:
                self._counters["alerts"] += 1
            if decision.action == DecisionAction.QUEUE_FOR_REVIEW:
                self._counters["queued"] += 1

    def get_latest(self) -> Optional[DecisionResult]:
        """Get most recent decision"""
        with self._lock:
            if not self._decisions:
                return None
            return self._decisions[-1]

    def get_history(self, limit: int = 10) -> List[DecisionResult]:
        """Get recent decision history (newest first)"""
        with self._lock:
            return list(self._decisions)[-limit:][::-1]
    
    def get_by_action(self, action: DecisionAction, limit: int = 20) -> List[DecisionResult]:
        """Get decisions by action type"""
        with self._lock:
            return [d for d in self._decisions if d.action == action][-limit:]
    
    def get_escalations(self, limit: int = 20) -> List[DecisionResult]:
        """Get recent escalations"""
        with self._lock:
            escalations = [
                d for d in self._decisions 
                if d.escalation_required
            ]
            return escalations[-limit:][::-1]
    
    def get_analytics(self) -> Dict[str, Any]:
        """Get decision analytics"""
        with self._lock:
            total = max(self._counters["total"], 1)
            
            # Calculate action distribution
            action_counts = {}
            for d in self._decisions:
                action = d.action.value
                action_counts[action] = action_counts.get(action, 0) + 1
            
            # Calculate escalation reasons
            escalation_reasons = {}
            for d in self._decisions:
                if d.escalation_reason:
                    reason = d.escalation_reason.value
                    escalation_reasons[reason] = escalation_reasons.get(reason, 0) + 1
            
            return {
                "total_decisions": self._counters["total"],
                "auto_reply_rate": self._counters["auto_replies"] / total * 100,
                "escalation_rate": self._counters["escalations"] / total * 100,
                "alert_rate": self._counters["alerts"] / total * 100,
                "action_distribution": action_counts,
                "escalation_reasons": escalation_reasons,
                "avg_confidence": sum(d.confidence for d in self._decisions) / max(len(self._decisions), 1)
            }

    def clear(self):
        """Clear all decisions"""
        with self._lock:
            self._decisions.clear()
            self._counters = {
                "total": 0,
                "auto_replies": 0,
                "escalations": 0,
                "alerts": 0,
                "queued": 0
            }


# Global instance
decision_manager = DecisionManager()

# Legacy alias for backward compatibility
recommendation_manager = decision_manager
