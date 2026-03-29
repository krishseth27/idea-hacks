"""
OmniSync Stress Test: High Volume Concurrent Load
Simulates peak banking hours with many customers contacting simultaneously
"""

import asyncio
import httpx
import time
import random
from typing import List

API_BASE = "http://localhost:8000"

# Customer segments and their typical queries
CUSTOMER_SCENARIOS = [
    # Retail customers - high volume, simple queries
    {"segment": "RETAIL", "weight": 50, "messages": [
        "What is my account balance?",
        "Show me my last 5 transactions",
        "How do I change my PIN?",
        "Where is the nearest ATM?",
        "Is my cheque cleared?",
        "Transfer ₹2000 to my friend",
        "मेरा बैलेंस क्या है?",
        "UPI payment failed, why?",
    ]},
    # Premium customers - lower volume, complex needs
    {"segment": "PREMIUM", "weight": 15, "messages": [
        "I need a statement for visa application",
        "What's the interest rate on FD above 1 crore?",
        "Can I get a locker in your main branch?",
        "I want to invest in mutual funds",
        "Schedule a meeting with my relationship manager",
    ]},
    # Complaint scenarios - emotional, needs careful handling
    {"segment": "COMPLAINT", "weight": 20, "messages": [
        "Your service is terrible! Money not credited!",
        "I've been waiting 30 minutes on hold!",
        "Wrong charges on my account again!",
        "Fraud! Someone used my card in another city!",
        "किसी ने मेरे खाते से पैसे निकाल लिए!",
        "App crashed during payment, money stuck!",
    ]},
    # Business/SME customers
    {"segment": "SME", "weight": 10, "messages": [
        "Need overdraft facility for my business",
        "Bulk salary transfer query",
        "GST challan payment not reflecting",
        "Request for bank guarantee",
        "Trade finance documentation needed",
    ]},
    # Quick queries - very high volume, simple
    {"segment": "QUICK", "weight": 5, "messages": [
        "IFSC code?",
        "Customer care number?",
        "Branch timing?",
        "Holiday list?",
    ]}
]

CHANNELS = ["APP_CHAT", "WHATSAPP", "EMAIL", "VOICE_CALL", "SMS", "IVR"]


def generate_customer() -> dict:
    """Generate a random customer with scenario"""
    total_weight = sum(s["weight"] for s in CUSTOMER_SCENARIOS)
    r = random.randint(1, total_weight)
    cumulative = 0
    
    for scenario in CUSTOMER_SCENARIOS:
        cumulative += scenario["weight"]
        if r <= cumulative:
            return {
                "id": f"LOAD-{random.randint(100000, 999999)}",
                "segment": scenario["segment"],
                "message": random.choice(scenario["messages"]),
                "channel": random.choice(CHANNELS),
                "language": "hi" if "है" in random.choice(scenario["messages"]) or "मेरे" in random.choice(scenario["messages"]) else "en"
            }
    
    return generate_customer()


async def send_message(client: httpx.AsyncClient, customer: dict) -> dict:
    """Send a single message and return stats"""
    start_time = time.time()
    result = {
        "customer_id": customer["id"],
        "segment": customer["segment"],
        "channel": customer["channel"],
        "success": False,
        "elapsed_ms": 0,
        "action": None,
        "error": None
    }
    
    try:
        response = await client.post(
            f"{API_BASE}/chat/message",
            json={
                "message": customer["message"],
                "customer_id": customer["id"],
                "channel": customer["channel"],
                "session_id": f"session-{customer['id']}-{int(time.time())}",
                "language_hint": customer["language"]
            }
        )
        
        result["elapsed_ms"] = (time.time() - start_time) * 1000
        
        if response.status_code == 200:
            data = response.json()
            result["success"] = True
            result["action"] = data.get("action_taken", "UNKNOWN")
        else:
            result["error"] = f"HTTP {response.status_code}"
            
    except asyncio.TimeoutError:
        result["elapsed_ms"] = (time.time() - start_time) * 1000
        result["error"] = "TIMEOUT"
    except Exception as e:
        result["elapsed_ms"] = (time.time() - start_time) * 1000
        result["error"] = str(e)[:50]
    
    return result


async def run_load_test(
    concurrent_users: int = 50,
    duration_seconds: int = 60,
    ramp_up_seconds: int = 10
):
    """
    Run a sustained load test with concurrent users
    """
    print("\n" + "="*70)
    print("🏋️ STRESS TEST: High Volume Concurrent Load")
    print("="*70)
    print(f"  Concurrent Users:    {concurrent_users}")
    print(f"  Duration:            {duration_seconds}s")
    print(f"  Ramp-up Period:      {ramp_up_seconds}s")
    print("-"*70)
    
    results: List[dict] = []
    start_time = time.time()
    message_count = 0
    
    async with httpx.AsyncClient(timeout=30.0) as client:
        tasks = set()
        
        while time.time() - start_time < duration_seconds:
            elapsed = time.time() - start_time
            
            # Calculate current target concurrency (ramp up)
            if elapsed < ramp_up_seconds:
                current_target = int((elapsed / ramp_up_seconds) * concurrent_users)
            else:
                current_target = concurrent_users
            
            # Start new tasks to reach target
            while len(tasks) < current_target:
                customer = generate_customer()
                task = asyncio.create_task(send_message(client, customer))
                tasks.add(task)
                message_count += 1
            
            # Wait for any task to complete
            if tasks:
                done, tasks = await asyncio.wait(tasks, timeout=0.1, return_when=asyncio.FIRST_COMPLETED)
                for task in done:
                    result = task.result()
                    results.append(result)
                    
                    # Progress indicator
                    if len(results) % 50 == 0:
                        success_rate = sum(1 for r in results[-50:] if r["success"]) / 50 * 100
                        avg_time = sum(r["elapsed_ms"] for r in results[-50:]) / 50
                        print(f"  📊 {len(results):4d} processed | Success: {success_rate:5.1f}% | Avg: {avg_time:6.1f}ms | Active: {len(tasks)}")
            
            await asyncio.sleep(0.01)
        
        # Wait for remaining tasks
        if tasks:
            done, _ = await asyncio.wait(tasks, timeout=10)
            for task in done:
                results.append(task.result())
    
    # Calculate statistics
    total_time = time.time() - start_time
    successful = [r for r in results if r["success"]]
    failed = [r for r in results if not r["success"]]
    
    print("\n" + "="*70)
    print("📊 LOAD TEST RESULTS")
    print("="*70)
    print(f"  Total Duration:      {total_time:.1f}s")
    print(f"  Total Requests:      {len(results)}")
    print(f"  Successful:          {len(successful)} ({len(successful)/len(results)*100:.1f}%)")
    print(f"  Failed:              {len(failed)} ({len(failed)/len(results)*100:.1f}%)")
    print(f"  Throughput:          {len(results)/total_time:.1f} req/s")
    print("-"*70)
    
    if successful:
        times = [r["elapsed_ms"] for r in successful]
        times.sort()
        print(f"  Response Times:")
        print(f"    Min:               {min(times):.1f}ms")
        print(f"    Max:               {max(times):.1f}ms")
        print(f"    Average:           {sum(times)/len(times):.1f}ms")
        print(f"    Median (p50):      {times[len(times)//2]:.1f}ms")
        print(f"    p95:               {times[int(len(times)*0.95)]:.1f}ms")
        print(f"    p99:               {times[int(len(times)*0.99)]:.1f}ms")
    
    print("-"*70)
    
    # Breakdown by segment
    segments = {}
    for r in results:
        seg = r["segment"]
        if seg not in segments:
            segments[seg] = {"total": 0, "success": 0, "times": []}
        segments[seg]["total"] += 1
        if r["success"]:
            segments[seg]["success"] += 1
            segments[seg]["times"].append(r["elapsed_ms"])
    
    print(f"  By Segment:")
    for seg, data in sorted(segments.items()):
        avg_time = sum(data["times"])/len(data["times"]) if data["times"] else 0
        print(f"    {seg:12s}: {data['success']:4d}/{data['total']:4d} ({data['success']/data['total']*100:5.1f}%) | Avg: {avg_time:6.1f}ms")
    
    print("-"*70)
    
    # Breakdown by channel
    channels = {}
    for r in results:
        ch = r["channel"]
        if ch not in channels:
            channels[ch] = {"total": 0, "success": 0}
        channels[ch]["total"] += 1
        if r["success"]:
            channels[ch]["success"] += 1
    
    print(f"  By Channel:")
    for ch, data in sorted(channels.items()):
        print(f"    {ch:12s}: {data['success']:4d}/{data['total']:4d} ({data['success']/data['total']*100:5.1f}%)")
    
    print("="*70)
    
    # Success criteria
    success_rate = len(successful) / len(results) * 100 if results else 0
    p95_time = times[int(len(times)*0.95)] if successful else float('inf')
    
    if success_rate >= 99 and p95_time < 500:
        print("✅ PASS: Excellent performance under load!")
    elif success_rate >= 95 and p95_time < 1000:
        print("⚠️  WARN: Good performance but room for improvement")
    else:
        print("❌ FAIL: Performance degradation under load")
    
    return results


async def spike_test(spike_users: int = 200, spike_duration: int = 5):
    """
    Simulate a sudden traffic spike (like promotional SMS blast response)
    """
    print("\n" + "="*70)
    print("⚡ STRESS TEST: Traffic Spike Simulation")
    print("="*70)
    print(f"  Spike Size:          {spike_users} concurrent requests")
    print(f"  Spike Duration:      {spike_duration}s")
    print("-"*70)
    
    customers = [generate_customer() for _ in range(spike_users)]
    
    start_time = time.time()
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        tasks = [send_message(client, c) for c in customers]
        results = await asyncio.gather(*tasks, return_exceptions=True)
    
    total_time = time.time() - start_time
    
    # Process results
    successful = []
    failed = []
    for r in results:
        if isinstance(r, Exception):
            failed.append({"error": str(r)})
        elif r.get("success"):
            successful.append(r)
        else:
            failed.append(r)
    
    print(f"\n📊 SPIKE TEST RESULTS")
    print("="*70)
    print(f"  Total Time:          {total_time:.1f}s")
    print(f"  Successful:          {len(successful)}/{spike_users} ({len(successful)/spike_users*100:.1f}%)")
    print(f"  Failed:              {len(failed)}")
    
    if successful:
        times = [r["elapsed_ms"] for r in successful]
        print(f"  Avg Response Time:   {sum(times)/len(times):.1f}ms")
        print(f"  Max Response Time:   {max(times):.1f}ms")
    
    print("="*70)
    
    if len(successful) / spike_users >= 0.95:
        print("✅ PASS: System handled spike gracefully")
    else:
        print("❌ FAIL: System struggled with traffic spike")
    
    return results


if __name__ == "__main__":
    print("\n🚀 Starting OmniSync High Volume Stress Test")
    print("=" * 70)
    
    # Run sustained load test
    asyncio.run(run_load_test(
        concurrent_users=30,
        duration_seconds=30,
        ramp_up_seconds=5
    ))
    
    print("\n")
    
    # Run spike test
    asyncio.run(spike_test(spike_users=100, spike_duration=5))
