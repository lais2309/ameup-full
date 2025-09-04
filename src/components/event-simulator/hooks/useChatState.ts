
import { useState } from "react";
import { ConversationItem } from "../types";

interface UseChatStateOptions {
  chatVisible: boolean;
  setChatVisible: (value: boolean) => void;
}

export const useChatState = (options: UseChatStateOptions) => {
  const { chatVisible, setChatVisible } = options;
  
  // Chat related states
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAIResponse] = useState<string | null>(null);
  const [conversationHistory, setConversationHistory] = useState<ConversationItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  
  // Toggle chat visibility
  const toggleChat = () => {
    setChatVisible(!chatVisible);
  };
  
  // Function to load conversation history
  const loadConversationHistory = async () => {
    // Implementation will be empty for now, but provides the function that's expected
    console.log("Loading conversation history...");
  };
  
  return {
    chatVisible,
    setChatVisible,
    toggleChat,
    aiLoading,
    setAiLoading,
    aiResponse,
    setAIResponse,
    conversationHistory,
    setConversationHistory,
    newMessage,
    setNewMessage,
    streamingText,
    setStreamingText,
    isStreaming,
    setIsStreaming,
    loadConversationHistory
  };
};
