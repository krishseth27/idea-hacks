"""
OmniSync - Unified Customer Communication Brain
Snapshot Manager for Real-time Metrics Storage
"""

from collections import deque
from typing import List, Optional, Any
from models.metrics import OmniSyncDashboardSnapshot
from config.settings import settings
import threading


class SnapshotManager:
    """
    Thread-safe manager for storing and retrieving OmniSync metrics snapshots.
    Maintains a rolling window of historical snapshots for trend analysis.
    """
    
    def __init__(self, max_len: int = 100):
        self._snapshots: deque[OmniSyncDashboardSnapshot] = deque(maxlen=max_len)
        self._lock = threading.Lock()

    def add_snapshot(self, snapshot: OmniSyncDashboardSnapshot):
        """Add a new snapshot to the history"""
        with self._lock:
            self._snapshots.append(snapshot)

    def get_latest(self) -> Optional[OmniSyncDashboardSnapshot]:
        """Get the most recent snapshot"""
        with self._lock:
            if not self._snapshots:
                return None
            return self._snapshots[-1]

    def get_history(self, count: int = 10) -> List[OmniSyncDashboardSnapshot]:
        """Get the last N snapshots"""
        with self._lock:
            return list(self._snapshots)[-count:]
    
    def get_sentiment_trend(self, count: int = 24) -> List[dict]:
        """Get sentiment trend over last N snapshots"""
        with self._lock:
            snapshots = list(self._snapshots)[-count:]
            return [
                {
                    "timestamp": s.timestamp.isoformat(),
                    "avg_score": s.sentiment.current.avg_sentiment_score,
                    "negative_count": s.sentiment.current.negative_count + s.sentiment.current.very_negative_count,
                    "positive_count": s.sentiment.current.positive_count + s.sentiment.current.very_positive_count,
                    "angry_customers": s.angry_customers_active
                }
                for s in snapshots
            ]
    
    def get_volume_trend(self, count: int = 24) -> List[dict]:
        """Get volume trend over last N snapshots"""
        with self._lock:
            snapshots = list(self._snapshots)[-count:]
            return [
                {
                    "timestamp": s.timestamp.isoformat(),
                    "messages": s.volume.total_messages_last_hour,
                    "complaints": s.complaints.current.new_today,
                    "escalations": s.escalations.total_escalations_today
                }
                for s in snapshots
            ]
    
    def clear(self):
        """Clear all snapshots"""
        with self._lock:
            self._snapshots.clear()


# Global instance
snapshot_manager = SnapshotManager()
