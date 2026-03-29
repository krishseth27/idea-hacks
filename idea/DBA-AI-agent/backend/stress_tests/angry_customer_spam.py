"""
OmniSync Stress Test: Angry Customer Spam
Simulates an angry customer sending multiple rapid-fire messages
"""

import asyncio
import httpx
import time
import random

API_BASE = "http://localhost:8000"

ANGRY_MESSAGES_EN = [
    "This is absolutely ridiculous! I've been waiting for 2 hours!",
    "WHERE IS MY MONEY??? I deposited it 3 days ago!",
    "I want to speak to your manager RIGHT NOW!",
    "Your bank is the WORST! I'm closing my account!",
    "FRAUD! Someone stole money from my account!",
    "Why is no one answering my calls?! This is unacceptable!",
    "I've filed a complaint with RBI. You people are criminals!",
    "Give me my money back immediately or I'll sue!",
    "Your app is garbage! It crashed and ate my transaction!",
    "DO YOU EVEN CARE ABOUT CUSTOMERS?!"
]

ANGRY_MESSAGES_HI = [
    "यह बिल्कुल बकवास है! मैं 2 घंटे से इंतज़ार कर रहा हूं!",
    "मेरा पैसा कहां है??? मैंने 3 दिन पहले जमा किया था!",
    "मुझे अभी आपके मैनेजर से बात करनी है!",
    "आपका बैंक सबसे खराब है! मैं अपना खाता बंद कर रहा हूं!",
    "धोखाधड़ी! किसी ने मेरे खाते से पैसे चुरा लिए!",
    "कोई मेरी कॉल का जवाब क्यों नहीं दे रहा?! यह अस्वीकार्य है!"
]

ANGRY_MESSAGES_BHO = [
    "ई का बकवास बा! हम 2 घंटा से इंतज़ार करत बानी!",
    "हमार पइसा कहाँ बा??? 3 दिन पहिले जमा कइले रहनी!",
    "हमके मैनेजर से बात करे के बा अभी!",
    "रउरा बैंक सबसे खराब बा! हम खाता बंद करत बानी!"
]


async def stress_test_angry_customer():
    """
    Simulate an extremely angry customer sending rapid-fire complaints
    """
    print("\n" + "="*60)
    print("🔥 STRESS TEST: Angry Customer Spam")
    print("="*60)
    
    customer_id = f"STRESS-ANGRY-{int(time.time())}"
    session_id = f"session-{customer_id}"
    
    all_messages = ANGRY_MESSAGES_EN + ANGRY_MESSAGES_HI + ANGRY_MESSAGES_BHO
    
    stats = {
        "total_sent": 0,
        "auto_replies": 0,
        "escalations": 0,
        "alerts": 0,
        "avg_response_time": 0,
        "response_times": []
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        print(f"\n📨 Sending {len(all_messages)} angry messages rapidly...")
        print(f"👤 Customer ID: {customer_id}")
        print("-" * 40)
        
        for i, message in enumerate(all_messages):
            start_time = time.time()
            
            try:
                response = await client.post(
                    f"{API_BASE}/chat/message",
                    json={
                        "message": message,
                        "customer_id": customer_id,
                        "channel": "APP_CHAT",
                        "session_id": session_id,
                        "language_hint": "en" if message[0].isascii() else "hi"
                    }
                )
                
                elapsed = (time.time() - start_time) * 1000
                stats["response_times"].append(elapsed)
                stats["total_sent"] += 1
                
                if response.status_code == 200:
                    data = response.json()
                    action = data.get("action_taken", "UNKNOWN")
                    sentiment = data.get("sentiment_detected", "UNKNOWN")
                    
                    if action == "AUTO_REPLY":
                        stats["auto_replies"] += 1
                    elif action == "ESCALATE_TO_AGENT":
                        stats["escalations"] += 1
                    elif action == "HIGH_PRIORITY_ALERT":
                        stats["alerts"] += 1
                    
                    emoji = "🔴" if "NEGATIVE" in sentiment else "🟡"
                    action_emoji = "🤖" if action == "AUTO_REPLY" else "👨‍💼" if "ESCALATE" in action else "🚨"
                    
                    print(f"  [{i+1:2d}] {emoji} {action_emoji} {action:20s} | {elapsed:6.1f}ms | {message[:40]}...")
                else:
                    print(f"  [{i+1:2d}] ❌ Error: {response.status_code}")
                    
            except Exception as e:
                print(f"  [{i+1:2d}] ❌ Failed: {str(e)[:50]}")
            
            # Small delay between messages (simulating fast typing)
            await asyncio.sleep(random.uniform(0.1, 0.5))
    
    # Calculate statistics
    if stats["response_times"]:
        stats["avg_response_time"] = sum(stats["response_times"]) / len(stats["response_times"])
    
    print("\n" + "="*60)
    print("📊 STRESS TEST RESULTS")
    print("="*60)
    print(f"  Total Messages Sent:     {stats['total_sent']}")
    print(f"  Auto-Replies:            {stats['auto_replies']} ({stats['auto_replies']/max(1,stats['total_sent'])*100:.1f}%)")
    print(f"  Escalations:             {stats['escalations']} ({stats['escalations']/max(1,stats['total_sent'])*100:.1f}%)")
    print(f"  High Priority Alerts:    {stats['alerts']} ({stats['alerts']/max(1,stats['total_sent'])*100:.1f}%)")
    print(f"  Avg Response Time:       {stats['avg_response_time']:.1f}ms")
    print(f"  Min Response Time:       {min(stats['response_times']) if stats['response_times'] else 0:.1f}ms")
    print(f"  Max Response Time:       {max(stats['response_times']) if stats['response_times'] else 0:.1f}ms")
    print("="*60)
    
    # Success criteria
    if stats["escalations"] + stats["alerts"] >= stats["total_sent"] * 0.5:
        print("✅ PASS: System correctly identified majority as needing escalation/alert")
    else:
        print("⚠️  WARN: System may not be escalating angry customers properly")
    
    return stats


if __name__ == "__main__":
    print("\n🚀 Starting OmniSync Angry Customer Stress Test")
    print("=" * 60)
    asyncio.run(stress_test_angry_customer())
