
import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";

interface MessageNotifications {
  unreadCount: number;
  hasUnreadMessages: boolean;
  loading: boolean;
}

export const useMessageNotifications = (eventId?: string, supplierId?: string): MessageNotifications => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    if (!user || !eventId) return;
    
    setLoading(true);
    try {
      let query = supabase
        .from('conversations')
        .select('client_unread_count')
        .eq('event_id', eventId)
        .eq('client_id', user.id)
        .eq('status', 'active');

      if (supplierId) {
        query = query.eq('supplier_id', supplierId);
      }

      const { data, error } = await query;

      if (error) throw error;

      const totalUnread = (data || []).reduce((sum, conv) => sum + (conv.client_unread_count || 0), 0);
      setUnreadCount(totalUnread);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    } finally {
      setLoading(false);
    }
  }, [user, eventId, supplierId]);

  useEffect(() => {
    if (user && eventId) {
      fetchUnreadCount();
    }
  }, [user, eventId, supplierId, fetchUnreadCount]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user || !eventId) return;

    const channel = supabase
      .channel(`conversations-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `event_id=eq.${eventId}`
        },
        () => {
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, eventId, supplierId, fetchUnreadCount]);

  // Memoize return object to prevent unnecessary re-renders
  const returnValue = useMemo(() => ({
    unreadCount,
    hasUnreadMessages: unreadCount > 0,
    loading
  }), [unreadCount, loading]);

  return returnValue;
};
