
import { useAIRecommendations } from "./useAIRecommendations";
import { useConversation } from "./useConversation";
import { ConversationItem } from "../types";

export const useAIChat = (
  eventSimulationId: string | null,
  eventData: any,
  aiLoading: boolean,
  setAiLoading: (value: boolean) => void,
  isStreaming: boolean,
  setIsStreaming: (value: boolean) => void,
  streamingText: string,
  setStreamingText: (value: string) => void,
  setAIResponse: (value: string | null) => void,
  conversationHistory: ConversationItem[],
  setConversationHistory: (value: ConversationItem[] | ((prev: ConversationItem[]) => ConversationItem[])) => void,
  loadConversationHistory: () => Promise<ConversationItem[] | null>
) => {
  // Use the recommendations hook for AI recommendations
  const recommendationsHook = useAIRecommendations({
    eventSimulationId,
    eventData,
    setAIResponse,
    setConversationHistory
  });
  
  // Use the conversation hook for chat functionality
  const conversationHook = useConversation({
    eventSimulationId,
    loadConversationHistory
  });

  // Get the methods we need from the hooks
  const { getAIRecommendations } = recommendationsHook;
  const { sendNewMessage } = conversationHook;

  return {
    getAIRecommendations,
    sendNewMessage
  };
};
