
import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export interface Conversation {
  id: string;
  event_id: string;
  supplier_id: string;
  client_id: string;
  created_at: string;
  updated_at: string;
  last_message_at: string | null;
  client_unread_count: number;
  supplier_unread_count: number;
  status: 'active' | 'archived';
  // Joined data
  supplier_name?: string;
  supplier_logo?: string;
  event_code?: string;
  event_date?: string;
  client_name?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_type: 'client' | 'supplier';
  content: string;
  message_type: 'text' | 'image' | 'file';
  created_at: string;
  is_read: boolean;
  metadata: any;
}

export const useConversations = (eventId?: string, supplierId?: string) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  // OPTIMIZED: Load conversations using database function
  const loadConversations = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_conversation_metrics', {
        user_uuid: user.id
      });

      if (error) throw error;

      let formattedConversations: Conversation[] = (data || []).map((conv: any) => ({
        id: conv.conversation_id,
        event_id: conv.event_id,
        supplier_id: conv.supplier_id,
        client_id: conv.client_id,
        created_at: conv.created_at,
        updated_at: conv.updated_at,
        last_message_at: conv.last_message_at,
        client_unread_count: conv.client_unread_count || 0,
        supplier_unread_count: conv.supplier_unread_count || 0,
        status: conv.status as 'active' | 'archived',
        supplier_name: conv.supplier_name,
        supplier_logo: conv.supplier_logo,
        event_code: conv.event_code,
        event_date: conv.event_date,
        client_name: conv.client_name,
      }));

      // Apply additional filters if provided
      if (eventId) {
        formattedConversations = formattedConversations.filter(conv => conv.event_id === eventId);
      }

      if (supplierId) {
        formattedConversations = formattedConversations.filter(conv => conv.supplier_id === supplierId);
      }

      setConversations(formattedConversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
      toast.error('Erro ao carregar conversas');
    } finally {
      setLoading(false);
    }
  }, [user, eventId, supplierId]);

  // Load messages for a conversation
  const loadMessages = useCallback(async (conversationId: string) => {
    if (!conversationId) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      const formattedMessages: Message[] = (data || []).map(msg => ({
        ...msg,
        sender_type: msg.sender_type as 'client' | 'supplier',
        message_type: msg.message_type as 'text' | 'image' | 'file',
      }));

      setMessages(formattedMessages);

      // Mark messages as read
      await markMessagesAsRead(conversationId);
    } catch (error) {
      console.error('Error loading messages:', error);
      toast.error('Erro ao carregar mensagens');
    }
  }, []);

  // Send message
  const sendMessage = useCallback(async (
    conversationId: string, 
    content: string, 
    senderType: 'client' | 'supplier',
    messageType: 'text' | 'image' | 'file' = 'text',
    metadata?: any
  ) => {
    if (!user || (!content.trim() && messageType === 'text')) return;

    setSending(true);
    try {
      // Generate temporary ID for immediate feedback
      const tempId = `temp-${Date.now()}`;
      const tempMessage: Message = {
        id: tempId,
        conversation_id: conversationId,
        sender_id: user.id,
        sender_type: senderType,
        content: content.trim(),
        message_type: messageType,
        created_at: new Date().toISOString(),
        is_read: true,
        metadata: metadata || {},
      };

      // Add message immediately to UI for instant feedback
      setMessages(prev => [...prev, tempMessage]);

      const { data, error } = await supabase
        .from('messages') 
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          sender_type: senderType,
          content: content.trim(),
          message_type: messageType,
          metadata: metadata || {},
        })
        .select()
        .single();

      if (error) throw error;

      // Replace temp message with real one
      if (data) {
        setMessages(prev => prev.map(msg => 
          msg.id === tempId 
            ? { ...data, sender_type: data.sender_type as 'client' | 'supplier', message_type: data.message_type as 'text' | 'image' | 'file' }
            : msg
        ));
      }

      // Update conversations list
      loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Erro ao enviar mensagem');
      // Remove temp message on error
      setMessages(prev => prev.filter(msg => !msg.id.startsWith('temp-')));
    } finally {
      setSending(false);
    }
  }, [user, loadConversations]);

  // Create or get conversation
  const createOrGetConversation = useCallback(async (eventId: string, supplierId: string, clientId: string) => {
    try {
      // Check if conversation exists
      const { data: existingConv, error: searchError } = await supabase
        .from('conversations')
        .select('id')
        .eq('event_id', eventId)
        .eq('supplier_id', supplierId)
        .eq('client_id', clientId)
        .single();

      if (existingConv) {
        return existingConv.id;
      }

      // Create new conversation
      const { data: newConv, error: createError } = await supabase
        .from('conversations')
        .insert({
          event_id: eventId,
          supplier_id: supplierId,
          client_id: clientId,
        })
        .select('id')
        .single();

      if (createError) throw createError;
      return newConv.id;
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Erro ao criar conversa');
      return null;
    }
  }, []);

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (conversationId: string) => {
    if (!user) return;

    try {
      // Determine if user is client or supplier
      const conversation = conversations.find(c => c.id === conversationId);
      if (!conversation) return;

      const isClient = conversation.client_id === user.id;
      const counterField = isClient ? 'client_unread_count' : 'supplier_unread_count';

      // Reset unread counter
      await supabase
        .from('conversations')
        .update({ [counterField]: 0 })
        .eq('id', conversationId);

      // Update local state
      setConversations(prev => prev.map(conv => 
        conv.id === conversationId 
          ? { ...conv, [counterField]: 0 }
          : conv
      ));
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, [user, conversations]);

  // Set up realtime subscriptions
  useEffect(() => {
    if (!user) return;

    const conversationsChannel = supabase
      .channel('conversations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations'
        },
        () => {
          loadConversations();
        }
      )
      .subscribe();

    const messagesChannel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          const newMessage = payload.new as Message;
          
          // Only add message if it doesn't already exist and isn't a temp message
          setMessages(prev => {
            const exists = prev.some(msg => msg.id === newMessage.id);
            const isTempMessage = prev.some(msg => 
              msg.id.startsWith('temp-') && 
              msg.content === newMessage.content &&
              msg.sender_id === newMessage.sender_id
            );
            
            if (exists || isTempMessage) return prev;
            
            // Type the message properly
            const typedMessage: Message = {
              ...newMessage,
              sender_type: newMessage.sender_type as 'client' | 'supplier',
              message_type: newMessage.message_type as 'text' | 'image' | 'file',
            };
            
            return [...prev, typedMessage];
          });
          
          // Refresh conversations to update last message and counters
          loadConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(conversationsChannel);
      supabase.removeChannel(messagesChannel);
    };
  }, [user]);

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user, eventId, supplierId, loadConversations]);

  // Memoize return object to prevent unnecessary re-renders
  const returnValue = useMemo(() => ({
    conversations,
    messages,
    loading,
    sending,
    loadMessages,
    sendMessage,
    createOrGetConversation,
    markMessagesAsRead,
  }), [conversations, messages, loading, sending, loadMessages, sendMessage, createOrGetConversation, markMessagesAsRead]);

  return returnValue;
};
