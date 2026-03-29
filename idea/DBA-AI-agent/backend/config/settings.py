"""
OmniSync - Unified Customer Communication Brain
Configuration Settings
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ==========================================================================
    # OMNISYNC CORE
    # ==========================================================================
    APP_NAME: str = "OmniSync"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"  # development, staging, production
    
    # ==========================================================================
    # DATABASE (PostgreSQL for production, mock for development)
    # ==========================================================================
    DATABASE_URL: str = "postgresql://omnisync:omnisync@localhost:5432/omnisync"
    USE_MOCK_DATA: bool = True  # Use mock data generators instead of real DB
    
    # ==========================================================================
    # VECTOR DATABASE (Qdrant for semantic search)
    # ==========================================================================
    QDRANT_HOST: str = "localhost"
    QDRANT_PORT: int = 6333
    QDRANT_COLLECTION: str = "omnisync_conversations"
    USE_MOCK_VECTOR_DB: bool = True
    
    # ==========================================================================
    # REAL-TIME EVENT PROCESSING
    # ==========================================================================
    # Polling intervals for mock data generation
    FAST_POLL_SECONDS: int = 5      # New messages, sentiment updates
    MEDIUM_POLL_SECONDS: int = 30   # Complaint status, agent metrics
    SLOW_POLL_SECONDS: int = 300    # Analytics, trends, compliance
    
    # Event processing
    MAX_BATCH_SIZE: int = 100
    MESSAGE_QUEUE_SIZE: int = 1000
    
    # ==========================================================================
    # OMNISYNC BRAIN (LangGraph Agent)
    # ==========================================================================
    # Sentiment thresholds
    SENTIMENT_VERY_NEGATIVE_THRESHOLD: float = -0.6
    SENTIMENT_NEGATIVE_THRESHOLD: float = -0.2
    SENTIMENT_POSITIVE_THRESHOLD: float = 0.2
    SENTIMENT_VERY_POSITIVE_THRESHOLD: float = 0.6
    
    # Escalation thresholds
    ANGRY_CUSTOMER_SENTIMENT_THRESHOLD: float = -0.5
    ESCALATION_FRUSTRATION_SCORE: float = 0.7
    AUTO_ESCALATE_AFTER_MESSAGES: int = 5  # Auto-escalate if no resolution after N messages
    
    # Duplicate detection
    DUPLICATE_SIMILARITY_THRESHOLD: float = 0.85
    DUPLICATE_TIME_WINDOW_HOURS: int = 24
    
    # Decision engine
    AUTO_REPLY_CONFIDENCE_THRESHOLD: float = 0.8
    ESCALATION_CONFIDENCE_THRESHOLD: float = 0.6
    
    # ==========================================================================
    # CHAT AGENT
    # ==========================================================================
    CHAT_MAX_CONTEXT_LENGTH: int = 16000
    CHAT_MEMORY_WINDOW: int = 20  # Last N messages to include
    CHAT_MAX_SUGGESTED_REPLIES: int = 3
    
    # ==========================================================================
    # MULTILINGUAL SUPPORT
    # ==========================================================================
    SUPPORTED_LANGUAGES: str = "en,hi,bho,ta,te,mr,bn,gu"  # Comma-separated
    DEFAULT_LANGUAGE: str = "en"
    TRANSLATION_ENABLED: bool = True
    
    # ==========================================================================
    # GOVERNANCE & COMPLIANCE
    # ==========================================================================
    ENABLE_CONSENT_CHECK: bool = True
    ENABLE_DNC_CHECK: bool = True
    ENABLE_REGULATORY_CHECK: bool = True
    SLA_COMPLAINT_HOURS: int = 48  # Default SLA for complaint resolution
    SLA_CRITICAL_HOURS: int = 4   # SLA for critical escalations
    
    # ==========================================================================
    # LLM (Groq)
    # ==========================================================================
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"  # Good for multilingual
    LLM_TEMPERATURE: float = 0.1
    LLM_MAX_TOKENS: int = 2048
    
    # ==========================================================================
    # API SETTINGS
    # ==========================================================================
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    ALLOWED_CORS_ORIGINS: str = "http://localhost:3000"
    
    # ==========================================================================
    # AGENT SETTINGS
    # ==========================================================================
    DEFAULT_AGENT_CAPACITY: int = 5
    MAX_QUEUE_WAIT_SECONDS: int = 120
    
    # ==========================================================================
    # MEMORY & HISTORY
    # ==========================================================================
    MAX_CONVERSATION_HISTORY: int = 100
    MAX_CUSTOMER_INTERACTIONS_STORED: int = 500
    RECOMMENDATION_HISTORY_LIMIT: int = 50
    
    # ==========================================================================
    # LOGGING
    # ==========================================================================
    LOG_LEVEL: str = "INFO"
    
    # ==========================================================================
    # MOCK DATA SETTINGS (for demo/development)
    # ==========================================================================
    MOCK_CUSTOMER_COUNT: int = 100
    MOCK_MESSAGE_RATE_PER_MINUTE: int = 10
    MOCK_ANGRY_CUSTOMER_PERCENT: float = 15.0
    MOCK_ESCALATION_PERCENT: float = 10.0

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
