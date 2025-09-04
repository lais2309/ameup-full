
import { useState } from "react";
import { ConversationItem } from "../types";
import { toast } from "sonner";

interface UseConversationOptions {
  eventSimulationId: string | null;
  loadConversationHistory: (simulationId: string) => Promise<ConversationItem[] | null>;
}

export const useConversation = ({ eventSimulationId, loadConversationHistory }: UseConversationOptions) => {
  const [newMessage, setNewMessage] = useState("");
  const [conversationHistory, setConversationHistory] = useState<ConversationItem[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  
  // Send a new message and get AI response
  const sendNewMessage = async (messageText?: string): Promise<void> => {
    const message = messageText || newMessage;
    if (!message.trim()) return;
    
    try {
      setAiLoading(true);
      setIsStreaming(true);
      
      // Add user message to conversation immediately
      const newItem: ConversationItem = {
        user_message: message,
        ai_response: null
      };
      
      setConversationHistory(prev => [...prev, newItem]);
      setNewMessage("");
      
      // Simulate streaming response
      setStreamingText("Analisando sua mensagem...");
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate contextual response
      const response = generateContextualResponse(message);
      setStreamingText("");
      
      // Update conversation with AI response
      setConversationHistory(prev => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        updated[lastIndex] = {
          ...updated[lastIndex],
          ai_response: response
        };
        return updated;
      });
      
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Erro ao enviar mensagem");
      
      setConversationHistory(prev => {
        const updated = [...prev];
        const lastIndex = updated.length - 1;
        updated[lastIndex] = {
          ...updated[lastIndex],
          ai_response: "Desculpe, ocorreu um erro ao processar sua mensagem. Por favor, tente novamente."
        };
        return updated;
      });
    } finally {
      setAiLoading(false);
      setIsStreaming(false);
    }
  };
  
  // Generate contextual AI responses based on message content
  const generateContextualResponse = (message: string): string => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes("preço") || lowerMessage.includes("custo") || lowerMessage.includes("valor")) {
      return "Entendo sua preocupação com os preços! 💰\n\nNossa plataforma trabalha com fornecedores que oferecem diferentes faixas de preço. Os preços podem variar conforme:\n• Número de convidados\n• Tipo de evento\n• Região\n• Serviços inclusos\n\nQuer que eu ajuste as recomendações para uma faixa específica?";
    }
    
    if (lowerMessage.includes("data") || lowerMessage.includes("disponibilidade") || lowerMessage.includes("agenda")) {
      return "Sobre disponibilidade de datas: 📅\n\n**Dicas importantes:**\n• Reserve com 3-4 semanas de antecedência\n• Finais de semana são mais concorridos\n• Dezembro e junho têm alta demanda\n• Quartas e quintas costumam ter melhores preços\n\nQual data você está considerando? Posso verificar a disponibilidade específica!";
    }
    
    if (lowerMessage.includes("cardápio") || lowerMessage.includes("comida") || lowerMessage.includes("menu")) {
      return "Sobre nossos cardápios: 🍽️\n\nTemos várias opções disponíveis incluindo:\n• Comida brasileira tradicional\n• Opções vegetarianas e veganas\n• Pratos internacionais\n• Cardápios personalizados\n\nQue tipo de culinária mais te interessa?";
    }
    
    if (lowerMessage.includes("decoração") || lowerMessage.includes("enfeite") || lowerMessage.includes("tema")) {
      return "Sobre decoração e temas: 🎨\n\nNossos parceiros oferecem diversos serviços de decoração com temas personalizados para seu evento.\n\nTem algum tema em mente? Posso conectar você com decoradores especializados!";
    }
    
    if (lowerMessage.includes("obrigad") || lowerMessage.includes("agradeç")) {
      return "Fico muito feliz em ajudar! 😊\n\nEstamos aqui para tornar seu evento inesquecível. Nossa missão é conectar você aos melhores fornecedores da sua região com total transparência e qualidade garantida.\n\nPrecisa de mais alguma coisa? Estou aqui para ajudar!";
    }
    
    // Default response
    return "Obrigado por sua mensagem! 🤖\n\nEstou aqui para ajudar com qualquer dúvida sobre seu evento. Como posso ajudar melhor?";
  };
  
  return {
    newMessage,
    setNewMessage,
    conversationHistory,
    setConversationHistory,
    sendNewMessage,
    aiLoading,
    isStreaming,
    streamingText,
    loadConversation: async (): Promise<void> => {
      if (!eventSimulationId) {
        setConversationHistory([]);
        return;
      }
      
      try {
        const history = await loadConversationHistory(eventSimulationId);
        if (history && history.length > 0) {
          setConversationHistory(history);
        } else {
          setConversationHistory([]);
        }
      } catch (error) {
        console.error("Error loading conversation:", error);
        setConversationHistory([]);
      }
    }
  };
};
