import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSecurityMonitoring, SecurityAlert } from '@/hooks/useSecurityMonitoring';
import { 
  Shield, 
  AlertTriangle, 
  Eye, 
  Activity, 
  Lock, 
  Database,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const SecurityDashboard: React.FC = () => {
  const {
    alerts,
    metrics,
    isLoading,
    error,
    isAdmin,
    resolveAlert,
    getRecentAuditLogs,
    logSecurityEvent,
    refreshMetrics,
    refreshAlerts,
  } = useSecurityMonitoring();

  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadAuditLogs();
    }
  }, [isAdmin]);

  const loadAuditLogs = async () => {
    setLoadingLogs(true);
    const logs = await getRecentAuditLogs(100);
    setAuditLogs(logs);
    setLoadingLogs(false);
  };

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Acesso Restrito</h3>
            <p className="text-muted-foreground">
              Você não tem permissão para acessar o painel de segurança.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'destructive';
      case 'HIGH':
        return 'destructive';
      case 'MEDIUM':
        return 'default';
      case 'LOW':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'INSERT':
        return <Database className="h-4 w-4 text-green-600" />;
      case 'UPDATE':
        return <Activity className="h-4 w-4 text-blue-600" />;
      case 'DELETE':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'SELECT':
        return <Eye className="h-4 w-4 text-gray-600" />;
      case 'SECURE_ACCESS':
        return <Lock className="h-4 w-4 text-purple-600" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const activeAlerts = alerts.filter(alert => !alert.resolved);
  const resolvedAlerts = alerts.filter(alert => alert.resolved);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Painel de Segurança</h1>
          <p className="text-muted-foreground">
            Monitoramento e auditoria de segurança em tempo real
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={refreshMetrics} variant="outline" size="sm">
            Atualizar Métricas
          </Button>
          <Button onClick={refreshAlerts} variant="outline" size="sm">
            Verificar Alertas
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Métricas de Segurança */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Database className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium">Logs Totais (24h)</p>
                <p className="text-2xl font-bold">{metrics.totalAuditLogs}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm font-medium">Eventos Críticos</p>
                <p className="text-2xl font-bold">{metrics.criticalEvents}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-sm font-medium">Acessos Negados</p>
                <p className="text-2xl font-bold">{metrics.failedAccessAttempts}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm font-medium">Ativ. Suspeitas</p>
                <p className="text-2xl font-bold">{metrics.suspiciousActivities}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Lock className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Dados Pagamento</p>
                <p className="text-2xl font-bold">{metrics.paymentDataAccess}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-indigo-600" />
              <div>
                <p className="text-sm font-medium">Env Variables</p>
                <p className="text-2xl font-bold">{metrics.environmentVariableAccess}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs para diferentes seções */}
      <Tabs defaultValue="alerts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="alerts">
            Alertas de Segurança {activeAlerts.length > 0 && (
              <Badge className="ml-2" variant="destructive">
                {activeAlerts.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="audit">Logs de Auditoria</TabsTrigger>
          <TabsTrigger value="resolved">Alertas Resolvidos</TabsTrigger>
        </TabsList>

        {/* Alertas Ativos */}
        <TabsContent value="alerts">
          <Card>
            <CardHeader>
              <CardTitle>Alertas de Segurança Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              {activeAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-600" />
                  <h3 className="text-lg font-semibold mb-2">Nenhum alerta ativo</h3>
                  <p className="text-muted-foreground">
                    Todos os sistemas estão funcionando normalmente.
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-4">
                    {activeAlerts.map((alert) => (
                      <div key={alert.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <Badge variant={getSeverityColor(alert.severity)}>
                              {alert.severity}
                            </Badge>
                            <Badge variant="outline">{alert.type}</Badge>
                          </div>
                          <Button
                            onClick={() => resolveAlert(alert.id)}
                            size="sm"
                            variant="outline"
                          >
                            Resolver
                          </Button>
                        </div>
                        <p className="text-sm mb-2">{alert.description}</p>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Usuário: {alert.user_id || 'Anônimo'}</span>
                          <span>
                            {formatDistanceToNow(new Date(alert.timestamp), {
                              addSuffix: true,
                              locale: ptBR,
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Logs de Auditoria */}
        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle>Logs de Auditoria Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingLogs ? (
                <div className="text-center py-8">
                  <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
                  <p>Carregando logs...</p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="border rounded-lg p-3 text-sm">
                        <div className="flex items-center space-x-2 mb-1">
                          {getActionIcon(log.action)}
                          <span className="font-medium">{log.action}</span>
                          <Badge variant="outline">{log.table_name}</Badge>
                          {log.context?.security_level && (
                            <Badge variant={getSeverityColor(log.context.security_level)}>
                              {log.context.security_level}
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          <span>
                            Por: {log.profiles?.full_name || log.profiles?.email || 'Sistema'} |{' '}
                          </span>
                          <span>
                            {formatDistanceToNow(new Date(log.performed_at), {
                              addSuffix: true,
                              locale: ptBR,
                            })}
                          </span>
                          {log.ip_address && <span> | IP: {log.ip_address}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Alertas Resolvidos */}
        <TabsContent value="resolved">
          <Card>
            <CardHeader>
              <CardTitle>Alertas Resolvidos</CardTitle>
            </CardHeader>
            <CardContent>
              {resolvedAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Nenhum alerta resolvido.</p>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-4">
                    {resolvedAlerts.map((alert) => (
                      <div key={alert.id} className="border rounded-lg p-4 opacity-60">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge variant={getSeverityColor(alert.severity)}>
                            {alert.severity}
                          </Badge>
                          <Badge variant="outline">{alert.type}</Badge>
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </div>
                        <p className="text-sm mb-2">{alert.description}</p>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Usuário: {alert.user_id || 'Anônimo'}</span>
                          <span>Resolvido</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};