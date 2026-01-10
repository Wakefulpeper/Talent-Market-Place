class GeminiService {
    constructor() {
        // Priority: LocalStorage > Config
        const localKey = localStorage.getItem('ftm_gemini_key');
        this.apiKey = localKey || CONFIG?.gemini?.apiKey;

        if (!this.apiKey) {
            console.warn("Gemini API Key is missing. Please set it in Settings.");
        }
        this.baseUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent";
    }

    async callGemini(prompt, history = []) {
        if (!this.apiKey) {
            return "Please set your Gemini API Key in the Settings menu (sidebar).";
        }

        try {
            const contents = history.map(msg => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.text }]
            }));

            // Add current prompt
            contents.push({
                role: 'user',
                parts: [{ text: prompt }]
            });

            const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: contents,
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 500,
                    }
                })
            });

            const data = await response.json();

            if (data.error) {
                console.error("Gemini API Error:", data.error);
                throw new Error(data.error.message || "Unknown API Error");
            }

            if (data.candidates && data.candidates.length > 0 && data.candidates[0].content) {
                return data.candidates[0].content.parts[0].text;
            } else {
                throw new Error("No response content from Gemini.");
            }

        } catch (error) {
            console.error("Failed to call Gemini:", error);
            return "Sorry, I'm having trouble connecting to my brain right now. Please try again later.";
        }
    }

    // Role-specific Wrappers

    async getCoachResponse(history, userMessage) {
        // System instruction implicit in the conversation start or prepended logic could be added here.
        // For simplicity, we'll rely on the prompt context or a hidden system prompt if needed.
        // But Gemini Pro via REST often takes system prompts as the first 'user' or 'system' message if supported, 
        // or we just prepend context.

        let contextHistory = [...history];
        if (history.length === 0) {
            // Prepend a setup message if it's the start
            contextHistory = [
                { role: 'user', text: "You are an AI Career Coach within the 'Flex Talent Marketplace'. Your goal is to help employees navigate their career, find projects, and improve their skills. Be encouraging, professional, and concise." },
                { role: 'model', text: "Understood. I am ready to help as an AI Career Coach." }
            ];
        }

        return await this.callGemini(userMessage, contextHistory);
    }

    async refineFeedback(rawFeedback) {
        const prompt = `Please rewrite the following performance feedback to be more constructive, professional, and actionable, while retaining the core message. 
        
        Raw Feedback: "${rawFeedback}"`;

        return await this.callGemini(prompt);
    }

    async generateReminder(context) {
        const prompt = `Draft a friendly but professional reminder message for an employee regarding: "${context}". Keep it short.`;
        return await this.callGemini(prompt);
    }
}

// Global Instance
window.geminiService = new GeminiService();
