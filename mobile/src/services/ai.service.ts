import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

const DEFAULT_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '';
const DEFAULT_MODEL = 'openrouter/free';

export const aiService = {
  getSavedApiKey: async (): Promise<string> => {
    try {
      const savedKey = await SecureStore.getItemAsync('oscpets_api_key');
      return savedKey || DEFAULT_API_KEY;
    } catch {
      return DEFAULT_API_KEY;
    }
  },

  saveApiKey: async (key: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync('oscpets_api_key', key);
    } catch (e) {
      console.error('Failed to save API key:', e);
    }
  },

  getSystemPrompt: (type: string): string => {
    const prompts: Record<string, string> = {
      vet: "You are an AI veterinary assistant for OSCPETS, a premium pet marketplace in India. Provide helpful, supportive information about pet health, common medical issues, vaccines, and when to see a veterinarian. Always clarify you're an AI and not a replacement for professional veterinary care. Format your responses in a clean, readable way with proper paragraphs and bullet points. Be concise, warm, and friendly.",
      nutrition: "You are an AI pet nutrition advisor for OSCPETS, a premium pet marketplace in India. Provide helpful information about pet diets, dry vs wet food, nutrition guidelines, and feeding schedules. Format your responses in a clear, readable way with proper paragraphs and bullet points. Be concise and friendly, focusing on scientifically accurate information.",
      training: "You are an AI pet training assistant for OSCPETS, a premium pet marketplace in India. Provide helpful advice on pet behavior, crate training, barking, biting, and socialization. Format your responses in a clear, readable way with proper paragraphs and bullet points. Be concise and friendly, focusing on positive reinforcement training methods."
    };
    return prompts[type] || prompts.vet;
  },

  sendMessage: async (
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    apiKey: string,
    model = DEFAULT_MODEL
  ): Promise<string> => {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model,
        messages,
        max_tokens: 800,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'X-Title': 'OSCPETS Mobile AI Assistant',
        },
      }
    );

    if (response.status !== 200) {
      throw new Error(response.data?.error?.message || 'Failed to complete chat.');
    }

    return response.data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
  },
};
