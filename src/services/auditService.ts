import { supabase } from "@/integrations/supabase/client";

export interface AuditLogEntry {
  id?: string;
  table_name: string;
  record_id: string;
  action: string;
  old_values?: any;
  new_values?: any;
  changed_fields?: string[];
  performed_by?: string;
  performed_at?: string;
  session_info?: any;
  ip_address?: any;
  user_agent?: string;
  context?: any;
}

export class AuditService {
  /**
   * Registra uma ação manual no log de auditoria
   */
  static async logManualAction(entry: Omit<AuditLogEntry, 'id' | 'performed_at'>): Promise<void> {
    try {
      // Verificar se o usuário está autenticado antes de tentar inserir
      if (!entry.performed_by) {
        console.warn('Tentativa de inserir log de auditoria sem usuário autenticado');
        return;
      }

      const { error } = await supabase
        .from('audit_logs')
        .insert({
          ...entry,
          performed_at: new Date().toISOString(),
        });

      if (error) {
        console.error('Erro ao registrar log de auditoria:', error);
        // Não re-throw o erro para não quebrar o fluxo principal
      }
    } catch (error) {
      console.error('Erro ao registrar log de auditoria:', error);
      // Não re-throw o erro para não quebrar o fluxo principal
    }
  }

  /**
   * Busca logs de auditoria para um registro específico
   */
  static async getRecordHistory(tableName: string, recordId: string): Promise<AuditLogEntry[]> {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select(`
          *,
          profiles!audit_logs_performed_by_fkey(full_name, email)
        `)
        .eq('table_name', tableName)
        .eq('record_id', recordId)
        .order('performed_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar histórico:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
      return [];
    }
  }

  /**
   * Busca logs de auditoria por usuário
   */
  static async getUserActivity(userId: string, limit: number = 50): Promise<AuditLogEntry[]> {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('performed_by', userId)
        .order('performed_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Erro ao buscar atividade do usuário:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Erro ao buscar atividade do usuário:', error);
      return [];
    }
  }

  /**
   * Busca logs de auditoria por tabela
   */
  static async getTableActivity(tableName: string, limit: number = 100): Promise<AuditLogEntry[]> {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select(`
          *,
          profiles!audit_logs_performed_by_fkey(full_name, email)
        `)
        .eq('table_name', tableName)
        .order('performed_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Erro ao buscar atividade da tabela:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Erro ao buscar atividade da tabela:', error);
      return [];
    }
  }

  /**
   * Soft delete para suppliers
   */
  static async softDeleteSupplier(recordId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({
          is_active: false,
          deleted_at: new Date().toISOString(),
          deleted_by: userId,
          updated_by: userId,
        })
        .eq('id', recordId);

      if (error) {
        console.error('Erro ao fazer soft delete:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Erro ao fazer soft delete:', error);
      return false;
    }
  }

  /**
   * Restaura um supplier soft deleted
   */
  static async restoreSupplier(recordId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({
          is_active: true,
          deleted_at: null,
          deleted_by: null,
          updated_by: userId,
        })
        .eq('id', recordId);

      if (error) {
        console.error('Erro ao restaurar registro:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Erro ao restaurar registro:', error);
      return false;
    }
  }
}