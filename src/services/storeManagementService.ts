import { supabase } from '@/integrations/supabase/client';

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

interface StoreManagementData {
  storeStatus: 'aberta' | 'fechada';
  availableEvents: number | null;
  specificDatesLimits: SpecificDateLimit[] | null;
  openingHours: {
    horarios_funcionamento: StoreHours[];
  } | null;
}

// Interface para os dados do Supabase
interface SupplierData {
  store_status: 'aberta' | 'fechada' | null;
  available_events: number | null;
  available_dates_events: SpecificDateLimit[] | null;
  opening_hours: {
    horarios_funcionamento: StoreHours[];
  } | null;
}

export const fetchStoreManagementData = async (userId: string): Promise<StoreManagementData | null> => {
  try {
    const { data: supplier, error } = await supabase
      .from('suppliers')
      .select('*')
      .eq('user_id', userId)
      .eq('is_approved', true)
      .maybeSingle();

    if (error) {
      console.error('Erro ao buscar dados da loja:', error);
      return null;
    }

    if (!supplier) {
      console.log('Fornecedor não encontrado para userId:', userId);
      return null;
    }

    console.log('Dados do fornecedor:', supplier);

    return {
      storeStatus: (supplier as any).store_status || 'fechada',
      availableEvents: (supplier as any).available_events || null,
      specificDatesLimits: (supplier as any).available_dates_events || null,
      openingHours: (supplier as any).opening_hours || null
    };
  } catch (error) {
    console.error('Erro ao buscar configurações da loja:', error);
    return null;
  }
};

export const updateStoreManagementData = async (
  userId: string, 
  data: {
    storeStatus: 'aberta' | 'fechada';
    availableEvents?: number | null;
    specificDatesLimits?: SpecificDateLimit[] | null;
    openingHours?: {
      horarios_funcionamento: StoreHours[];
    } | null;
  }
): Promise<boolean> => {
  try {
    const updateData: any = {
      store_status: data.storeStatus,
    };

    if (data.availableEvents !== undefined) {
      updateData.available_events = data.availableEvents;
    }

    if (data.specificDatesLimits !== undefined) {
      updateData.available_dates_events = data.specificDatesLimits;
    }

    if (data.openingHours !== undefined) {
      updateData.opening_hours = data.openingHours;
    }

    const { error } = await supabase
      .from('suppliers')
      .update(updateData)
      .eq('user_id', userId);

    if (error) {
      console.error('Erro ao atualizar dados da loja:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erro ao salvar configurações da loja:', error);
    return false;
  }
};

export const getDefaultStoreHours = (): StoreHours[] => [
  { dia: "Segunda-feira", abertura: "08:00", fechamento: "18:00", isOpen: true },
  { dia: "Terça-feira", abertura: "08:00", fechamento: "18:00", isOpen: true },
  { dia: "Quarta-feira", abertura: "08:00", fechamento: "18:00", isOpen: true },
  { dia: "Quinta-feira", abertura: "08:00", fechamento: "18:00", isOpen: true },
  { dia: "Sexta-feira", abertura: "08:00", fechamento: "18:00", isOpen: true },
  { dia: "Sábado", abertura: "09:00", fechamento: "13:00", isOpen: true },
  { dia: "Domingo", abertura: null, fechamento: null, isOpen: false }
];