import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuditFields } from './useAuditFields';

export interface AuditContext {
  security_level?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_factors?: string[];
  user_agent?: string;
  ip_address?: string;
  session_id?: string;
  business_context?: string;
  validation_status?: 'PASSED' | 'FAILED' | 'WARNING';
  [key: string]: any;
}

export const useEnhancedAudit = () => {
  const { user } = useAuth();
  const { getAuditFieldsForInsert, getAuditFieldsForUpdate } = useAuditFields();

  /**
   * Log de auditoria com contexto de segurança enhanced
   */
  const logSecurityAudit = async (
    tableName: string,
    recordId: string,
    action: 'INSERT' | 'UPDATE' | 'DELETE' | 'SELECT' | 'SECURE_ACCESS',
    context: AuditContext = {},
    oldValues?: any,
    newValues?: any
  ) => {
    if (!user?.id) return;

    try {
      // Determinar nível de segurança baseado na tabela e ação
      let securityLevel: AuditContext['security_level'] = context.security_level || 'LOW';
      
      // Tabelas sensíveis sempre têm nível alto
      if (['profiles_payments', 'environment_variables', 'audit_logs'].includes(tableName)) {
        securityLevel = 'CRITICAL';
      } else if (['profiles', 'suppliers', 'events'].includes(tableName)) {
        securityLevel = 'MEDIUM';
      }

      // Ações de delete são sempre de alto risco
      if (action === 'DELETE') {
        securityLevel = 'HIGH';
      }

      const enhancedContext: AuditContext = {
        ...context,
        security_level: securityLevel,
        audit_source: 'enhanced_audit_hook',
        timestamp: new Date().toISOString(),
        user_role: await getUserRole(),
        business_context: context.business_context || `${action}_operation_on_${tableName}`,
      };

      await (supabase as any).from('audit_logs').insert({
        table_name: tableName,
        record_id: recordId,
        action,
        old_values: oldValues || null,
        new_values: newValues || null,
        performed_by: user.id,
        context: enhancedContext,
        ip_address: context.ip_address || null,
        user_agent: context.user_agent || navigator.userAgent,
      });

    } catch (error) {
      console.error('Erro ao registrar auditoria de segurança:', error);
    }
  };

  /**
   * Log específico para acesso a dados sensíveis
   */
  const logSensitiveDataAccess = async (
    tableName: string,
    recordId: string,
    accessType: 'READ' | 'WRITE' | 'DELETE',
    dataType: 'PAYMENT' | 'PERSONAL' | 'BUSINESS' | 'SYSTEM',
    justification?: string
  ) => {
    const context: AuditContext = {
      security_level: 'CRITICAL',
      data_type: dataType,
      access_type: accessType,
      justification: justification || 'No justification provided',
      risk_factors: getRiskFactors(tableName, accessType),
      validation_status: 'PASSED',
    };

    await logSecurityAudit(
      tableName,
      recordId,
      'SECURE_ACCESS',
      context
    );
  };

  /**
   * Log para operações de pagamento
   */
  const logPaymentOperation = async (
    operation: 'CREATE_PAYMENT' | 'UPDATE_PAYMENT' | 'DELETE_PAYMENT' | 'VIEW_PAYMENT',
    paymentId: string,
    amount?: number,
    userId?: string
  ) => {
    const context: AuditContext = {
      security_level: 'CRITICAL',
      payment_operation: operation,
      amount: amount,
      affected_user: userId,
      requires_review: amount && amount > 1000, // Valores altos requerem revisão
      business_context: `Payment operation: ${operation}`,
    };

    await logSecurityAudit(
      'profiles_payments',
      paymentId,
      operation.includes('CREATE') ? 'INSERT' : 
      operation.includes('UPDATE') ? 'UPDATE' : 
      operation.includes('DELETE') ? 'DELETE' : 'SELECT',
      context
    );
  };

  /**
   * Log para mudanças de permissão/role
   */
  const logPermissionChange = async (
    targetUserId: string,
    oldRole: string,
    newRole: string,
    reason?: string
  ) => {
    const context: AuditContext = {
      security_level: 'HIGH',
      permission_change: true,
      old_role: oldRole,
      new_role: newRole,
      change_reason: reason || 'No reason provided',
      requires_approval: newRole === 'admin', // Mudanças para admin requerem aprovação
      business_context: `Role change from ${oldRole} to ${newRole}`,
    };

    await logSecurityAudit(
      'profiles',
      targetUserId,
      'UPDATE',
      context,
      { role: oldRole },
      { role: newRole }
    );
  };

  /**
   * Operação INSERT com auditoria enhanced
   */
  const auditableInsertEnhanced = async (
    tableName: string,
    data: any,
    context?: AuditContext
  ) => {
    const dataWithAudit = getAuditFieldsForInsert(data);
    
    const result = await (supabase as any)
      .from(tableName)
      .insert(dataWithAudit)
      .select()
      .single();

    if (result.data) {
      await logSecurityAudit(
        tableName,
        String(result.data.id),
        'INSERT',
        context,
        null,
        dataWithAudit
      );
    }

    return result;
  };

  /**
   * Operação UPDATE com auditoria enhanced
   */
  const auditableUpdateEnhanced = async (
    tableName: string,
    data: any,
    id: string,
    context?: AuditContext
  ) => {
    // Buscar valores antigos primeiro
    const { data: oldData } = await (supabase as any)
      .from(tableName)
      .select()
      .eq('id', id)
      .single();

    const dataWithAudit = getAuditFieldsForUpdate(data);
    
    const result = await (supabase as any)
      .from(tableName)
      .update(dataWithAudit)
      .eq('id', id)
      .select()
      .single();

    if (result.data) {
      await logSecurityAudit(
        tableName,
        id,
        'UPDATE',
        context,
        oldData,
        dataWithAudit
      );
    }

    return result;
  };

  /**
   * Função auxiliar para obter role do usuário
   */
  const getUserRole = async (): Promise<string> => {
    if (!user?.id) return 'anonymous';

    const { data } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    return data?.role || 'client';
  };

  /**
   * Função auxiliar para identificar fatores de risco
   */
  const getRiskFactors = (tableName: string, accessType: string): string[] => {
    const risks: string[] = [];

    if (['profiles_payments', 'environment_variables'].includes(tableName)) {
      risks.push('sensitive_data_access');
    }

    if (accessType === 'DELETE') {
      risks.push('destructive_operation');
    }

    // Detectar acesso fora do horário comercial
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) {
      risks.push('off_hours_access');
    }

    return risks;
  };

  return {
    logSecurityAudit,
    logSensitiveDataAccess,
    logPaymentOperation,
    logPermissionChange,
    auditableInsertEnhanced,
    auditableUpdateEnhanced,
    currentUserId: user?.id,
  };
};