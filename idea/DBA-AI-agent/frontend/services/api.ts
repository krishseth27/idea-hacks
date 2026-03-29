/**
 * OmniSync - API Client
 * Main API service for OmniSync banking communication platform
 */

import { 
    OmniSyncDashboardSnapshot, Customer, Interaction, Complaint,
    HealthCheck, ChatRequest, ChatResponse, Customer360Response
} from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

async function fetchWithHandler(endpoint: string, options: RequestInit = {}) {
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...options.headers,
            },
        });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`API Error: ${res.status} - ${errorText}`);
        }

        return await res.json();
    } catch (error) {
        console.error(`Fetch error for ${endpoint}:`, error);
        throw error;
    }
}

export const omnisyncApi = {
    // Health & Status
    getHealth: (): Promise<HealthCheck> => fetchWithHandler("/health"),
    getStats: (): Promise<any> => fetchWithHandler("/stats"),
    
    // Metrics
    getCurrentMetrics: (): Promise<OmniSyncDashboardSnapshot> => fetchWithHandler("/metrics/current"),
    getMetricsHistory: (count: number = 24): Promise<OmniSyncDashboardSnapshot[]> => 
        fetchWithHandler(`/metrics/history?count=${count}`),
    getDashboardMetrics: (): Promise<any> => fetchWithHandler("/metrics/dashboard"),
    
    // Customers
    listCustomers: (limit: number = 50, segment?: string): Promise<Customer[]> => {
        let url = `/customers?limit=${limit}`;
        if (segment) url += `&segment=${segment}`;
        return fetchWithHandler(url);
    },
    getCustomer360: (customerId: string): Promise<Customer360Response> => 
        fetchWithHandler(`/customers/${customerId}`),
    
    // Interactions
    listInteractions: (status?: string, priority?: string): Promise<Interaction[]> => {
        let url = "/interactions?limit=50";
        if (status) url += `&status=${status}`;
        if (priority) url += `&priority=${priority}`;
        return fetchWithHandler(url);
    },
    getRecentMessages: (limit: number = 100, channel?: string): Promise<any[]> => {
        let url = `/messages/recent?limit=${limit}`;
        if (channel) url += `&channel=${channel}`;
        return fetchWithHandler(url);
    },
    
    // Complaints
    listComplaints: (status?: string, priority?: string): Promise<Complaint[]> => {
        let url = "/complaints?limit=50";
        if (status) url += `&status=${status}`;
        if (priority) url += `&priority=${priority}`;
        return fetchWithHandler(url);
    },
    getEscalatedComplaints: (): Promise<Complaint[]> => fetchWithHandler("/complaints/escalated"),
    
    // AI Analysis
    triggerAnalysis: (message?: any): Promise<any> => 
        fetchWithHandler("/analyze", { 
            method: "POST",
            body: message ? JSON.stringify(message) : undefined
        }),
    getRecentDecisions: (limit: number = 20): Promise<any[]> => 
        fetchWithHandler(`/decisions/recent?limit=${limit}`),
    getDecisionAnalytics: (): Promise<any> => fetchWithHandler("/decisions/analytics"),
    getEscalations: (limit: number = 20): Promise<any[]> => 
        fetchWithHandler(`/escalations?limit=${limit}`),
    
    // Governance
    checkConsent: (request: { customer_id: string; channel: string; communication_type: string }): Promise<any> =>
        fetchWithHandler("/governance/consent-check", { method: "POST", body: JSON.stringify(request) }),
    getComplianceSummary: (): Promise<any> => fetchWithHandler("/governance/compliance-summary"),
    
    // Agent Dashboard
    getAgentDashboard: (agentId: string): Promise<any> => fetchWithHandler(`/agent/${agentId}/dashboard`),
    
    // Alerts
    getActiveAlerts: (): Promise<any[]> => fetchWithHandler("/alerts/active"),
};

// Legacy alias for backward compatibility
export const dbaApi = {
    getHealth: omnisyncApi.getHealth,
    getMetricsCurrent: omnisyncApi.getCurrentMetrics,
    getMetricsHistory: omnisyncApi.getMetricsHistory,
};
