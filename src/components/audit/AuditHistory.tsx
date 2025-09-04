import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AuditService, AuditLogEntry } from '@/services/auditService';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface AuditHistoryProps {
  tableName: string;
  recordId: string;
  title?: string;
}

export const AuditHistory = ({ tableName, recordId, title = "Histórico de Alterações" }: AuditHistoryProps) => {
  const [history, setHistory] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const data = await AuditService.getRecordHistory(tableName, recordId);
        setHistory(data);
      } catch (error) {
        console.error('Erro ao carregar histórico:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [tableName, recordId]);

  const getActionColor = (action: string) => {
    switch (action) {
      case 'INSERT':
        return 'bg-green-100 text-green-800';
      case 'UPDATE':
        return 'bg-blue-100 text-blue-800';
      case 'DELETE':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'INSERT':
        return 'Criado';
      case 'UPDATE':
        return 'Atualizado';
      case 'DELETE':
        return 'Excluído';
      default:
        return action;
    }
  };

  const formatFieldChanges = (changedFields: string[], oldValues: any, newValues: any) => {
    if (!changedFields || changedFields.length === 0) return null;

    return changedFields.map(field => {
      const oldValue = oldValues?.[field];
      const newValue = newValues?.[field];
      
      return (
        <div key={field} className="text-sm text-muted-foreground">
          <span className="font-medium">{field}</span>: 
          {oldValue && <span className="text-red-600 line-through ml-1">{String(oldValue)}</span>}
          {newValue && <span className="text-green-600 ml-1">{String(newValue)}</span>}
        </div>
      );
    });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            Nenhuma alteração registrada.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {history.map((entry, index) => (
            <div key={entry.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={getActionColor(entry.action)}>
                    {getActionLabel(entry.action)}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(entry.performed_at!), { 
                      addSuffix: true, 
                      locale: ptBR 
                    })}
                  </span>
                </div>
                {(entry as any).profiles?.full_name && (
                  <span className="text-sm font-medium">
                    por {(entry as any).profiles.full_name}
                  </span>
                )}
              </div>
              
              {entry.changed_fields && entry.changed_fields.length > 0 && (
                <div className="ml-4 space-y-1">
                  <p className="text-sm font-medium">Campos alterados:</p>
                  {formatFieldChanges(entry.changed_fields, entry.old_values, entry.new_values)}
                </div>
              )}
              
              {index < history.length - 1 && <Separator className="mt-4" />}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};