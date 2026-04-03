/**
 * API Service for Mochi Chat backend integration
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const getAuthHeaders = () => {
    const token = localStorage.getItem('auth_token');
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
};

export const api = {

    login: async (phoneNumber) => {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phoneNumber, password: "temp" }) // Default pass
        });
        if (!response.ok) throw new Error('Login failed');
        const data = await response.json();
        localStorage.setItem('auth_token', data.access_token);
        localStorage.setItem('last_phone_number', phoneNumber);
        return data;
    },

    logout: () => {
        localStorage.removeItem('auth_token');
    },

    fetchChatHistory: async () => {
        const response = await fetch(`${API_BASE_URL}/sessions`, {
            headers: getAuthHeaders()
        });
        if (!response.ok) throw new Error('Fetch history failed');
        const data = await response.json();
        // Normalize MongoDB _id to id
        return data.map(s => ({ ...s, id: s._id }));
    },

    startNewSession: async () => {
        const response = await fetch(`${API_BASE_URL}/sessions`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ title: "新一轮聊天" })
        });
        if (!response.ok) throw new Error('Start session failed');
        const data = await response.json();
        // Normalize MongoDB _id to id
        data.id = data._id;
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
        const data = await response.json();
        data.id = data._id;
        return data;
    },

    updateSessionMode: async (sessionId, mode) => {
        const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/mode`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ mode })
        });
        if (!response.ok) throw new Error('Update session mode failed');
        const data = await response.json();
        return data;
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

    sendMessageStream: async function* (sessionId, text, forceMode = null) {
        const response = await fetch(`${API_BASE_URL}/sessions/${sessionId}/stream`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                model_id: "persona_memory_coach", // Structured persona memory agent
                text: text,
                force_mode: forceMode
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

export default api;
