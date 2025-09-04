import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuditFields } from './useAuditFields';
import { AuditService } from '@/services/auditService';

export const useAuditableOperations = () => {
  const { user } = useAuth();
  const { getAuditFieldsForInsert, getAuditFieldsForUpdate } = useAuditFields();

  /**
   * Insere um registro com campos de auditoria automaticamente
   */
  const auditableInsert = async (
    tableName: string, 
    data: any, 
    context?: Record<string, any>
  ) => {
    const dataWithAudit = getAuditFieldsForInsert(data);
    
    const result = await (supabase as any)
      .from(tableName)
      .insert(dataWithAudit)
      .select()
      .single();

    // Log manual se necessário (apenas para usuários autenticados)
    if (result.data && context && user?.id) {
      try {
        await AuditService.logManualAction({
          table_name: tableName,
          record_id: result.data.id,
          action: 'INSERT',
          new_values: dataWithAudit,
          performed_by: user.id,
          context: {
            ...context,
            manual_log: true,
          },
        });
      } catch (error) {
        console.warn('Falha ao registrar log de auditoria:', error);
      }
    }

    return result;
  };

  /**
   * Atualiza um registro com campos de auditoria automaticamente
   */
  const auditableUpdate = async (
    tableName: string, 
    data: any, 
    id: string,
    context?: Record<string, any>
  ) => {
    const dataWithAudit = getAuditFieldsForUpdate(data);
    
    const result = await (supabase as any)
      .from(tableName)
      .update(dataWithAudit)
      .eq('id', id)
      .select()
      .single();

    // Log manual se necessário (apenas para usuários autenticados)
    if (result.data && context && user?.id) {
      try {
        await AuditService.logManualAction({
          table_name: tableName,
          record_id: id,
          action: 'UPDATE',
          new_values: dataWithAudit,
          performed_by: user.id,
          context: {
            ...context,
            manual_log: true,
          },
        });
      } catch (error) {
        console.warn('Falha ao registrar log de auditoria:', error);
      }
    }

    return result;
  };

  /**
   * Soft delete com auditoria
   */
  const auditableSoftDelete = async (
    tableName: string,
    id: string,
    context?: Record<string, any>
  ) => {
    if (!user) throw new Error('Usuário não autenticado');

    const dataWithAudit = {
      is_active: false,
      deleted_at: new Date().toISOString(),
      deleted_by: user.id,
      updated_by: user.id,
    };

    const result = await (supabase as any)
      .from(tableName)
      .update(dataWithAudit)
      .eq('id', id)
      .select()
      .single();

    // Log manual
    if (result.data) {
      try {
        await AuditService.logManualAction({
          table_name: tableName,
          record_id: id,
          action: 'DELETE',
          new_values: dataWithAudit,
          performed_by: user.id,
          context: {
            ...context,
            soft_delete: true,
            manual_log: true,
          },
        });
      } catch (error) {
        console.warn('Falha ao registrar log de auditoria:', error);
      }
    }

    return result;
  };

  /**
   * Restaura um registro soft deleted
   */
  const auditableRestore = async (
    tableName: string,
    id: string,
    context?: Record<string, any>
  ) => {
    if (!user) throw new Error('Usuário não autenticado');

    const dataWithAudit = {
      is_active: true,
      deleted_at: null,
      deleted_by: null,
      updated_by: user.id,
    };

    const result = await (supabase as any)
      .from(tableName)
      .update(dataWithAudit)
      .eq('id', id)
      .select()
      .single();

    // Log manual
    if (result.data) {
      try {
        await AuditService.logManualAction({
          table_name: tableName,
          record_id: id,
          action: 'UPDATE',
          new_values: dataWithAudit,
          performed_by: user.id,
          context: {
            ...context,
            restore: true,
            manual_log: true,
          },
        });
      } catch (error) {
        console.warn('Falha ao registrar log de auditoria:', error);
      }
    }

    return result;
  };

  return {
    auditableInsert,
    auditableUpdate,
    auditableSoftDelete,
    auditableRestore,
    currentUserId: user?.id,
  };
};