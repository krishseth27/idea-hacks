"""
OmniSync - Unified Customer Communication Brain
Main FastAPI Application Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from config.settings import settings
from api.routes import router as omnisync_router
from api import chat_routes
from data_collection.poller import collector
from utils.logger import setup_logger

logger = setup_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle management"""
    # Startup
    logger.info("=" * 60)
    logger.info("Starting OmniSync - Unified Customer Communication Brain")
    logger.info(f"Version: {settings.APP_VERSION}")
    logger.info(f"Environment: {settings.ENVIRONMENT}")
    logger.info("=" * 60)
    
    # Start the event poller (generates mock events)
    collector.start()
    logger.info("Event poller started")
    
    yield
    
    # Shutdown
    logger.info("Shutting down OmniSync...")
    collector.stop()
    logger.info("OmniSync shutdown complete")


app = FastAPI(
    title="OmniSync - Unified Customer Communication Brain",
    description="""
    Gen-AI powered unified customer communication platform for Banking/Fintech.
    
    ## Features
    - Multi-channel communication (App Chat, WhatsApp, Email, Voice, SMS)
    - AI-powered intent detection and sentiment analysis
    - Multilingual support (English, Hindi, Bhojpuri, and more)
    - Intelligent decision engine (auto-reply, escalate, alert)
    - Customer 360° view with full conversation history
    - Governance and compliance layer
    
    ## Channels Supported
    - APP_CHAT, WHATSAPP, EMAIL, VOICE_CALL, SMS, AGENT_INPUT, IVR, BRANCH
    
    ## Languages Supported
    - English, Hindi, Bhojpuri, Tamil, Telugu, Marathi, Bengali, Gujarati
    """,
    version=settings.APP_VERSION,
    lifespan=lifespan
)

# CORS Configuration
origins = [origin.strip() for origin in settings.ALLOWED_CORS_ORIGINS.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Main OmniSync routes
app.include_router(omnisync_router, tags=["OmniSync"])

# Chat agent routes
app.include_router(chat_routes.router, prefix="/chat", tags=["Chat"])
