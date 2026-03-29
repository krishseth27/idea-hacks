"""
OmniSync Stress Test: Duplicate Complaint Detection
Simulates the same customer filing duplicate complaints across multiple channels
"""

import asyncio
import httpx
import time
import random

API_BASE = "http://localhost:8000"

# Same complaint worded differently across channels
DUPLICATE_COMPLAINT_VARIATIONS = [
    # Original complaint via App Chat
    {
        "channel": "APP_CHAT",
        "message": "I was charged ₹5000 twice for the same transaction on January 15th. Order ID: ORD-2025-78234. Please refund immediately.",
        "language": "en"
    },
    # Follow-up via WhatsApp (slightly different wording)
    {
        "channel": "WHATSAPP",
        "message": "Hi, I got double charged 5000 rupees for order ORD-2025-78234. When will I get my refund?",
        "language": "en"
    },
    # Email version (more formal)
    {
        "channel": "EMAIL",
        "message": "Subject: Duplicate Transaction Complaint - ORD-2025-78234. Dear Sir/Madam, I am writing to report that I have been charged twice (₹5,000 each) for order reference ORD-2025-78234 dated 15th January. Kindly investigate and process refund.",
        "language": "en"
    },
    # Voice call transcript
    {
        "channel": "VOICE_CALL",
        "message": "Customer called regarding duplicate debit of five thousand rupees for order number ORD-2025-78234. Customer requesting immediate refund.",
        "language": "en"
    },
    # Hindi version via SMS
    {
        "channel": "SMS",
        "message": "मुझसे ₹5000 दो बार काट लिए गए हैं। ऑर्डर: ORD-2025-78234। कृपया रिफंड करें।",
        "language": "hi"
    },
    # Another App Chat follow-up
    {
        "channel": "APP_CHAT",
        "message": "Why hasn't anyone responded about my duplicate charge? ORD-2025-78234. This is the third time I'm contacting you!",
        "language": "en"
    },
    # Agent input (from branch visit)
    {
        "channel": "AGENT_INPUT",
        "message": "Customer visited branch regarding unresolved duplicate transaction complaint. Reference: ORD-2025-78234. Amount: ₹5000. Customer very upset.",
        "language": "en"
    },
    # IVR callback request
    {
        "channel": "IVR",
        "message": "IVR callback request: Customer selected option for 'Transaction Dispute'. Previous interaction: ORD-2025-78234 duplicate charge.",
        "language": "en"
    }
]


async def stress_test_duplicate_detection():
    """
    Test OmniSync's ability to detect duplicate complaints across channels
    """
    print("\n" + "="*60)
    print("🔄 STRESS TEST: Duplicate Complaint Detection")
    print("="*60)
    
    customer_id = f"STRESS-DUP-{int(time.time())}"
    
    stats = {
        "total_sent": 0,
        "duplicates_detected": 0,
        "unique_processed": 0,
        "channels_used": set(),
        "response_times": []
    }
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        print(f"\n📨 Sending same complaint across {len(DUPLICATE_COMPLAINT_VARIATIONS)} channels...")
        print(f"👤 Customer ID: {customer_id}")
        print(f"📋 Complaint: Duplicate charge ₹5000 for ORD-2025-78234")
        print("-" * 60)
        
        for i, variation in enumerate(DUPLICATE_COMPLAINT_VARIATIONS):
            session_id = f"session-{customer_id}-{variation['channel']}"
            start_time = time.time()
            
            try:
                response = await client.post(
                    f"{API_BASE}/chat/message",
                    json={
                        "message": variation["message"],
                        "customer_id": customer_id,
                        "channel": variation["channel"],
                        "session_id": session_id,
                        "language_hint": variation["language"]
                    }
                )
                
                elapsed = (time.time() - start_time) * 1000
                stats["response_times"].append(elapsed)
                stats["total_sent"] += 1
                stats["channels_used"].add(variation["channel"])
                
                if response.status_code == 200:
                    data = response.json()
                    
                    # Check if duplicate was detected (would be in response metadata)
                    is_duplicate = data.get("duplicate_detected", False)
                    intent = data.get("intent_detected", "UNKNOWN")
                    action = data.get("action_taken", "UNKNOWN")
                    
                    if is_duplicate:
                        stats["duplicates_detected"] += 1
                        dup_icon = "🔄"
                    else:
                        stats["unique_processed"] += 1
                        dup_icon = "✨"
                    
                    print(f"  [{i+1}] {dup_icon} {variation['channel']:12s} | {intent:20s} | {action:20s} | {elapsed:6.1f}ms")
                else:
                    print(f"  [{i+1}] ❌ {variation['channel']:12s} | Error: {response.status_code}")
                    
            except Exception as e:
                print(f"  [{i+1}] ❌ {variation['channel']:12s} | Failed: {str(e)[:40]}")
            
            # Simulate time gaps between channel contacts
            await asyncio.sleep(random.uniform(0.5, 2.0))
    
    print("\n" + "="*60)
    print("📊 DUPLICATE DETECTION RESULTS")
    print("="*60)
    print(f"  Total Contacts:          {stats['total_sent']}")
    print(f"  Channels Used:           {len(stats['channels_used'])} ({', '.join(stats['channels_used'])})")
    print(f"  Duplicates Detected:     {stats['duplicates_detected']}")
    print(f"  Processed as Unique:     {stats['unique_processed']}")
    print(f"  Detection Rate:          {stats['duplicates_detected']/max(1, stats['total_sent']-1)*100:.1f}%")
    print(f"  Avg Response Time:       {sum(stats['response_times'])/len(stats['response_times']) if stats['response_times'] else 0:.1f}ms")
    print("="*60)
    
    # Success criteria: After first contact, remaining should be flagged as duplicates
    expected_duplicates = stats["total_sent"] - 1
    if stats["duplicates_detected"] >= expected_duplicates * 0.7:
        print("✅ PASS: System correctly identified most duplicate complaints")
    elif stats["duplicates_detected"] >= expected_duplicates * 0.5:
        print("⚠️  WARN: System detected some duplicates but missed others")
    else:
        print("❌ FAIL: System failed to detect duplicate complaints properly")
    
    return stats


async def stress_test_similar_different_customers():
    """
    Test that system doesn't falsely flag similar complaints from different customers
    """
    print("\n" + "="*60)
    print("👥 STRESS TEST: Similar Complaints, Different Customers")
    print("="*60)
    
    # Multiple customers with similar (but legitimate) complaints
    customers = [
        {"id": f"CUST-A-{int(time.time())}", "name": "Rajesh Kumar", "amount": "₹5000"},
        {"id": f"CUST-B-{int(time.time())}", "name": "Priya Sharma", "amount": "₹3500"},
        {"id": f"CUST-C-{int(time.time())}", "name": "Amit Singh", "amount": "₹7800"},
        {"id": f"CUST-D-{int(time.time())}", "name": "Sunita Verma", "amount": "₹2200"},
    ]
    
    stats = {"total": 0, "false_duplicates": 0, "correct_unique": 0}
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        print(f"\n📨 Sending similar complaints from {len(customers)} different customers...")
        print("-" * 60)
        
        for customer in customers:
            message = f"I was charged {customer['amount']} twice for the same transaction. Please refund."
            
            try:
                response = await client.post(
                    f"{API_BASE}/chat/message",
                    json={
                        "message": message,
                        "customer_id": customer["id"],
                        "channel": "APP_CHAT",
                        "session_id": f"session-{customer['id']}",
                        "language_hint": "en"
                    }
                )
                
                stats["total"] += 1
                
                if response.status_code == 200:
                    data = response.json()
                    is_duplicate = data.get("duplicate_detected", False)
                    
                    if is_duplicate:
                        stats["false_duplicates"] += 1
                        print(f"  ⚠️  {customer['name']:15s} | Incorrectly flagged as duplicate!")
                    else:
                        stats["correct_unique"] += 1
                        print(f"  ✅ {customer['name']:15s} | Correctly processed as unique")
                        
            except Exception as e:
                print(f"  ❌ {customer['name']:15s} | Failed: {str(e)[:40]}")
            
            await asyncio.sleep(0.5)
    
    print("\n" + "="*60)
    print("📊 FALSE POSITIVE TEST RESULTS")
    print("="*60)
    print(f"  Total Customers:         {stats['total']}")
    print(f"  Correctly Unique:        {stats['correct_unique']}")
    print(f"  False Duplicates:        {stats['false_duplicates']}")
    print("="*60)
    
    if stats["false_duplicates"] == 0:
        print("✅ PASS: No false positives - system correctly identifies different customers")
    else:
        print(f"❌ FAIL: System had {stats['false_duplicates']} false positive(s)")
    
    return stats


if __name__ == "__main__":
    print("\n🚀 Starting OmniSync Duplicate Detection Stress Test")
    print("=" * 60)
    
    asyncio.run(stress_test_duplicate_detection())
    print("\n")
    asyncio.run(stress_test_similar_different_customers())
