import { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Send, Bot, User, Loader2, X, MapPin, Settings, Eye, EyeOff } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Link } from 'react-router-dom';
import Header from '../Header';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

// Create system prompt based on selected type
const getSystemPrompt = (type: string): string => {
  const systemPrompts: Record<string, string> = {
    vet: "You are an AI veterinary assistant for OSCPETS, a pet marketplace in India. Provide helpful information about pet health, common medical issues, and when to see a vet. Always clarify you're not a replacement for professional veterinary care. Format your responses in a clear, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise and friendly.",
    nutrition: "You are an AI pet nutrition advisor for OSCPETS, a pet marketplace in India. Provide helpful information about pet diets, nutrition, and feeding guidelines. Format your responses in a clear, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise and friendly, focusing on scientifically accurate information.",
    training: "You are an AI pet training assistant for OSCPETS, a pet marketplace in India. Provide helpful advice on pet behavior, training techniques, and common behavioral issues. Format your responses in a clear, readable way with proper paragraphs and bullet points (use * for bullet points). Be concise and friendly, focusing on positive reinforcement methods."
  };
  
  return systemPrompts[type] || systemPrompts.vet;
};
const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
const userName: string = storedUser?.firstName || "User";

// Get topic title
const getTopicTitle = (type: string): string => {
  const titles: Record<string, string> = {
    vet: "Veterinary Questions",
    nutrition: "Nutrition Advice",
    training: "Training Tips"
  };
  
  return titles[type] || "Chat";
};

interface ChatInterfaceProps {
  topicId: string;
  onBackToTopics: () => void;
  apiKey: string;
  model: string;
  onUpdateSettings: (apiKey: string, model: string) => void;
}

const ChatInterface = ({ topicId, onBackToTopics, apiKey, model, onUpdateSettings }: ChatInterfaceProps) => {
  const [messages, setMessages] = useState<{type: 'user' | 'ai', content: string}[]>([]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showPuneNotice, setShowPuneNotice] = useState(true);

  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(apiKey);
  const [tempModel, setTempModel] = useState(model);
  const [customModel, setCustomModel] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  // Keep settings state synchronized with props
  useEffect(() => {
    setTempApiKey(apiKey);
    
    const recommendedModels = [
      "openrouter/free",
      "google/gemma-2-9b-it:free",
      "meta-llama/llama-3.1-8b-instruct:free",
      "meta-llama/llama-3-8b-instruct:free",
      "qwen/qwen-2.5-72b-instruct"
    ];
    if (recommendedModels.includes(model)) {
      setTempModel(model);
      setCustomModel("");
    } else {
      setTempModel("custom");
      setCustomModel(model);
    }
  }, [apiKey, model, isSettingsOpen]);
  
  // Set welcome message on topic selection
  useEffect(() => {
    const welcomeMessages: Record<string, string> = {
      vet: `Hello ${userName}! I'm here to help. Whether you have questions about your pet's health, common medical issues, or when to see a vet, I'm happy to assist. Just keep in mind that I'm not a substitute for professional veterinary advice. How can I help you today? 😊`,
      nutrition: `Hi ${userName}! I'm your pet nutrition advisor. What would you like to know about pet diet and food?`,
      training: `Welcome ${userName}! I'm your pet training assistant. How can I help with your pet's behavior and training?`
    };
    
    setMessages([{ type: 'ai', content: welcomeMessages[topicId] || `Hello ${userName}! How can I help you today?` }]);
  }, [topicId]);
  
  // Auto scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // Format AI response for better readability
  const formatAIResponse = (text: string): string => {
    let formatted = text.replace(/###\s+\d+\./g, '\n\n');
    
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    formatted = formatted.replace(/\n\s*\*\s+/g, '\n• ');
    
    formatted = formatted.replace(/\n{3,}/g, '\n\n');
    
    return formatted;
  };

  
  
  const handleSendQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!question.trim()) return;
    
    setMessages(prev => [...prev, { type: 'user', content: question }]);
    setIsLoading(true);
    
    try {
      const systemPrompt = getSystemPrompt(topicId);
      
      const apiMessages = [
        { role: "system", content: systemPrompt },
        ...messages.map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.content
        })),
        { role: "user", content: question }
      ];
      
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "HTTP-Referer": window.location.origin,
          "X-Title": "OSCPETS AI Assistant"
        },
        body: JSON.stringify({
          model: model,
          messages: apiMessages,
          max_tokens: 800,
        }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error("API error details:", errorData);
        throw new Error(`API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }
      
      const data = await response.json();
      let aiResponse = data.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response. Please try again.";
      
      aiResponse = formatAIResponse(aiResponse);
      
      setMessages(prev => [...prev, { type: 'ai', content: aiResponse }]);
    } catch (error) {
      console.error("Error calling AI API:", error);
      
      const is401 = error instanceof Error && (error.message.includes("401") || error.message.toLowerCase().includes("unauthorized") || error.message.toLowerCase().includes("user not found"));
      const errorMsg = is401 
        ? "Authorization failed (401 - User not found / Unauthorized). The default API key is invalid or has expired. Please click the Settings gear icon in the top-right corner to configure your own OpenRouter API key."
        : "I'm sorry, I encountered an error processing your request. Please check if your API key is valid and try again.";

      setMessages(prev => [...prev, { 
        type: 'ai', 
        content: errorMsg 
      }]);
      
      toast({
        title: is401 ? "API Key Authorization Failed" : "Error",
        description: error instanceof Error ? error.message : "Failed to connect to the AI service. Please check your API key.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setQuestion('');
    }
  };
  
  const renderAIContent = (content: string) => {
    return (
      <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: content }} />
    );
  };
  
  return (
    <div className="flex flex-col h-[100dvh] bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 font-sans">
      
      <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 p-4 flex items-center z-10 shadow-sm">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToTopics}
              className="text-gray-500 hover:text-gray-900 dark:hover:text-white mr-2"
              aria-label="Back to topics"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h2 className="font-bold font-sora text-lg text-osc-slate dark:text-white">{getTopicTitle(topicId)}</h2>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">OSCPETS AI Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <button 
                  className="text-gray-500 hover:text-gray-900 dark:hover:text-white p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors"
                  title="AI Assistant Settings"
                >
                  <Settings size={20} />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Settings className="text-osc-blue" size={20} />
                    AI Assistant Settings
                  </DialogTitle>
                  <DialogDescription>
                    Configure your OpenRouter API key and model selection.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none text-gray-700 dark:text-gray-300">
                      OpenRouter API Key
                    </label>
                    <div className="relative">
                      <Input
                        type={showApiKey ? "text" : "password"}
                        placeholder="sk-or-v1-..."
                        value={tempApiKey}
                        onChange={(e) => setTempApiKey(e.target.value)}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <div className="flex justify-between items-center">
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-osc-blue hover:underline font-semibold"
                      >
                        Get a free API Key from OpenRouter →
                      </a>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none text-gray-700 dark:text-gray-300">
                      AI Model
                    </label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-800 dark:border-gray-700"
                      value={tempModel}
                      onChange={(e) => setTempModel(e.target.value)}
                    >
                      <option value="openrouter/free">Auto Free Models Router (Free) - Recommended</option>
                      <option value="google/gemma-2-9b-it:free">Gemma 2 9B IT (Free)</option>
                      <option value="meta-llama/llama-3.1-8b-instruct:free">Llama 3.1 8B Instruct (Free)</option>
                      <option value="meta-llama/llama-3-8b-instruct:free">Llama 3 8B Instruct (Free)</option>
                      <option value="qwen/qwen-2.5-72b-instruct">Qwen 2.5 72B Instruct (Paid)</option>
                      <option value="custom">Custom Model...</option>
                    </select>
                  </div>

                  {tempModel === "custom" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium leading-none text-gray-700 dark:text-gray-300">
                        Custom Model Identifier
                      </label>
                      <Input
                        placeholder="e.g. mistralai/mistral-7b-instruct:free"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                      />
                    </div>
                  )}
                </div>
                
                <DialogFooter className="gap-2 sm:gap-0">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => {
                      const finalModel = tempModel === "custom" ? customModel.trim() : tempModel;
                      if (!tempApiKey.trim()) {
                        toast({
                          title: "Error",
                          description: "API Key cannot be empty.",
                          variant: "destructive"
                        });
                        return;
                      }
                      if (tempModel === "custom" && !finalModel) {
                        toast({
                          title: "Error",
                          description: "Please specify a custom model identifier.",
                          variant: "destructive"
                        });
                        return;
                      }
                      onUpdateSettings(tempApiKey.trim(), finalModel);
                      setIsSettingsOpen(false);
                      toast({
                        title: "Settings Saved",
                        description: "Your AI chatbot configuration has been updated.",
                      });
                    }}
                  >
                    Save Changes
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Link 
              to="/" 
              className="text-osc-blue dark:text-blue-400 hover:text-osc-blue/80 text-sm font-bold shrink-0"
            >
              Back to Website
            </Link>
          </div>
        </div>
      </div>
      
      <div className="flex-grow overflow-y-auto p-6 space-y-5">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={cn(
              "flex items-start gap-3",
              msg.type === 'user' ? "justify-end" : "justify-start"
            )}
          >
            {msg.type === 'ai' && (
              <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-2.5 rounded-full text-osc-blue shrink-0 shadow-sm">
                <Bot size={20} />
              </div>
            )}
            <div
              className={cn(
                "p-4 rounded-[20px] max-w-[75%] shadow-sm text-sm leading-relaxed",
                msg.type === 'user' 
                  ? "bg-gradient-to-r from-osc-blue to-osc-cyan text-white rounded-tr-none shadow-blue-500/5 font-medium" 
                  : "bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-white/40 dark:border-gray-700/20 text-osc-slate dark:text-gray-200 rounded-tl-none"
              )}
            >
              {msg.type === 'ai' ? renderAIContent(msg.content) : msg.content}
            </div>
            {msg.type === 'user' && (
              <div className="bg-gradient-to-tr from-gray-200 to-gray-300 p-2.5 rounded-full text-gray-700 shrink-0 shadow-sm">
                <User size={20} />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-2.5 rounded-full text-osc-blue shrink-0 shadow-sm">
              <Bot size={20} />
            </div>
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-white/40 dark:border-gray-700/20 p-4 rounded-[20px] rounded-tl-none flex items-center gap-2.5 text-sm text-gray-500 dark:text-gray-400">
              <Loader2 size={16} className="animate-spin text-osc-blue" />
              <span className="font-medium">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="border-t border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/70 backdrop-blur-md p-4">
        <form onSubmit={handleSendQuestion} className="flex gap-2.5 max-w-5xl mx-auto">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Type your message..."
            className="flex-grow px-4 py-3.5 rounded-[16px] border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 text-sm"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!question.trim() || isLoading}
            className="btn-primary rounded-[16px] p-3.5 flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-all disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
            <span className="sr-only">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
