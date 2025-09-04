import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { fetchStoreManagementData, updateStoreManagementData, getDefaultStoreHours } from '@/services/storeManagementService';
import { toast } from 'sonner';

interface StoreHours {
  dia: string;
  abertura: string | null;
  fechamento: string | null;
  isOpen: boolean;
}

interface SpecificDateLimit {
  date: string;
  available_events: number;
}

interface StoreManagementState {
  storeStatus: 'aberta' | 'fechada';
  availableEvents: number;
  specificDatesLimits: SpecificDateLimit[];
  openingHours: StoreHours[];
  isLoading: boolean;
  error: string | null;
}

export const useStoreManagement = () => {
  const { user } = useAuth();
  const [state, setState] = useState<StoreManagementState>({
    storeStatus: 'fechada',
    availableEvents: 5,
    specificDatesLimits: [],
    openingHours: getDefaultStoreHours(),
    isLoading: true,
    error: null
  });

  useEffect(() => {
    if (!user) {
      setState(prev => ({ ...prev, isLoading: false }));
      return;
    }

    const loadStoreData = async () => {
      try {
        setState(prev => ({ ...prev, isLoading: true, error: null }));
        
        const data = await fetchStoreManagementData(user.id);
        
        if (data) {
          setState(prev => ({
            ...prev,
            storeStatus: data.storeStatus,
            availableEvents: data.availableEvents !== null ? data.availableEvents : 5,
            specificDatesLimits: data.specificDatesLimits || [],
            openingHours: data.openingHours?.horarios_funcionamento || getDefaultStoreHours(),
            isLoading: false
          }));
        } else {
          setState(prev => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error('Erro ao carregar dados da loja:', error);
        setState(prev => ({ 
          ...prev, 
          error: 'Erro ao carregar configurações da loja',
          isLoading: false 
        }));
      }
    };

    loadStoreData();
  }, [user]);

  const updateStoreStatus = (status: 'aberta' | 'fechada') => {
    setState(prev => ({ ...prev, storeStatus: status }));
  };

  const updateAvailableEvents = (events: number) => {
    setState(prev => ({ ...prev, availableEvents: events }));
  };

  const addSpecificDate = (date: string, limit: number) => {
    setState(prev => ({
      ...prev,
      specificDatesLimits: [
        ...prev.specificDatesLimits,
        { date, available_events: limit }
      ]
    }));
  };

  const removeSpecificDate = (date: string) => {
    setState(prev => ({
      ...prev,
      specificDatesLimits: prev.specificDatesLimits.filter(item => item.date !== date)
    }));
  };

  const updateSpecificDateLimit = (date: string, limit: number) => {
    setState(prev => ({
      ...prev,
      specificDatesLimits: prev.specificDatesLimits.map(item =>
        item.date === date ? { ...item, available_events: limit } : item
      )
    }));
  };

  const updateOpeningHours = (hours: StoreHours[]) => {
    setState(prev => ({ ...prev, openingHours: hours }));
  };

  const saveSettings = async (): Promise<boolean> => {
    if (!user) {
      toast.error('Usuário não autenticado');
      return false;
    }

    try {
      const success = await updateStoreManagementData(user.id, {
        storeStatus: state.storeStatus,
        availableEvents: state.availableEvents,
        specificDatesLimits: state.specificDatesLimits.length > 0 ? state.specificDatesLimits : null,
        openingHours: {
          horarios_funcionamento: state.openingHours
        }
      });

      if (success) {
        toast.success('Configurações salvas com sucesso!');
        return true;
      } else {
        toast.error('Erro ao salvar configurações');
        return false;
      }
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast.error('Erro inesperado ao salvar configurações');
      return false;
    }
  };

  return {
    ...state,
    updateStoreStatus,
    updateAvailableEvents,
    addSpecificDate,
    removeSpecificDate,
    updateSpecificDateLimit,
    updateOpeningHours,
    saveSettings
  };
};