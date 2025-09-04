import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { RotateCcw, Mail, Phone, Calendar, Building, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface RejectedSupplier {
  id: string;
  name: string;
  contact_email: string;
  contact_phone?: string;
  description?: string;
  service_type: string;
  rejection_reason: string;
  created_at: string;
  user_id: string;
  logo_url?: string;
  document_number?: string;
  legal_representative?: string;
  city?: string;
  state?: string;
  instagram?: string;
}

const RejectedSuppliers = () => {
  const [rejectedSuppliers, setRejectedSuppliers] = useState<RejectedSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchRejectedSuppliers();
  }, []);

  const fetchRejectedSuppliers = async () => {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('id, name, contact_email, contact_phone, description, service_type, rejection_reason, created_at, user_id, logo_url, document_number, legal_representative, city, state, instagram')
        .eq('is_approved', false)
        .not('rejection_reason', 'is', null) // Only get rejected suppliers
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRejectedSuppliers(data || []);
    } catch (error) {
      console.error('Error fetching rejected suppliers:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao carregar fornecedores rejeitados',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const reapproveSupplier = async (supplierId: string) => {
    setProcessingId(supplierId);
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ 
          is_approved: true,
          rejection_reason: null // Clear rejection reason
        })
        .eq('id', supplierId);

      if (error) throw error;

      toast({
        title: 'Fornecedor reaprovado',
        description: 'O fornecedor foi aprovado com sucesso!',
      });

      fetchRejectedSuppliers();
    } catch (error) {
      console.error('Error reapproving supplier:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao reaprovar fornecedor',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const formatServiceTypes = (serviceType: string) => {
    if (!serviceType) return 'Não especificado';
    return serviceType.split(',').map(type => {
      const typeMap: { [key: string]: string } = {
        'buffet': 'Buffet',
        'doces': 'Doces',
        'decoracao': 'Decoração',
        'descartaveis': 'Descartáveis',
        'bolo': 'Bolos',
        'salgados': 'Buffet' // Handle legacy mapping
      };
      return typeMap[type.trim().toLowerCase()] || type;
    }).join(', ');
  };

  if (loading) {
    return <div className="text-center py-8">Carregando fornecedores rejeitados...</div>;
  }

  if (rejectedSuppliers.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-muted-foreground">
          <Building className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg">Nenhum fornecedor rejeitado</p>
          <p className="text-sm">Não há fornecedores com rejeição registrada.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Fornecedores Rejeitados</h2>
          <p className="text-muted-foreground">
            {rejectedSuppliers.length} fornecedor(es) rejeitado(s)
          </p>
        </div>
        <Badge variant="destructive" className="text-lg px-3 py-1">
          {rejectedSuppliers.length} rejeitado(s)
        </Badge>
      </div>

      <div className="grid gap-6">
        {rejectedSuppliers.map((supplier) => (
          <Card key={supplier.id} className="border-l-4 border-l-red-400">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    {supplier.name}
                  </CardTitle>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Mail className="h-4 w-4" />
                      {supplier.contact_email}
                    </div>
                    {supplier.contact_phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        {supplier.contact_phone}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {new Date(supplier.created_at).toLocaleDateString('pt-BR')}
                    </div>
                    {supplier.document_number && (
                      <div className="text-xs">
                        <strong>CNPJ/CPF:</strong> {supplier.document_number}
                      </div>
                    )}
                    {supplier.legal_representative && (
                      <div className="text-xs">
                        <strong>Rep. Legal:</strong> {supplier.legal_representative}
                      </div>
                    )}
                    {supplier.city && supplier.state && (
                      <div className="text-xs">
                        <strong>Local:</strong> {supplier.city}/{supplier.state}
                      </div>
                    )}
                    {supplier.instagram && (
                      <div className="text-xs">
                        <strong>Instagram:</strong> @{supplier.instagram.replace('@', '')}
                      </div>
                    )}
                  </div>
                </div>
                <Badge variant="destructive" className="bg-red-50 text-red-700 border-red-200">
                  Rejeitado
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {supplier.logo_url && (
                <div className="flex justify-center">
                  <img 
                    src={supplier.logo_url} 
                    alt={`Logo ${supplier.name}`}
                    className="h-16 w-16 object-contain rounded-lg border"
                  />
                </div>
              )}
              
              <div>
                <h4 className="font-medium mb-2">Categorias de Serviço:</h4>
                <p className="text-sm text-muted-foreground">
                  {formatServiceTypes(supplier.service_type)}
                </p>
              </div>

              {supplier.description && (
                <div>
                  <h4 className="font-medium mb-2">Descrição:</h4>
                  <p className="text-sm text-muted-foreground">
                    {supplier.description}
                  </p>
                </div>
              )}

              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-red-900 mb-1">Motivo da Rejeição:</h4>
                    <p className="text-sm text-red-700">{supplier.rejection_reason}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="outline"
                      disabled={processingId === supplier.id}
                      className="border-green-200 text-green-700 hover:bg-green-50"
                    >
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Reaprovar
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reaprovar Fornecedor</DialogTitle>
                      <DialogDescription>
                        Tem certeza que deseja reaprovar "{supplier.name}"? 
                        Isso irá mover o fornecedor de volta para a lista de fornecedores ativos.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline">
                        Cancelar
                      </Button>
                      <Button
                        onClick={() => reapproveSupplier(supplier.id)}
                        disabled={processingId === supplier.id}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {processingId === supplier.id ? 'Reaprovando...' : 'Confirmar Reaprovação'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RejectedSuppliers;