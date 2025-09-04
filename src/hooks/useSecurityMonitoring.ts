import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

export interface SecurityAlert {
  id: string;
  type: 'HIGH_FREQUENCY_OPERATIONS' | 'FAILED_DECRYPT_ATTEMPTS' | 'UNAUTHORIZED_ACCESS' | 'SUSPICIOUS_PAYMENT_ACCESS';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  user_id: string | null;
  description: string;
  details: Record<string, any>;
  timestamp: string;
  resolved: boolean;
}

export interface SecurityMetrics {
  totalAuditLogs: number;
  criticalEvents: number;
  failedAccessAttempts: number;
  suspiciousActivities: number;
  paymentDataAccess: number;
  environmentVariableAccess: number;
}

export const useSecurityMonitoring = () => {
  const { user, userRole } = useAuth();
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [metrics, setMetrics] = useState<SecurityMetrics>({
    totalAuditLogs: 0,
    criticalEvents: 0,
    failedAccessAttempts: 0,
    suspiciousActivities: 0,
    paymentDataAccess: 0,
    environmentVariableAccess: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Verificar se é admin
  const isAdmin = userRole === 'admin';

  const fetchSecurityMetrics = useCallback(async () => {
    if (!isAdmin) return;

    try {
      setIsLoading(true);
      setError(null);

      // Buscar métricas de auditoria das últimas 24 horas
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      // Total de logs de auditoria
      const { count: totalLogs } = await supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .gte('performed_at', twentyFourHoursAgo);

      // Eventos críticos (contexto com security_level CRITICAL ou HIGH)
      const { count: criticalEvents } = await supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .gte('performed_at', twentyFourHoursAgo)
        .or('context->>security_level.eq.CRITICAL,context->>security_level.eq.HIGH');

      // Acessos a dados de pagamento
      const { count: paymentAccess } = await supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('table_name', 'profiles_payments_access')
        .gte('performed_at', twentyFourHoursAgo);

      // Acessos a variáveis de ambiente
      const { count: envAccess } = await supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('table_name', 'environment_variables')
        .gte('performed_at', twentyFourHoursAgo);

      // Tentativas de acesso falharam (context com authorized false)
      const { count: failedAttempts } = await supabase
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('context->>authorized', 'false')
        .gte('performed_at', twentyFourHoursAgo);

      setMetrics({
        totalAuditLogs: totalLogs || 0,
        criticalEvents: criticalEvents || 0,
        failedAccessAttempts: failedAttempts || 0,
        suspiciousActivities: 0, // Will be calculated by detect_suspicious_activity function
        paymentDataAccess: paymentAccess || 0,
        environmentVariableAccess: envAccess || 0,
      });

    } catch (err) {
      console.error('Erro ao buscar métricas de segurança:', err);
      setError('Erro ao carregar métricas de segurança');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  const fetchSuspiciousActivities = useCallback(async () => {
    if (!isAdmin) return;

    try {
      // Chamar função do banco para detectar atividades suspeitas
      const { data, error } = await supabase.rpc('detect_suspicious_activity');
      
      if (error) throw error;

      const suspiciousAlerts: SecurityAlert[] = data?.map((activity: any) => ({
        id: `${activity.user_id}-${activity.activity_type}-${Date.now()}`,
        type: activity.activity_type,
        severity: activity.risk_score > 90 ? 'CRITICAL' : activity.risk_score > 70 ? 'HIGH' : 'MEDIUM',
        user_id: activity.user_id,
        description: getActivityDescription(activity.activity_type, activity.details),
        details: activity.details,
        timestamp: new Date().toISOString(),
        resolved: false,
      })) || [];

      setAlerts(suspiciousAlerts);
      
      // Atualizar métricas com atividades suspeitas
      setMetrics(prev => ({
        ...prev,
        suspiciousActivities: suspiciousAlerts.length,
      }));

    } catch (err) {
      console.error('Erro ao detectar atividades suspeitas:', err);
    }
  }, [isAdmin]);

  const getActivityDescription = useCallback((type: string, details: any): string => {
    switch (type) {
      case 'HIGH_FREQUENCY_OPERATIONS':
        return `Usuário realizou ${details.operation_count} operações em ${details.time_window}`;
      case 'FAILED_DECRYPT_ATTEMPTS':
        return `${details.attempt_count} tentativas falharam de descriptografia`;
      default:
        return 'Atividade suspeita detectada';
    }
  }, []);

  const resolveAlert = async (alertId: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId ? { ...alert, resolved: true } : alert
    ));
  };

  const getRecentAuditLogs = async (limit: number = 50) => {
    if (!isAdmin) return [];

    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select(`
          *,
          profiles:performed_by(full_name, email)
        `)
        .order('performed_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (err) {
      console.error('Erro ao buscar logs de auditoria:', err);
      return [];
    }
  };

  const logSecurityEvent = async (
    eventType: string,
    details: Record<string, any>,
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM'
  ) => {
    if (!user?.id) return;

    try {
      await supabase.rpc('log_sensitive_data_access', {
        table_accessed: 'security_monitoring',
        record_accessed: crypto.randomUUID(),
        access_type: eventType,
        additional_context: {
          ...details,
          security_level: severity,
          monitored_by: user.id,
        }
      });
    } catch (err) {
      console.error('Erro ao registrar evento de segurança:', err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchSecurityMetrics();
      fetchSuspiciousActivities();

      // Configurar polling para atualizações em tempo real
      const interval = setInterval(() => {
        fetchSecurityMetrics();
        fetchSuspiciousActivities();
      }, 30000); // A cada 30 segundos

      return () => clearInterval(interval);
    }
  }, [isAdmin, fetchSecurityMetrics, fetchSuspiciousActivities]);

  // Memoize return object to prevent unnecessary re-renders
  const returnValue = useMemo(() => ({
    alerts,
    metrics,
    isLoading,
    error,
    isAdmin,
    resolveAlert,
    getRecentAuditLogs,
    logSecurityEvent,
    refreshMetrics: fetchSecurityMetrics,
    refreshAlerts: fetchSuspiciousActivities,
  }), [alerts, metrics, isLoading, error, isAdmin, fetchSecurityMetrics, fetchSuspiciousActivities]);

  return returnValue;
};