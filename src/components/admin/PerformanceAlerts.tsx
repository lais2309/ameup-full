import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, CheckCircle, X } from 'lucide-react';
import { usePerformanceMonitoring } from '@/hooks/usePerformanceMonitoring';

interface PerformanceAlertsProps {
  className?: string;
}

const PerformanceAlerts: React.FC<PerformanceAlertsProps> = ({ className }) => {
  const { 
    alerts, 
    performanceScore, 
    dismissAlert, 
    clearAlerts 
  } = usePerformanceMonitoring();

  if (alerts.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span>Performance Status</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="text-2xl font-bold text-green-600">
              {performanceScore || '--'}
            </div>
            <div>
              <Badge variant="default" className="bg-green-100 text-green-800">
                Sem alertas
              </Badge>
              <p className="text-sm text-muted-foreground mt-1">
                Performance dentro dos parâmetros normais
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <span>Alertas de Performance</span>
        </CardTitle>
        <Button variant="outline" size="sm" onClick={clearAlerts}>
          Limpar Todos
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Alert 
              key={alert.id} 
              className={`border-l-4 ${
                alert.severity === 'high' 
                  ? 'border-l-red-500 bg-red-50' 
                  : alert.severity === 'medium' 
                  ? 'border-l-yellow-500 bg-yellow-50' 
                  : 'border-l-blue-500 bg-blue-50'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <Badge 
                      variant={alert.severity === 'high' ? 'destructive' : 'secondary'}
                      className="text-xs"
                    >
                      {alert.severity === 'high' ? 'Alto' : 
                       alert.severity === 'medium' ? 'Médio' : 'Baixo'}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(alert.timestamp).toLocaleTimeString('pt-BR')}
                    </span>
                  </div>
                  <AlertDescription className="text-sm">
                    {alert.message}
                  </AlertDescription>
                  {alert.metrics && Object.keys(alert.metrics).length > 0 && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      <strong>Detalhes:</strong>
                      {Object.entries(alert.metrics).map(([key, value]) => (
                        <span key={key} className="ml-2">
                          {key}: {typeof value === 'number' ? value.toFixed(1) : value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => dismissAlert(alert.id)}
                  className="ml-2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </Alert>
          ))}
        </div>
        
        {performanceScore && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Score de Performance Atual:</span>
              <div className="flex items-center space-x-2">
                <span className="text-2xl font-bold">
                  {performanceScore}
                </span>
                <Badge 
                  variant={performanceScore >= 75 ? 'default' : 'secondary'}
                  className={
                    performanceScore >= 90 ? 'bg-green-100 text-green-800' :
                    performanceScore >= 75 ? 'bg-blue-100 text-blue-800' :
                    performanceScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }
                >
                  {performanceScore >= 90 ? 'Excelente' :
                   performanceScore >= 75 ? 'Bom' :
                   performanceScore >= 60 ? 'Regular' : 'Ruim'}
                </Badge>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PerformanceAlerts;