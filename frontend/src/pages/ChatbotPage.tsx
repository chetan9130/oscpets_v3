
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import TopicSelection from '@/components/chatbot/TopicSelection';
import ChatInterface from '@/components/chatbot/ChatInterface';
import { toast } from "@/hooks/use-toast";
import Header from "@/components/Header";``

// Default model and API key loaded from environment variables
const DEFAULT_MODEL = (import.meta.env.VITE_OPENROUTER_MODEL as string) || "google/gemma-2-9b-it:free";
const DEFAULT_API_KEY = (import.meta.env.VITE_OPENROUTER_API_KEY as string) || "";

const ChatbotPage = () => {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem("oscpets_api_key") || DEFAULT_API_KEY;
  });
  const [model, setModel] = useState(() => {
    const saved = localStorage.getItem("oscpets_model");
    if (saved === "qwen/qwen-2.5-72b-instruct:free") {
      localStorage.setItem("oscpets_model", DEFAULT_MODEL);
      return DEFAULT_MODEL;
    }
    return saved || DEFAULT_MODEL;
  });

  const handleUpdateSettings = (newKey: string, newModel: string) => {
    setApiKey(newKey);
    setModel(newModel);
    localStorage.setItem("oscpets_api_key", newKey);
    localStorage.setItem("oscpets_model", newModel);
  };
  
  const handleSelectTopic = (topicId: string) => {
    setSelectedTopic(topicId);
    
    toast({
      title: "Topic Selected",
      description: `You can now chat about ${topicId === 'vet' ? 'veterinary questions' : topicId === 'nutrition' ? 'pet nutrition' : 'pet training'}.`,
    });
  };
  
  const handleBackToTopics = () => {
    setSelectedTopic(null);
  };
  
  return (
    <>
      <Helmet>
        <title>Chat with OSCPETS AI | OSCPETS</title>
      </Helmet>
      
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        {!selectedTopic && (
          <>
            <Header />
            <div className="pt-28"></div>
          </>
        )}
        {selectedTopic ? (
          <ChatInterface 
            topicId={selectedTopic} 
            onBackToTopics={handleBackToTopics} 
            apiKey={apiKey}
            model={model}
            onUpdateSettings={handleUpdateSettings}
          />
        ) : (
          <TopicSelection onSelectTopic={handleSelectTopic} />
        )}
      </div>
    </>
  );
};

export default ChatbotPage;
