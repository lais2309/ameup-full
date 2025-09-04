import { supabase } from "@/integrations/supabase/client";
import { EventData, ConversationItem } from "../types";
import { getSessionId } from "@/utils/sessionStorage";
import { normalizeDate } from "@/utils/dateUtils";

export const fetchCEPInfo = async (cep: string) => {
  try {
    console.log("Fetching CEP info for:", cep);
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await response.json();
    
    if (!data.erro) {
      console.log("CEP data received:", data);
      return {
        neighborhood: data.bairro,
        logradouro: data.logradouro,
        city: data.localidade,
        state: data.uf
      };
    }
    console.log("Invalid CEP format received");
    return null;
  } catch (error) {
    console.error("Error fetching CEP info:", error);
    return null;
  }
};

export const saveEventSimulation = async (eventData: EventData, userId: string | undefined, sessionId?: string, existingSimulationId?: string): Promise<string | null> => {
  try {
    console.log("Starting saveEventSimulation - userId:", userId, "sessionId:", sessionId);
    
    // Get current session to ensure we have the latest auth state
    const { data: { session } } = await supabase.auth.getSession();
    const currentUserId = session?.user?.id;
    
    console.log("Current session userId:", currentUserId, "Passed userId:", userId);
    
    // Use the most reliable userId
    const finalUserId = currentUserId || userId;
    
    // Calculate total from selected suppliers
    const calculateTotal = () => {
      if (!eventData.selectedSuppliers) return eventData.calculatedTotal || 0;
      
      let total = 0;
      Object.values(eventData.selectedSuppliers).forEach((categoryItems: any) => {
        if (Array.isArray(categoryItems)) {
          categoryItems.forEach((item: any) => {
            total += item.totalPrice || 0;
          });
        } else if (categoryItems.totalPrice) {
          total += categoryItems.totalPrice;
        }
      });
      return total;
    };

    // Get user email if authenticated
    const contactEmail = finalUserId && eventData.contactEmail ? eventData.contactEmail : null;

    // Create session info for anonymous users or enhanced session tracking
    const sid = sessionId || getSessionId() || `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const sessionInfo = !finalUserId ? {
      sessionId: sid,           // must match RLS policy key
      session_id: sid,          // keep for backward compatibility
      created_at: new Date().toISOString(),
      browser_fingerprint: typeof navigator !== 'undefined' && navigator.userAgent ? 
        btoa(navigator.userAgent).substring(0, 50) : null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null
    } : null;

    // Process date using the utility function to ensure consistent YYYY-MM-DD format
    const processedDate = normalizeDate(eventData.date);

    // Base event simulation data
    const eventSimulationData: any = {
      guests: typeof eventData.guests === 'string' ? parseInt(eventData.guests) : eventData.guests,
      budget: typeof eventData.budget === 'string' ? parseFloat(eventData.budget) : eventData.budget,
      event_date: processedDate, // Use normalized date
      cep: eventData.cep || eventData.location?.cep,
      contact_email: contactEmail,
      selected_suppliers: eventData.selectedSuppliers || {},
      selected_categories: eventData.selectedCategories || null,
      calculated_total: calculateTotal(),
      session_info: sessionInfo,
      payment_status: 'pending',
      status: 'draft',
    };

    // Only add user_id and audit fields for authenticated users
    if (finalUserId) {
      eventSimulationData.user_id = finalUserId;
      eventSimulationData.created_by = finalUserId;
      eventSimulationData.updated_by = finalUserId;
      console.log("Adding user fields for authenticated user:", finalUserId);
    } else {
      console.log("Creating anonymous simulation with session info");
    }
    
    // If updating existing simulation
    if (existingSimulationId) {
      console.log("Updating existing simulation:", existingSimulationId);
      
      const updateData: any = {
        guests: typeof eventData.guests === 'string' ? parseInt(eventData.guests) : eventData.guests,
        budget: typeof eventData.budget === 'string' ? parseFloat(eventData.budget) : eventData.budget,
        event_date: processedDate, // Use processed date without timezone
        cep: eventData.cep || eventData.location?.cep,
        selected_suppliers: eventData.selectedSuppliers || {},
        calculated_total: calculateTotal(),
        updated_by: finalUserId || null,
        updated_at: new Date().toISOString(),
        session_info: sessionInfo
      };

      const { error } = await supabase
        .from('event_simulations')
        .update(updateData)
        .eq('id', existingSimulationId);

      if (error) {
        console.error("Error updating simulation:", error);
        throw new Error(`Erro ao atualizar simulação: ${error.message}`);
      }

      console.log("Simulation updated successfully:", existingSimulationId);
      return existingSimulationId;
    }
    
    console.log("Saving event simulation data:", eventSimulationData);
    
    // First attempt to save
    let { data: eventSimulation, error: eventError } = await supabase
      .from('event_simulations')
      .insert(eventSimulationData)
      .select('id')
      .single();

    // If we get an RLS error and we thought we were authenticated, try as anonymous
    if (eventError?.code === '42501' && finalUserId) {
      console.log("RLS error with authenticated user, retrying as anonymous");
      
      // Remove user-related fields and try again
      const anonymousData = { ...eventSimulationData };
      delete anonymousData.user_id;
      delete anonymousData.created_by;
      delete anonymousData.updated_by;
      
      // Ensure session info is present for anonymous users
      anonymousData.session_info = {
        session_id: sessionId || `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        created_at: new Date().toISOString(),
        browser_fingerprint: typeof navigator !== 'undefined' && navigator.userAgent ? 
          btoa(navigator.userAgent).substring(0, 50) : null,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
        fallback_from_auth_error: true
      };
      
      console.log("Retrying with anonymous data:", anonymousData);
      
      const result = await supabase
        .from('event_simulations')
        .insert(anonymousData)
        .select('id')
        .single();
        
      eventSimulation = result.data;
      eventError = result.error;
    }

    if (eventError) {
      console.error("Error saving event simulation:", eventError);
      
      // Provide more specific error messages
      if (eventError.code === '42501') {
        throw new Error("Erro de permissão ao salvar simulação. Tente fazer login novamente.");
      } else if (eventError.code === '23505') {
        throw new Error("Simulação já existe com esses dados.");
      } else {
        throw new Error(`Erro ao salvar os dados do evento: ${eventError.message}`);
      }
    }

    if (!eventSimulation) {
      console.error("No event simulation id returned");
      throw new Error("Erro ao salvar os dados do evento - nenhum ID retornado");
    }

    const simulationId = eventSimulation.id;
    console.log("Event simulation saved successfully with ID:", simulationId);

    return simulationId;
  } catch (error) {
    console.error("Error in saveEventSimulation:", error);
    
    // Re-throw known errors, wrap unknown ones
    if (error instanceof Error && error.message.includes("Erro")) {
      throw error;
    }
    
    throw new Error("Erro inesperado ao salvar simulação");
  }
};

export const validateSimulationAccess = async (simulationId: string, userId?: string, sessionId?: string): Promise<boolean> => {
  try {
    console.log("Validating access - simulationId:", simulationId, "userId:", userId, "sessionId:", sessionId);
    
    // Get current session to ensure we have the latest auth state
    const { data: { session } } = await supabase.auth.getSession();
    const currentUserId = session?.user?.id;
    
    // Use the most reliable userId
    const finalUserId = currentUserId || userId;
    
    const { data, error } = await supabase
      .from('event_simulations')
      .select('user_id, session_info')
      .eq('id', simulationId)
      .maybeSingle(); // Use maybeSingle to avoid errors when no data found

    if (error) {
      console.error('Error validating simulation access:', error);
      return false;
    }

    if (!data) {
      console.log('Simulation not found:', simulationId);
      return false;
    }

    console.log('Simulation data:', data);

    // If simulation has user_id, only that user can access
    if (data.user_id) {
      const hasAccess = data.user_id === finalUserId;
      console.log('User-owned simulation access:', hasAccess);
      return hasAccess;
    }

    // For anonymous simulations, allow access
    // In the future, we could validate session_info here for better security
    console.log('Anonymous simulation - allowing access');
    return true;
  } catch (error) {
    console.error('Error in validateSimulationAccess:', error);
    return false;
  }
};

export const fetchConversationHistory = async (simulationId: string): Promise<ConversationItem[]> => {
  console.log("Fetching conversation history for simulation:", simulationId);
  return [];
};

export const saveConversation = async (simulationId: string, userMessage: string, aiResponse: string): Promise<void> => {
  console.log("Saving conversation for simulation:", simulationId, "Message:", userMessage);
  return Promise.resolve();
};
