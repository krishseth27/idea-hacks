"""
OmniSync - Unified Customer Communication Brain
Chat Memory Manager

Manages conversation history and session context for chat interactions.
"""

from typing import Dict, List, Optional
from threading import Lock
from config.settings import settings
import time
from datetime import datetime, timezone


class ChatMemoryManager:
    """
    Manages conversation context for OmniSync Chat Agent.
    Stores multi-turn conversation history per session.
    """
    
    def __init__(self):
        self._memory_store: Dict[str, List[Dict[str, str]]] = {}
        self._session_metadata: Dict[str, Dict] = {}
        self._lock = Lock()
        
    def add_message(self, session_id: str, role: str, content: str):
        """Add a message to session history"""
        with self._lock:
            if session_id not in self._memory_store:
                self._memory_store[session_id] = []
                self._session_metadata[session_id] = {
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "last_activity": datetime.now(timezone.utc).isoformat(),
                    "message_count": 0
                }
                
            self._memory_store[session_id].append({
                "role": role,
                "content": content,
                "timestamp": time.time()
            })
            
            # Update metadata
            self._session_metadata[session_id]["last_activity"] = datetime.now(timezone.utc).isoformat()
            self._session_metadata[session_id]["message_count"] += 1
            
            # Slide window to prevent context explosion
            if len(self._memory_store[session_id]) > settings.CHAT_MEMORY_WINDOW:
                self._memory_store[session_id] = self._memory_store[session_id][-settings.CHAT_MEMORY_WINDOW:]

    def get_history(self, session_id: str) -> List[Dict[str, str]]:
        """Get conversation history for a session"""
        with self._lock:
            return self._memory_store.get(session_id, [])
    
    def get_recent_history(self, session_id: str, limit: int = 5) -> List[Dict[str, str]]:
        """Get last N messages from session"""
        with self._lock:
            history = self._memory_store.get(session_id, [])
            return history[-limit:]
            
    def clear_session(self, session_id: str):
        """Clear a specific session"""
        with self._lock:
            if session_id in self._memory_store:
                del self._memory_store[session_id]
            if session_id in self._session_metadata:
                del self._session_metadata[session_id]
    
    def list_sessions(self) -> List[Dict]:
        """List all active sessions with metadata"""
        with self._lock:
            sessions = []
            for session_id, metadata in self._session_metadata.items():
                sessions.append({
                    "session_id": session_id,
                    **metadata
                })
            return sessions
    
    def get_session_summary(self, session_id: str) -> Optional[Dict]:
        """Get summary of a session"""
        with self._lock:
            if session_id not in self._memory_store:
                return None
            
            history = self._memory_store[session_id]
            user_messages = [m for m in history if m.get("role") == "user"]
            
            return {
                "session_id": session_id,
                "total_messages": len(history),
                "user_messages": len(user_messages),
                "first_message": user_messages[0]["content"][:100] if user_messages else None,
                "last_message": user_messages[-1]["content"][:100] if user_messages else None,
                **self._session_metadata.get(session_id, {})
            }
    
    def cleanup_old_sessions(self, max_age_hours: int = 24):
        """Clean up sessions older than specified hours"""
        with self._lock:
            current_time = time.time()
            max_age_seconds = max_age_hours * 3600
            
            sessions_to_remove = []
            for session_id, history in self._memory_store.items():
                if history:
                    last_timestamp = history[-1].get("timestamp", 0)
                    if current_time - last_timestamp > max_age_seconds:
                        sessions_to_remove.append(session_id)
            
            for session_id in sessions_to_remove:
                del self._memory_store[session_id]
                if session_id in self._session_metadata:
                    del self._session_metadata[session_id]
            
            return len(sessions_to_remove)


# Global instance
chat_memory = ChatMemoryManager()
