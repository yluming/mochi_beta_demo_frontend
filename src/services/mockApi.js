/**
 * Real API Service for Mochi Chat backend integration
 */

const API_BASE_URL = 'http://localhost:8000/api/v1';

const getAuthHeaders = () => {
    const token = localStorage.getItem('auth_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

export const mockApi = {

    login: async (phoneNumber) => {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phoneNumber, password: "temp" }) // Default pass
        });
        if (!response.ok) throw new Error('Login failed');
        const data = await response.json();
        localStorage.setItem('auth_token', data.access_token);
        return data;
    },

    fetchChatHistory: async () => {
        const response = await fetch(`${API_BASE_URL}/sessions`, {
            headers: getAuthHeaders()
        });
        if (!response.ok) throw new Error('Fetch history failed');
        return await response.json();
    },

    startNewSession: async () => {
        const response = await fetch(`${API_BASE_URL}/sessions`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ title: "新一轮聊天" })
        });
        if (!response.ok) throw new Error('Start session failed');
        const data = await response.json();
        // Ensure messages array exists for frontend consistency
        if (!data.messages) data.messages = [];
        return data;
    },

    endSession: async (sessionId) => {
        const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/end`, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        if (!response.ok) throw new Error('End session failed');
        return await response.json();
    },

    submitFeedback: async (sessionId, messageId, feedbackData) => {
        const response = await fetch(`${API_BASE_URL}/messages/${messageId}/feedback`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(feedbackData)
        });
        return response.ok;
    },

    submitSessionFeedback: async (sessionId, feedbackData) => {
        const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/feedback`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ ...feedbackData, type: 'session' })
        });
        return response.ok;
    },

    sendMessageStream: async function* (sessionId, text) {
        const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/stream`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                model_id: "default", // Agent ID resolved by backend
                text: text
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Stream Error: ${errorText}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let accumulatedContent = '';

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // keep the last potentially incomplete line in buffer

            for (const line of lines) {
                if (line.startsWith('data: ') && line.length > 5) {
                    const dataStr = line.slice(6).trim();
                    if (!dataStr) continue;
                    try {
                        const parsed = JSON.parse(dataStr);
                        if (parsed.chunk) {
                            accumulatedContent += parsed.chunk;
                        }

                        yield {
                            sessionId,
                            msgId: parsed.msgId,
                            chunk: parsed.chunk,
                            fullContent: accumulatedContent
                        };
                    } catch (e) {
                        console.error("Parse stream chunk error:", e, dataStr);
                    }
                }
            }
        }
    }
};

export default mockApi;
