# OmniSync360 - Unified Communication Brain for Banking

<div align="center">
  <img src="https://img.shields.io/badge/AI%20Powered-LangGraph%20%2B%20Groq-purple?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-Next.js%2016-black?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-green?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Multilingual-EN%20%7C%20HI%20%7C%20BHO-blue?style=for-the-badge" />
</div>

## 🚀 Overview

**OmniSync360** is the "nervous system" of the modern bank — a Gen-AI powered Unified Communication Brain that consolidates ALL customer communication channels into one intelligent platform with full context, memory, sentiment analysis, and regulatory compliance.

### ✨ Key Features

- 🧠 **AI Brain (LangGraph)** - Central agent with intent detection, sentiment analysis, and intelligent decision-making
- 📊 **Live Channel Activity** - Real-time message feed from all channels with animated visualizations
- 👤 **Customer 360° View** - Complete interaction history, sentiment trends, and relationship insights
- ⚡ **Decision Engine** - Auto-reply, escalate, alert routing with live dashboard
- 🎤 **Multilingual Voice** - STT/TTS support for Hindi, English, Bhojpuri
- 🔒 **Governance Console** - Consent management, DNC registry, compliance checks
- 📈 **Insights & Analytics** - Trend analysis, root cause identification, predictive alerts
- 💬 **Agent Console** - Unified inbox with AI summaries and suggested replies
- 🤖 **Self-Service Portal** - Customer-facing AI chatbot simulation

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       CHANNELS                                   │
│  App Chat │ WhatsApp │ Email │ Voice │ SMS │ Branch │ IVR       │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                 INGESTION LAYER (FastAPI)                        │
│              Real-time event streaming + validation              │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                 OMNISYNC360 BRAIN (LangGraph)                    │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ Ingest   │→ │ Load      │→ │ Analyze  │→ │ Check          │  │
│  │ Message  │  │ Context   │  │ Sentiment│  │ Duplicates     │  │
│  └──────────┘  └───────────┘  └──────────┘  └────────┬───────┘  │
│                                                       │          │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────────▼───────┐  │
│  │ Finalize │← │ Generate  │← │ Decision Engine              │  │
│  │ & Route  │  │ Response  │  │ (auto/escalate/alert/review) │  │
│  └──────────┘  └───────────┘  └──────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
┌─────────────────┐ ┌───────────┐ ┌──────────────────┐
│  MEMORY LAYER   │ │ DECISION  │ │  GOVERNANCE      │
│  Customer 360°  │ │  ENGINE   │ │  Consent + DNC   │
│  + History      │ │  Dashboard│ │  + Compliance    │
└─────────────────┘ └───────────┘ └──────────────────┘
```

## 🎯 Dashboard Pages

| Page | Route | Description |
|------|-------|-------------|
| **Command Center** | `/dashboard` | Real-time KPIs, sentiment charts, queue status |
| **Live Activity** | `/io` | Animated real-time message feed from all channels |
| **Customer 360°** | `/server` | Complete customer profiles with interaction timeline |
| **Agent Console** | `/workload` | Unified inbox with AI summaries and suggested replies |
| **Decision Engine** | `/databases` | Live decision feed with colored status cards |
| **Voice Assistant** | `/query-store` | Multilingual STT/TTS demo |
| **AI Brain** | `/ai` | Brain visualization, sentiment/intent analysis |
| **Self-Service** | `/configuration` | Customer-facing chatbot simulation |
| **Insights** | `/waits` | Analytics, trends, root cause analysis |
| **Governance** | `/indexes` | Compliance checks, consent, DNC registry |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **LLM** | Groq (llama-3.3-70b-versatile) |
| **Agent Framework** | LangGraph |
| **Backend** | FastAPI + Python 3.11 |
| **Frontend** | Next.js 16 + React 18 |
| **Styling** | Tailwind CSS |
| **Charts** | ECharts |
| **Icons** | Lucide React |

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Groq API Key (optional - works with mock data)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables (optional)
export GROQ_API_KEY="your-groq-api-key"
# Windows: set GROQ_API_KEY=your-groq-api-key

# Run the server
uvicorn api.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

Visit **http://localhost:3000** to see the OmniSync360 dashboard.

## 🎨 Demo Features

### 1. Live Channel Activity (`/io`)
- Real-time animated message feed
- Channel filtering (WhatsApp, App, Email, Voice, Branch, IVR)
- Sentiment and intent badges
- Pause/resume simulation

### 2. Customer 360° (`/server`)
- Search customers by name, phone, ID
- VIP and risk indicators
- Sentiment trend chart
- Complete interaction timeline with channel icons

### 3. Decision Engine (`/databases`)
- Live decision cards (Auto-Reply, Escalate, Alert)
- Decision distribution pie chart
- Confidence scores
- Real-time simulation

### 4. Voice Assistant (`/query-store`)
- Language selector (Hindi/English/Bhojpuri)
- Speech-to-text simulation
- Translation panel
- Text-to-speech playback
- Conversation history

### 5. Agent Console (`/workload`)
- Unified inbox from all channels
- Smart search and filters
- AI summary for each ticket
- Suggested replies with one-click send
- Quick action buttons

### 6. Governance Console (`/indexes`)
- Compliance check feed
- Consent management table
- DNC registry with status

### 7. AI Brain (`/ai`)
- Brain thinking animation
- Node-by-node processing visualization
- Confidence meter
- Sentiment/intent distribution charts

### 8. Mock Data Generator
- "Simulate Load" button on dashboard
- Generates realistic banking interactions
- Updates all metrics in real-time

## 🌐 Multilingual Support

OmniSync360 supports:
- **English (en)** - Full support
- **Hindi (hi)** - Full support including voice
- **Bhojpuri (bho)** - Full support

Example Hindi interaction:
```
User: मुझे अपने खाते का बैलेंस चाहिए
AI: आपके खाते का वर्तमान शेष ₹45,230.50 है। आपका अंतिम लेनदेन 15 जनवरी को ₹2,500 का था।
```

## 📊 Decision Engine Rules

| Condition | Action |
|-----------|--------|
| High confidence + Positive sentiment | AUTO_REPLY |
| Angry customer (sentiment < -0.5) | ESCALATE_TO_AGENT |
| VIP customer with complaint | HIGH_PRIORITY_ALERT |
| Fraud report | ROUTE_TO_SPECIALIST |
| Low confidence | QUEUE_FOR_REVIEW |

## 🔒 Governance Features

- **Consent Management** - Track and validate communication consent
- **DNC Registry** - Respect Do Not Call/Disturb preferences
- **Compliance Checks** - Real-time validation of all outgoing messages
- **Audit Trail** - Complete logging of all AI decisions

## 📝 License

MIT License - See LICENSE file for details.

---

<div align="center">
  <b>OmniSync360</b> - The Unified Communication Brain for Modern Banking
  <br>
  Built with ❤️ for Banking & Fintech
</div>
