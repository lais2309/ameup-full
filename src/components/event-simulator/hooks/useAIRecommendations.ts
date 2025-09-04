
import { useState } from "react";
import { toast } from "sonner";
import { useStreamProcessing } from "./useStreamProcessing";
import { ConversationItem } from "../types";
import { fetchConversationHistory } from "../utils/apiService";

export interface AIRecommendationsOptions {
  eventSimulationId: string | null;
  eventData: any;
  setAIResponse: (value: string | null) => void;
  setConversationHistory: (value: ConversationItem[] | ((prev: ConversationItem[]) => ConversationItem[])) => void;
}

export const useAIRecommendations = (options: AIRecommendationsOptions) => {
  const { eventSimulationId, eventData, setAIResponse, setConversationHistory } = options;
  const [aiLoading, setAiLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  
  const { processEventStream } = useStreamProcessing({
    setIsStreaming,
    setStreamingText,
    onComplete: (response) => {
      if (response) {
        setAIResponse(response);
      }
    }
  });

  const loadConversationHistory = async (simId: string): Promise<ConversationItem[]> => {
    try {
      const data = await fetchConversationHistory(simId);
      if (data && data.length > 0) {
        setConversationHistory(data);
        return data;
      }
      return [];
    } catch (error) {
      console.error("Error loading conversation history:", error);
      return [];
    }
  };
  
  const getAIRecommendations = async (): Promise<void> => {
    setAiLoading(true);
    const id = eventSimulationId;
    
    if (!id) {
      toast.error("Por favor, complete a simulação do evento primeiro para gerar recomendações.");
      setAiLoading(false);
      return;
    }
    
    try {
      console.log("Fetching AI recommendations for event:", id);
      
      // Request with streaming
      const controller = new AbortController();
      const response = await fetch("https://dfhnhgcouieevvnewott.functions.supabase.co/ai-event-assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "text/event-stream"
        },
        body: JSON.stringify({ 
          eventData,
          eventSimulationId: id,
          isStreaming: true
        }),
        signal: controller.signal
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Erro ao comunicar com a API");
      }
      
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Falha ao iniciar streaming");
      }
      
      await processEventStream(reader, controller);
      
      // Refresh conversation history
      if (id) {
        await loadConversationHistory(id);
      }
    } catch (error: any) {
      console.error("Error getting AI recommendations:", error);
      setAIResponse("Desculpe, não consegui gerar recomendações no momento. Por favor, tente novamente mais tarde.");
      toast.error(`Erro: ${error.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  return {
    aiLoading,
    isStreaming,
    streamingText,
    setStreamingText,
    getAIRecommendations,
    loadConversationHistory
  };
};
