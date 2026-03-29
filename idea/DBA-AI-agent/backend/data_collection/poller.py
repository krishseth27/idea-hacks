"""
OmniSync - Unified Customer Communication Brain
Mock Data Generator & Event Poller

Replaces SQL Server DMV collectors with realistic banking customer
interaction data generation for demo/development purposes.
"""

import time
import random
import threading
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from utils.logger import setup_logger
from config.settings import settings
from models.db_models import (
    Customer, ChannelMessage, Interaction, Complaint, SentimentAnalysis,
    Channel, SentimentLevel, PriorityLevel, IntentCategory, Language,
    ComplaintStatus, EscalationReason, ConsentRecord, ConsentType, Alert
)
from models.metrics import OmniSyncDashboardSnapshot
from data_collection.snapshot import snapshot_manager

logger = setup_logger(__name__)


# =============================================================================
# SAMPLE DATA BANKS
# =============================================================================

CUSTOMER_NAMES = [
    "Rajesh Kumar", "Priya Sharma", "Amit Patel", "Sunita Devi", "Vikram Singh",
    "Ananya Gupta", "Rahul Verma", "Deepika Reddy", "Suresh Yadav", "Kavita Joshi",
    "Manoj Tiwari", "Pooja Mishra", "Arun Nair", "Meera Iyer", "Sanjay Kapoor",
    "Neha Agarwal", "Rakesh Malhotra", "Anjali Desai", "Vivek Chauhan", "Ritu Saxena",
    "Ashok Pandey", "Geeta Rani", "Sunil Mehta", "Lakshmi Narayanan", "Harish Chandra"
]

CUSTOMER_SEGMENTS = ["RETAIL", "PREMIUM", "HNI", "CORPORATE"]

# Banking complaint messages (English)
COMPLAINT_MESSAGES_EN = [
    "My transaction of ₹{amount} failed but money was deducted from my account!",
    "I have been waiting for my credit card for 3 weeks now. This is unacceptable!",
    "Your app is not working. I cannot check my balance.",
    "Why was I charged ₹{amount} as hidden fees? This is fraud!",
    "My ATM card got blocked without any reason. I need urgent help.",
    "The loan EMI date is wrong. I want it changed to 5th of every month.",
    "I did not receive the cashback that was promised. Very disappointed.",
    "Someone made unauthorized transaction from my account. PLEASE HELP!",
    "Your customer service is pathetic. I have called 5 times already!",
    "The interest rate you promised was 8.5% but you are charging 9.5%!",
    "I want to close my account immediately. Your service is terrible.",
    "My KYC documents were submitted 2 weeks ago but still not updated.",
    "The cheque I deposited has not been credited yet. It's been 5 days!",
    "I am not able to transfer money to my family. Getting error every time.",
    "Your branch staff was very rude to me. I want to file a complaint.",
]

# Hindi complaint messages
COMPLAINT_MESSAGES_HI = [
    "मेरा ₹{amount} का ट्रांजैक्शन फेल हो गया लेकिन पैसे कट गए!",
    "मैं 3 हफ्ते से अपने क्रेडिट कार्ड का इंतज़ार कर रहा हूं। यह सही नहीं है!",
    "आपका ऐप काम नहीं कर रहा। मैं बैलेंस नहीं देख पा रहा।",
    "मुझसे ₹{amount} छुपे हुए चार्ज क्यों लिए गए? यह धोखाधड़ी है!",
    "मेरा ATM कार्ड बिना कारण ब्लॉक हो गया। मुझे तुरंत मदद चाहिए।",
    "मेरी EMI की तारीख गलत है। मुझे हर महीने की 5 तारीख चाहिए।",
    "जो कैशबैक वादा किया था वो नहीं मिला। बहुत निराश हूं।",
    "मेरे खाते से किसी ने अनधिकृत ट्रांजैक्शन किया। कृपया मदद करें!",
    "आपकी कस्टमर सर्विस बहुत खराब है। मैंने 5 बार फोन किया!",
]

# Bhojpuri messages
COMPLAINT_MESSAGES_BHO = [
    "हमार ₹{amount} के ट्रांजैक्शन फेल हो गइल बाकि पइसा कट गइल!",
    "हम 3 हफ्ता से क्रेडिट कार्ड के इंतज़ार करत बानी। ई ठीक नइखे!",
    "रउआ के ऐप काम ना करत बा। बैलेंस देखाता नइखे।",
    "हमरा से ₹{amount} छुपा के काहे लिहल गइल? ई गलत बा!",
]

# General inquiry messages
INQUIRY_MESSAGES_EN = [
    "What is my current account balance?",
    "How can I apply for a personal loan?",
    "What are the interest rates for fixed deposits?",
    "I need to update my mobile number in my account.",
    "Can you tell me the nearest branch location?",
    "What documents are needed for KYC update?",
    "How do I activate my debit card for international transactions?",
    "What is the process to get a new cheque book?",
    "I want to know the status of my loan application.",
    "Can I increase my credit card limit?",
]

# Positive feedback messages
POSITIVE_MESSAGES = [
    "Thank you for quick resolution of my issue!",
    "Your mobile app is really convenient. Love it!",
    "The branch staff was very helpful today.",
    "Got my loan approved in just 2 days. Excellent service!",
    "Very happy with the new features in internet banking.",
]


# =============================================================================
# MOCK DATA GENERATORS
# =============================================================================

class MockCustomerGenerator:
    """Generates mock customer profiles"""
    
    def __init__(self):
        self._customers: Dict[str, Customer] = {}
        self._generate_initial_customers()
    
    def _generate_initial_customers(self):
        """Generate initial pool of customers"""
        for i in range(settings.MOCK_CUSTOMER_COUNT):
            customer = self._create_customer()
            self._customers[customer.customer_id] = customer
    
    def _create_customer(self) -> Customer:
        name = random.choice(CUSTOMER_NAMES)
        segment = random.choice(CUSTOMER_SEGMENTS)
        
        # VIP customers are 5% of HNI and CORPORATE
        is_vip = segment in ["HNI", "CORPORATE"] and random.random() < 0.3
        
        # Risk score based on segment
        risk_score = random.uniform(0, 30) if segment == "RETAIL" else random.uniform(0, 20)
        
        # NPS score distribution
        nps = random.randint(-20, 100) if random.random() > 0.3 else None
        
        return Customer(
            customer_id=f"CUST{random.randint(100000, 999999)}",
            name=name,
            email=f"{name.lower().replace(' ', '.')}@email.com",
            phone=f"+91{random.randint(7000000000, 9999999999)}",
            preferred_language=random.choice([Language.ENGLISH, Language.HINDI, Language.ENGLISH]),
            preferred_channel=random.choice([Channel.APP_CHAT, Channel.WHATSAPP, Channel.APP_CHAT]),
            segment=segment,
            relationship_since=datetime.now(timezone.utc) - timedelta(days=random.randint(30, 3650)),
            total_relationship_value=random.uniform(10000, 10000000) if segment != "RETAIL" else random.uniform(1000, 500000),
            risk_score=risk_score,
            nps_score=nps,
            is_vip=is_vip,
            is_dnc=random.random() < 0.02,  # 2% are DNC
            tags=random.sample(["savings_account", "credit_card", "loan", "fd", "mutual_fund"], k=random.randint(1, 3))
        )
    
    def get_random_customer(self) -> Customer:
        return random.choice(list(self._customers.values()))
    
    def get_customer(self, customer_id: str) -> Optional[Customer]:
        return self._customers.get(customer_id)
    
    def get_all_customers(self) -> List[Customer]:
        return list(self._customers.values())


class MockMessageGenerator:
    """Generates mock customer messages and interactions"""
    
    def __init__(self, customer_generator: MockCustomerGenerator):
        self.customer_gen = customer_generator
        self._interactions: Dict[str, Interaction] = {}
        self._messages: List[ChannelMessage] = []
        self._complaints: Dict[str, Complaint] = {}
        self._complaint_counter = 1000
    
    def generate_message(self) -> ChannelMessage:
        """Generate a single mock message"""
        customer = self.customer_gen.get_random_customer()
        channel = random.choice([Channel.APP_CHAT, Channel.WHATSAPP, Channel.EMAIL, Channel.VOICE_CALL])
        
        # Determine message type and sentiment
        is_angry = random.random() < (settings.MOCK_ANGRY_CUSTOMER_PERCENT / 100)
        is_complaint = is_angry or random.random() < 0.4
        is_positive = not is_complaint and random.random() < 0.2
        
        # Select language
        if customer.preferred_language == Language.HINDI:
            lang = Language.HINDI
            messages = COMPLAINT_MESSAGES_HI if is_complaint else INQUIRY_MESSAGES_EN
        elif customer.preferred_language == Language.BHOJPURI:
            lang = Language.BHOJPURI
            messages = COMPLAINT_MESSAGES_BHO if is_complaint else INQUIRY_MESSAGES_EN
        else:
            lang = Language.ENGLISH
            if is_positive:
                messages = POSITIVE_MESSAGES
            elif is_complaint:
                messages = COMPLAINT_MESSAGES_EN
            else:
                messages = INQUIRY_MESSAGES_EN
        
        content = random.choice(messages)
        if "{amount}" in content:
            content = content.format(amount=random.randint(100, 50000))
        
        # Determine sentiment
        if is_positive:
            sentiment = SentimentLevel.POSITIVE if random.random() > 0.3 else SentimentLevel.VERY_POSITIVE
            sentiment_score = random.uniform(0.3, 1.0)
        elif is_angry:
            sentiment = SentimentLevel.VERY_NEGATIVE
            sentiment_score = random.uniform(-1.0, -0.6)
        elif is_complaint:
            sentiment = SentimentLevel.NEGATIVE
            sentiment_score = random.uniform(-0.6, -0.1)
        else:
            sentiment = SentimentLevel.NEUTRAL
            sentiment_score = random.uniform(-0.2, 0.3)
        
        # Detect intent
        if "transaction" in content.lower() or "पैसे" in content or "ट्रांजैक्शन" in content:
            intent = IntentCategory.TRANSACTION_DISPUTE
        elif "card" in content.lower() or "कार्ड" in content:
            intent = IntentCategory.CARD_SERVICES
        elif "loan" in content.lower() or "emi" in content.lower():
            intent = IntentCategory.LOAN_INQUIRY
        elif "balance" in content.lower() or "बैलेंस" in content:
            intent = IntentCategory.ACCOUNT_INQUIRY
        elif "fraud" in content.lower() or "unauthorized" in content.lower():
            intent = IntentCategory.FRAUD_REPORT
        elif "close" in content.lower() or "terrible" in content.lower():
            intent = IntentCategory.CLOSURE_REQUEST
        elif is_complaint:
            intent = IntentCategory.COMPLAINT
        else:
            intent = IntentCategory.GENERAL_SUPPORT
        
        # Get or create interaction
        interaction_id = self._get_or_create_interaction(customer.customer_id, channel, intent, sentiment)
        
        message = ChannelMessage(
            interaction_id=interaction_id,
            customer_id=customer.customer_id,
            channel=channel,
            direction="INBOUND",
            content=content,
            language_detected=lang,
            language_confidence=random.uniform(0.85, 0.99),
            sentiment=sentiment,
            sentiment_score=sentiment_score,
            intent=intent,
            intent_confidence=random.uniform(0.75, 0.95),
            is_duplicate=random.random() < 0.05,  # 5% duplicates
        )
        
        self._messages.append(message)
        
        # Maybe create a complaint
        if is_complaint and intent in [IntentCategory.COMPLAINT, IntentCategory.TRANSACTION_DISPUTE, IntentCategory.FRAUD_REPORT]:
            self._maybe_create_complaint(customer, message, intent, sentiment)
        
        return message
    
    def _get_or_create_interaction(self, customer_id: str, channel: Channel, 
                                    intent: IntentCategory, sentiment: SentimentLevel) -> str:
        """Get existing or create new interaction"""
        # Simple: create new interaction for each message (can be enhanced to reuse)
        interaction = Interaction(
            customer_id=customer_id,
            channel=channel,
            status="ACTIVE",
            priority=PriorityLevel.HIGH if sentiment == SentimentLevel.VERY_NEGATIVE else PriorityLevel.MEDIUM,
            intent=intent,
            sentiment_trend=sentiment,
            message_count=1
        )
        self._interactions[interaction.id] = interaction
        return interaction.id
    
    def _maybe_create_complaint(self, customer: Customer, message: ChannelMessage,
                                intent: IntentCategory, sentiment: SentimentLevel):
        """Maybe create a formal complaint"""
        if random.random() > 0.3:  # 30% of complaints become formal
            return
        
        self._complaint_counter += 1
        complaint_ref = f"CMP{datetime.now().strftime('%Y%m')}{self._complaint_counter}"
        
        priority = PriorityLevel.CRITICAL if intent == IntentCategory.FRAUD_REPORT else (
            PriorityLevel.HIGH if sentiment == SentimentLevel.VERY_NEGATIVE else PriorityLevel.MEDIUM
        )
        
        complaint = Complaint(
            complaint_ref=complaint_ref,
            customer_id=customer.customer_id,
            interaction_id=message.interaction_id,
            channel_originated=message.channel,
            category=intent,
            subject=f"Customer complaint via {message.channel.value}",
            description=message.content[:500],
            status=ComplaintStatus.OPEN,
            priority=priority,
            sentiment_at_creation=sentiment,
            sla_deadline=datetime.now(timezone.utc) + timedelta(hours=settings.SLA_COMPLAINT_HOURS)
        )
        
        # Maybe escalate immediately
        if sentiment == SentimentLevel.VERY_NEGATIVE or intent == IntentCategory.FRAUD_REPORT:
            complaint.escalation_level = 1
            complaint.escalation_reasons = [EscalationReason.ANGRY_CUSTOMER if sentiment == SentimentLevel.VERY_NEGATIVE 
                                            else EscalationReason.FRAUD_SUSPECTED]
            complaint.status = ComplaintStatus.ESCALATED
        
        self._complaints[complaint.complaint_ref] = complaint
    
    def get_recent_messages(self, count: int = 100) -> List[ChannelMessage]:
        return self._messages[-count:]
    
    def get_active_interactions(self) -> List[Interaction]:
        return [i for i in self._interactions.values() if i.status == "ACTIVE"]
    
    def get_open_complaints(self) -> List[Complaint]:
        return [c for c in self._complaints.values() if c.status not in [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED]]


class MockMetricsGenerator:
    """Generates mock platform metrics"""
    
    def __init__(self, message_gen: MockMessageGenerator, customer_gen: MockCustomerGenerator):
        self.message_gen = message_gen
        self.customer_gen = customer_gen
    
    def generate_snapshot(self) -> OmniSyncDashboardSnapshot:
        """Generate current metrics snapshot"""
        from models.metrics import (
            VolumeMetrics, ChannelVolumeMetrics, ChannelDistribution,
            SentimentSnapshot, SentimentAnalyticsSnapshot,
            ComplaintSnapshot, ComplaintAnalyticsSnapshot,
            AgentTeamSnapshot, AIPerformanceSnapshot,
            EscalationMetrics, LanguageMetrics, ComplianceSnapshot, IntentMetrics
        )
        
        messages = self.message_gen.get_recent_messages(1000)
        interactions = self.message_gen.get_active_interactions()
        complaints = self.message_gen.get_open_complaints()
        
        # Volume metrics
        volume = VolumeMetrics(
            total_messages_last_minute=random.randint(5, 20),
            total_messages_last_hour=random.randint(200, 500),
            total_messages_today=len(messages),
            inbound_count=len([m for m in messages if m.direction == "INBOUND"]),
            outbound_count=len([m for m in messages if m.direction == "OUTBOUND"]),
        )
        
        # Channel distribution
        channel_metrics = []
        for ch in [Channel.APP_CHAT, Channel.WHATSAPP, Channel.EMAIL, Channel.VOICE_CALL]:
            ch_messages = [m for m in messages if m.channel == ch]
            channel_metrics.append(ChannelVolumeMetrics(
                channel=ch,
                active_interactions=len([i for i in interactions if i.channel == ch]),
                volume_last_hour=random.randint(30, 150),
                volume_today=len(ch_messages),
                avg_response_time_seconds=random.uniform(15, 120)
            ))
        
        channel_dist = ChannelDistribution(
            channels=channel_metrics,
            dominant_channel=Channel.APP_CHAT,
            channel_percentages={
                "APP_CHAT": 45.0,
                "WHATSAPP": 30.0,
                "EMAIL": 15.0,
                "VOICE_CALL": 10.0
            }
        )
        
        # Sentiment
        sentiment_counts = {s: 0 for s in SentimentLevel}
        for m in messages:
            sentiment_counts[m.sentiment] += 1
        
        sentiment = SentimentAnalyticsSnapshot(
            current=SentimentSnapshot(
                very_negative_count=sentiment_counts.get(SentimentLevel.VERY_NEGATIVE, 0),
                negative_count=sentiment_counts.get(SentimentLevel.NEGATIVE, 0),
                neutral_count=sentiment_counts.get(SentimentLevel.NEUTRAL, 0),
                positive_count=sentiment_counts.get(SentimentLevel.POSITIVE, 0),
                very_positive_count=sentiment_counts.get(SentimentLevel.VERY_POSITIVE, 0),
                avg_sentiment_score=sum(m.sentiment_score for m in messages) / max(len(messages), 1)
            ),
            angry_customers_now=sentiment_counts.get(SentimentLevel.VERY_NEGATIVE, 0)
        )
        
        # Complaints
        open_complaints = [c for c in complaints if c.status == ComplaintStatus.OPEN]
        escalated = [c for c in complaints if c.status == ComplaintStatus.ESCALATED]
        
        complaint_snapshot = ComplaintAnalyticsSnapshot(
            current=ComplaintSnapshot(
                open_count=len(open_complaints),
                in_progress_count=len([c for c in complaints if c.status == ComplaintStatus.IN_PROGRESS]),
                escalated_count=len(escalated),
                sla_breached_count=len([c for c in complaints if c.sla_breached]),
                new_today=random.randint(5, 30)
            ),
            avg_resolution_time_hours=random.uniform(4, 24),
            sla_compliance_rate=random.uniform(85, 98),
            escalation_rate=random.uniform(5, 15)
        )
        
        # Agents
        agents = AgentTeamSnapshot(
            agents_online=random.randint(8, 15),
            agents_busy=random.randint(5, 12),
            agents_available=random.randint(2, 5),
            total_capacity=75,
            current_utilization_pct=random.uniform(60, 90),
            queue_depth=random.randint(0, 20),
            avg_wait_time_seconds=random.uniform(30, 180)
        )
        
        # AI Performance
        ai_perf = AIPerformanceSnapshot(
            messages_processed_today=len(messages),
            auto_replies_sent=int(len(messages) * 0.4),
            auto_resolution_rate=random.uniform(35, 55),
            avg_processing_time_ms=random.uniform(150, 400),
            intent_detection_accuracy=random.uniform(88, 95),
            sentiment_detection_accuracy=random.uniform(85, 92),
            duplicate_detection_count=random.randint(10, 50)
        )
        
        # Escalations
        escalations = EscalationMetrics(
            total_escalations_today=len(escalated),
            pending_escalations=len([e for e in escalated if not e.resolved_at]),
            by_reason={
                "ANGRY_CUSTOMER": random.randint(5, 15),
                "FRAUD_SUSPECTED": random.randint(1, 5),
                "REPEATED_CONTACT": random.randint(2, 8)
            }
        )
        
        # Languages
        lang_dist = {}
        for m in messages:
            lang = m.language_detected.value
            lang_dist[lang] = lang_dist.get(lang, 0) + 1
        
        languages = LanguageMetrics(
            language_distribution=lang_dist,
            translation_requests_today=random.randint(50, 200),
            non_english_percentage=random.uniform(20, 40)
        )
        
        # Compliance
        compliance = ComplianceSnapshot(
            total_checks_today=len(messages),
            passed_checks=int(len(messages) * 0.98),
            failed_checks=int(len(messages) * 0.02),
            dnc_blocks=random.randint(0, 5),
            compliance_rate=random.uniform(96, 99.5)
        )
        
        # Intents
        intent_dist = {}
        for m in messages:
            if m.intent:
                intent_dist[m.intent.value] = intent_dist.get(m.intent.value, 0) + 1
        
        intents = IntentMetrics(
            intent_distribution=intent_dist,
            avg_intent_confidence=random.uniform(0.82, 0.92)
        )
        
        return OmniSyncDashboardSnapshot(
            volume=volume,
            channel_distribution=channel_dist,
            sentiment=sentiment,
            complaints=complaint_snapshot,
            agents=agents,
            ai_performance=ai_perf,
            escalations=escalations,
            languages=languages,
            compliance=compliance,
            intents=intents,
            critical_alerts=random.randint(0, 3),
            high_priority_items=len([c for c in complaints if c.priority in [PriorityLevel.HIGH, PriorityLevel.CRITICAL]]),
            angry_customers_active=sentiment_counts.get(SentimentLevel.VERY_NEGATIVE, 0)
        )


# =============================================================================
# MAIN POLLER (replaces DataCollector)
# =============================================================================

class OmniSyncEventPoller:
    """
    Real-time event poller for OmniSync.
    Generates mock banking events and metrics at configured intervals.
    """
    
    def __init__(self):
        self.is_running = False
        self._thread = None
        self.customer_gen = MockCustomerGenerator()
        self.message_gen = MockMessageGenerator(self.customer_gen)
        self.metrics_gen = MockMetricsGenerator(self.message_gen, self.customer_gen)
    
    def generate_events(self) -> OmniSyncDashboardSnapshot:
        """Generate new events and return current snapshot"""
        try:
            # Generate some new messages
            num_messages = random.randint(1, settings.MOCK_MESSAGE_RATE_PER_MINUTE // 2)
            for _ in range(num_messages):
                self.message_gen.generate_message()
            
            # Generate metrics snapshot
            snapshot = self.metrics_gen.generate_snapshot()
            return snapshot
            
        except Exception as e:
            logger.error(f"Error generating events: {e}")
            return OmniSyncDashboardSnapshot()
    
    def _poll_loop(self):
        logger.info("Started OmniSync event poller")
        while self.is_running:
            snapshot = self.generate_events()
            snapshot_manager.add_snapshot(snapshot)
            logger.debug(f"Generated snapshot: {snapshot.volume.total_messages_today} messages")
            time.sleep(settings.FAST_POLL_SECONDS)
    
    def start(self):
        if not self.is_running:
            self.is_running = True
            self._thread = threading.Thread(target=self._poll_loop, daemon=True)
            self._thread.start()
            logger.info("OmniSync event poller started")
    
    def stop(self):
        self.is_running = False
        if self._thread:
            self._thread.join()
            logger.info("OmniSync event poller stopped")
    
    # Accessor methods for API routes
    def get_customers(self) -> List[Customer]:
        return self.customer_gen.get_all_customers()
    
    def get_customer(self, customer_id: str) -> Optional[Customer]:
        return self.customer_gen.get_customer(customer_id)
    
    def get_recent_messages(self, count: int = 100) -> List[ChannelMessage]:
        return self.message_gen.get_recent_messages(count)
    
    def get_active_interactions(self) -> List[Interaction]:
        return self.message_gen.get_active_interactions()
    
    def get_open_complaints(self) -> List[Complaint]:
        return self.message_gen.get_open_complaints()


# Global instance
collector = OmniSyncEventPoller()
