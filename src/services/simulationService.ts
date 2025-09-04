import { supabase } from "@/integrations/supabase/client";
import { saveEventSimulation } from "@/components/event-simulator/utils/apiService";
import { getSessionId } from "@/utils/sessionStorage";

export interface SimulationData {
  guests: string | number;
  budget: string | number;
  eventDate: string;
  cep: string;
  selectedCategories: string[];
  selectedSuppliers: any;
  selectedDisposableProducts?: any[];
  selectedDecorationItems?: any[];
  selectedSweetsItems?: any[];
  selectedCakeItems?: any[];
}

// Helper function to find existing simulation
const findExistingSimulation = async (sessionId: string, userId?: string): Promise<string | null> => {
  try {
    let query = supabase
      .from("event_simulations")
      .select("id")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1);

    if (userId) {
      query = query.eq("user_id", userId);
    } else {
      query = query
        .is("user_id", null)
        .filter("session_info->>session_id", "eq", sessionId);
    }

    const { data, error } = await query.maybeSingle();
    
    if (error) {
      console.error("Error finding existing simulation:", error);
      return null;
    }

    return data?.id || null;
  } catch (error) {
    console.error("Error finding existing simulation:", error);
    return null;
  }
};

export const saveSimulationForPayment = async (simulationData: SimulationData, userId?: string): Promise<string | null> => {
  try {
    const sessionId = userId ? undefined : getSessionId();
    
    // Convert eventDate from timestamp to date (YYYY-MM-DD format)
    const eventDate = new Date(simulationData.eventDate);
    const dateString = eventDate.toISOString().split('T')[0]; // Extract YYYY-MM-DD
    
    console.log("Converting date:", simulationData.eventDate, "to:", dateString);

    // Try to find existing simulation first
    let existingSimulationId: string | null = null;
    if (sessionId || userId) {
      existingSimulationId = await findExistingSimulation(sessionId!, userId);
      console.log("Found existing simulation:", existingSimulationId);
    }
    
    const eventData = {
      guests: typeof simulationData.guests === 'number' ? simulationData.guests.toString() : simulationData.guests,
      budget: typeof simulationData.budget === 'number' ? simulationData.budget.toString() : simulationData.budget,
      date: dateString,
      eventType: 'festa',
      selectedCategories: simulationData.selectedCategories,
      selectedSuppliers: simulationData.selectedSuppliers,
      location: {
        city: 'São Paulo',
        state: 'SP',
        cep: simulationData.cep
      },
      // Add CEP at root level for compatibility
      cep: simulationData.cep
    };
    
    console.log("Calling saveEventSimulation with:", eventData);
    
    if (existingSimulationId) {
      // Update existing simulation with "simulacao" status
      const { error } = await supabase
        .from('event_simulations')
        .update({
          guests: parseInt(eventData.guests) || 20,
          budget: parseInt(eventData.budget) || 2000,
          event_date: dateString,
          cep: simulationData.cep,
          selected_suppliers: simulationData.selectedSuppliers,
          status: 'simulacao',
          payment_status: 'pending',
          updated_by: userId || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSimulationId);

      if (error) {
        console.error('Error updating existing simulation:', error);
        // Fallback to creating new simulation
        const simulationId = await saveEventSimulation(eventData, userId, sessionId);
        return simulationId;
      }

      console.log("Updated existing simulation for payment:", existingSimulationId);
      return existingSimulationId;
    } else {
      // Create new simulation
      const simulationId = await saveEventSimulation(eventData, userId, sessionId);
      return simulationId;
    }
  } catch (error) {
    console.error('Error saving simulation for payment:', error);
    return null;
  }
};

export const linkAnonymousSimulationToUser = async (sessionId: string, userId: string): Promise<boolean> => {
  try {
    const sessionInfo = {
      session_id: sessionId,
      linked_at: new Date().toISOString(),
      linked_from: 'payment_flow'
    };

    const { error } = await supabase
      .from('event_simulations')
      .update({ 
        user_id: userId,
        session_info: sessionInfo,
        payment_status: 'authenticated',
        updated_by: userId,
        updated_at: new Date().toISOString()
      })
      .is('user_id', null)
      .filter('session_info->>session_id', 'eq', sessionId);

    if (error) {
      console.error('Error linking anonymous simulation to user:', error);
      return false;
    }
    
    console.log('Anonymous simulation linked to user successfully');
    return true;
  } catch (error) {
    console.error('Error linking anonymous simulation to user:', error);
    return false;
  }
};

export const canAccessPayment = async (simulationId: string, userId?: string, sessionId?: string): Promise<boolean> => {
  try {
    let query = supabase
      .from('event_simulations')
      .select('user_id, session_info')
      .eq('id', simulationId)
      .eq('is_active', true);

    const { data, error } = await query.maybeSingle();

    if (error || !data) {
      console.error('Error checking payment access:', error);
      return false;
    }

    // Se a simulação pertence ao usuário logado
    if (userId && data.user_id === userId) {
      return true;
    }

    // Se é uma simulação anônima e o session_id confere
    if (!data.user_id && sessionId && data.session_info) {
      const sessionInfo = data.session_info as any;
      if (sessionInfo.session_id === sessionId) {
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error('Error checking payment access:', error);
    return false;
  }
};

export const initializePayment = async (simulationId: string, userId?: string): Promise<{
  success: boolean;
  paymentSessionId?: string;
  simulationData?: any;
  error?: string;
}> => {
  try {
    // Buscar dados da simulação
    const { data: simulation, error: simError } = await supabase
      .from('event_simulations')
      .select('*')
      .eq('id', simulationId)
      .eq('is_active', true)
      .maybeSingle();

    if (simError || !simulation) {
      return { success: false, error: 'Simulação não encontrada' };
    }

    // Verificar se usuário tem acesso
    const sessionInfo = simulation.session_info as any;
    const hasAccess = await canAccessPayment(simulationId, userId, sessionInfo?.session_id);
    if (!hasAccess) {
      return { success: false, error: 'Acesso negado à simulação' };
    }

    // Atualizar status da simulação para processing
    await supabase
      .from('event_simulations')
      .update({ 
        payment_status: 'processing',
        updated_at: new Date().toISOString()
      })
      .eq('id', simulationId);

    return {
      success: true,
      simulationData: simulation
    };
  } catch (error) {
    console.error('Error initializing payment:', error);
    return { success: false, error: 'Erro interno do servidor' };
  }
};

export const getUserActiveSimulations = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('event_simulations')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting user simulations:', error);
    return [];
  }
};

export const linkSessionToUser = async (sessionId: string, userId: string) => {
  try {
    const sessionInfo = {
      session_id: sessionId,
      linked_at: new Date().toISOString(),
      linked_from: 'user_login'
    };

    const { error } = await supabase
      .from('event_simulations')
      .update({ 
        user_id: userId,
        session_info: sessionInfo,
        updated_by: userId,
        updated_at: new Date().toISOString()
      })
      .is('user_id', null)
      .filter('session_info->>session_id', 'eq', sessionId);

    if (error) throw error;
    console.log('Session linked to user successfully');
  } catch (error) {
    console.error('Error linking session to user:', error);
  }
};

export const linkAnonymousSimulationByIdToUser = async (simulationId: string, userId: string): Promise<boolean> => {
  try {
    console.log('🔗 Starting linkAnonymousSimulationByIdToUser', { simulationId, userId });
    
    // Verificar a sessão atual do Supabase
    const { data: sessionData } = await supabase.auth.getSession();
    console.log('Current session in linking function:', { 
      hasSession: !!sessionData.session, 
      sessionUserId: sessionData.session?.user?.id,
      targetUserId: userId,
      sessionMatches: sessionData.session?.user?.id === userId
    });
    
    // Verificar se a simulação existe e é anônima
    const { data: existingSimulation, error: fetchError } = await supabase
      .from('event_simulations')
      .select('id, user_id, session_info')
      .eq('id', simulationId)
      .single();
    
    if (fetchError) {
      console.error('❌ Error fetching simulation:', fetchError);
      return false;
    }
    
    console.log('📋 Existing simulation:', existingSimulation);
    
    if (existingSimulation.user_id !== null) {
      console.log('⚠️ Simulation already has a user_id:', existingSimulation.user_id);
      return true; // Já está vinculada
    }

    const sessionInfo = {
      linked_at: new Date().toISOString(),
      linked_from: 'infos_festa_page'
    };

    const { data: updateResult, error } = await supabase
      .from('event_simulations')
      .update({ 
        user_id: userId,
        session_info: sessionInfo,
        updated_by: userId,
        updated_at: new Date().toISOString()
      })
      .eq('id', simulationId)
      .is('user_id', null)
      .select();

    if (error) {
      console.error('❌ Error linking anonymous simulation by ID to user:', error);
      return false;
    }
    
    console.log('✅ Anonymous simulation linked to user successfully via ID:', updateResult);
    return true;
  } catch (error) {
    console.error('❌ Error linking anonymous simulation by ID to user:', error);
    return false;
  }
};