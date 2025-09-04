/**
 * Utilitários de segurança - Fase 1A
 * 
 * Funções auxiliares para facilitar o uso dos recursos de segurança implementados
 */

export type SecurityLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RiskFactor = 'sensitive_data_access' | 'destructive_operation' | 'off_hours_access' | 'high_frequency_operations';

/**
 * Detecta o nível de segurança baseado na tabela e operação
 */
export const detectSecurityLevel = (tableName: string, operation: string): SecurityLevel => {
  // Tabelas críticas sempre têm nível alto
  if (['profiles_payments', 'environment_variables', 'audit_logs'].includes(tableName)) {
    return 'CRITICAL';
  }
  
  // Tabelas sensíveis têm nível médio
  if (['profiles', 'suppliers', 'events'].includes(tableName)) {
    return 'MEDIUM';
  }
  
  // Operações destrutivas são sempre de alto risco
  if (operation === 'DELETE') {
    return 'HIGH';
  }
  
  return 'LOW';
};

/**
 * Identifica fatores de risco baseado no contexto
 */
export const identifyRiskFactors = (
  tableName: string, 
  operation: string, 
  timestamp?: Date
): RiskFactor[] => {
  const risks: RiskFactor[] = [];
  
  // Acesso a dados sensíveis
  if (['profiles_payments', 'environment_variables'].includes(tableName)) {
    risks.push('sensitive_data_access');
  }
  
  // Operações destrutivas
  if (operation === 'DELETE') {
    risks.push('destructive_operation');
  }
  
  // Acesso fora do horário comercial (6h-22h)
  const hour = (timestamp || new Date()).getHours();
  if (hour < 6 || hour > 22) {
    risks.push('off_hours_access');
  }
  
  return risks;
};

/**
 * Formata contexto de auditoria para logs
 */
export const formatAuditContext = (
  operation: string,
  tableName: string,
  additionalContext?: Record<string, any>
) => {
  const timestamp = new Date();
  const securityLevel = detectSecurityLevel(tableName, operation);
  const riskFactors = identifyRiskFactors(tableName, operation, timestamp);
  
  return {
    security_level: securityLevel,
    risk_factors: riskFactors,
    timestamp: timestamp.toISOString(),
    business_context: `${operation}_operation_on_${tableName}`,
    ...additionalContext,
  };
};

/**
 * Valida se uma operação é permitida baseada no contexto de segurança
 */
export const validateSecurityOperation = (
  userId: string | null,
  tableName: string,
  operation: string,
  userRole?: string
): { allowed: boolean; reason?: string } => {
  // Operações em tabelas críticas requerem usuário autenticado
  if (['profiles_payments', 'environment_variables'].includes(tableName) && !userId) {
    return { allowed: false, reason: 'Authentication required for sensitive data access' };
  }
  
  // Operações administrativas requerem role admin
  if (['audit_logs', 'environment_variables'].includes(tableName) && userRole !== 'admin') {
    return { allowed: false, reason: 'Admin privileges required' };
  }
  
  // Operações DELETE em dados críticos requerem validação extra
  if (operation === 'DELETE' && ['profiles_payments', 'profiles'].includes(tableName)) {
    return { allowed: false, reason: 'Destructive operations on critical data not allowed' };
  }
  
  return { allowed: true };
};

/**
 * Gera um ID único para tracking de operações de segurança
 */
export const generateSecurityTrackingId = (): string => {
  return `sec_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Sanitiza dados sensíveis para logs (remove informações confidenciais)
 */
export const sanitizeForAuditLog = (data: any): any => {
  if (!data || typeof data !== 'object') return data;
  
  const sanitized = { ...data };
  const sensitiveFields = [
    'password',
    'token',
    'credit_card',
    'card_number',
    'card_encrypted',
    'holder_tax_id',
    'cpf',
    'cnpj'
  ];
  
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  return sanitized;
};

/**
 * Calcula score de risco baseado em múltiplos fatores
 */
export const calculateRiskScore = (
  securityLevel: SecurityLevel,
  riskFactors: RiskFactor[],
  userRole?: string,
  isAuthenticUser?: boolean
): number => {
  let score = 0;
  
  // Score base por nível de segurança
  switch (securityLevel) {
    case 'CRITICAL':
      score += 80;
      break;
    case 'HIGH':
      score += 60;
      break;
    case 'MEDIUM':
      score += 40;
      break;
    case 'LOW':
      score += 20;
      break;
  }
  
  // Adiciona pontos por fatores de risco
  riskFactors.forEach(factor => {
    switch (factor) {
      case 'sensitive_data_access':
        score += 25;
        break;
      case 'destructive_operation':
        score += 30;
        break;
      case 'off_hours_access':
        score += 15;
        break;
      case 'high_frequency_operations':
        score += 20;
        break;
    }
  });
  
  // Reduz score para usuários admin autenticados
  if (userRole === 'admin' && isAuthenticUser) {
    score = Math.max(0, score - 20);
  }
  
  // Aumenta score para usuários não autenticados
  if (!isAuthenticUser) {
    score += 30;
  }
  
  return Math.min(100, score); // Máximo 100
};

/**
 * Determina se um alerta deve ser criado baseado no score de risco
 */
export const shouldCreateAlert = (riskScore: number): boolean => {
  return riskScore >= 70; // Alertas para scores acima de 70
};

/**
 * Formata mensagem de alerta baseada no contexto
 */
export const formatAlertMessage = (
  operation: string,
  tableName: string,
  riskScore: number,
  userId?: string
): string => {
  const user = userId || 'Usuário anônimo';
  
  if (riskScore >= 90) {
    return `CRÍTICO: ${user} realizou ${operation} em ${tableName} (Score: ${riskScore})`;
  } else if (riskScore >= 70) {
    return `ALTO RISCO: ${user} realizou ${operation} em ${tableName} (Score: ${riskScore})`;
  } else {
    return `Atividade monitorada: ${operation} em ${tableName} por ${user}`;
  }
};