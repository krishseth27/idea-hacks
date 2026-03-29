"""
OmniSync - Unified Customer Communication Brain
Conversation Memory Layer

Stores and retrieves customer conversation history, context, and profiles.
In production, this would connect to PostgreSQL + Qdrant vector DB.
For demo, uses in-memory storage.
"""

from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Any
import threading
from models.db_models import Customer, ChannelMessage, Complaint


class ConversationMemory:
    """
    Memory layer for OmniSync - stores customer contexts and conversation history.
    """
    
    def __init__(self):
        self._lock = threading.Lock()
        
        # In-memory storage (would be PostgreSQL/Qdrant in production)
        self._customers: Dict[str, Customer] = {}
        self._conversations: Dict[str, List[ChannelMessage]] = {}  # customer_id -> messages
        self._complaints: Dict[str, List[Dict]] = {}  # customer_id -> complaints
        self._alert_cooldowns: Dict[str, datetime] = {}
        
        self.cooldown_minutes = 15
    
    # =========================================================================
    # CUSTOMER CONTEXT
    # =========================================================================
    
    def store_customer(self, customer: Customer):
        """Store or update customer profile"""
        with self._lock:
            self._customers[customer.customer_id] = customer
    
    def get_customer(self, customer_id: str) -> Optional[Customer]:
        """Get customer profile"""
        with self._lock:
            return self._customers.get(customer_id)
    
    def get_customer_context(self, customer_id: str) -> Optional[Dict[str, Any]]:
        """Get full customer context including history summary"""
        with self._lock:
            customer = self._customers.get(customer_id)
            if not customer:
                return None
            
            conversations = self._conversations.get(customer_id, [])
            complaints = self._complaints.get(customer_id, [])
            
            # Calculate relationship health
            recent_sentiments = [
                m.sentiment_score for m in conversations[-10:]
                if hasattr(m, 'sentiment_score')
            ]
            avg_sentiment = sum(recent_sentiments) / max(len(recent_sentiments), 1)
            
            if avg_sentiment >= 0.3:
                health = "EXCELLENT"
            elif avg_sentiment >= 0:
                health = "GOOD"
            elif avg_sentiment >= -0.3:
                health = "AT_RISK"
            else:
                health = "CRITICAL"
            
            return {
                "customer": customer,
                "total_interactions": len(conversations),
                "active_complaints": len([c for c in complaints if c.get("status") != "RESOLVED"]),
                "avg_sentiment": avg_sentiment,
                "relationship_health": health,
                "last_contact": conversations[-1].timestamp if conversations else None
            }
    
    # =========================================================================
    # CONVERSATION HISTORY
    # =========================================================================
    
    def add_message(self, message: ChannelMessage):
        """Add a message to conversation history"""
        with self._lock:
            if message.customer_id not in self._conversations:
                self._conversations[message.customer_id] = []
            self._conversations[message.customer_id].append(message)
            
            # Trim to last 500 messages per customer
            if len(self._conversations[message.customer_id]) > 500:
                self._conversations[message.customer_id] = self._conversations[message.customer_id][-500:]
    
    def get_conversation_history(self, customer_id: str, limit: int = 20) -> List[ChannelMessage]:
        """Get recent conversation history for a customer"""
        with self._lock:
            messages = self._conversations.get(customer_id, [])
            return messages[-limit:]
    
    # =========================================================================
    # COMPLAINT TRACKING
    # =========================================================================
    
    def add_complaint(self, customer_id: str, complaint: Dict):
        """Add a complaint record"""
        with self._lock:
            if customer_id not in self._complaints:
                self._complaints[customer_id] = []
            self._complaints[customer_id].append(complaint)
    
    def get_recent_complaints(self, customer_id: str, hours: int = 24) -> List[Dict]:
        """Get complaints from last N hours for a customer"""
        with self._lock:
            complaints = self._complaints.get(customer_id, [])
            cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
            
            recent = []
            for c in complaints:
                created = c.get("created_at")
                if created and created > cutoff:
                    recent.append(c)
            return recent
    
    # =========================================================================
    # ALERT COOLDOWN (prevents spam)
    # =========================================================================
    
    def should_alert(self, resource_key: str) -> bool:
        """Check if we should send an alert (respects cooldown)"""
        with self._lock:
            now = datetime.utcnow()
            if resource_key in self._alert_cooldowns:
                last_alert = self._alert_cooldowns[resource_key]
                if now - last_alert < timedelta(minutes=self.cooldown_minutes):
                    return False
            
            self._alert_cooldowns[resource_key] = now
            return True
    
    # =========================================================================
    # UTILITIES
    # =========================================================================
    
    def clear(self):
        """Clear all memory"""
        with self._lock:
            self._customers.clear()
            self._conversations.clear()
            self._complaints.clear()
            self._alert_cooldowns.clear()
    
    def get_stats(self) -> Dict[str, int]:
        """Get memory statistics"""
        with self._lock:
            return {
                "customers_stored": len(self._customers),
                "conversations_stored": sum(len(v) for v in self._conversations.values()),
                "complaints_stored": sum(len(v) for v in self._complaints.values())
            }


# Global instance
conversation_memory = ConversationMemory()

# Legacy alias for backward compatibility
anomaly_memory = conversation_memory
