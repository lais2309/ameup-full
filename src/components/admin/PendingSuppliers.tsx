import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Check, X, Mail, Phone, Calendar, Building } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface PendingSupplier {
  id: string;
  name: string;
  contact_email: string;
  contact_phone?: string;
  description?: string;
  service_type: string;
  created_at: string;
  user_id: string;
  logo_url?: string;
  document_number?: string;
  legal_representative?: string;
  city?: string;
  state?: string;
  instagram?: string;
}

const PendingSuppliers = () => {
  const [pendingSuppliers, setPendingSuppliers] = useState<PendingSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ isOpen: boolean; supplier: PendingSupplier | null }>({
    isOpen: false,
    supplier: null,
  });
  const [rejectionReason, setRejectionReason] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    fetchPendingSuppliers();
  }, []);

  const fetchPendingSuppliers = async () => {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('id, name, contact_email, contact_phone, description, service_type, created_at, user_id, logo_url, document_number, legal_representative, city, state, instagram')
        .eq('is_approved', false)
        .is('rejection_reason', null) // Only get truly pending suppliers, not rejected ones
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPendingSuppliers(data || []);
    } catch (error) {
      console.error('Error fetching pending suppliers:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao carregar fornecedores pendentes',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const approveSupplier = async (supplierId: string) => {
    setProcessingId(supplierId);
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ 
          is_approved: true,
          rejection_reason: null // Clear any previous rejection reason
        })
        .eq('id', supplierId);

      if (error) throw error;

      toast({
        title: 'Fornecedor aprovado',
        description: 'O fornecedor foi aprovado com sucesso!',
      });

      fetchPendingSuppliers();
    } catch (error) {
      console.error('Error approving supplier:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao aprovar fornecedor',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const rejectSupplier = async () => {
    if (!rejectModal.supplier || !rejectionReason.trim()) {
      toast({
        title: 'Erro',
        description: 'Por favor, forneça um motivo para a rejeição',
        variant: 'destructive',
      });
      return;
    }

    setProcessingId(rejectModal.supplier.id);
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ 
          is_approved: false,
          rejection_reason: rejectionReason.trim()
        })
        .eq('id', rejectModal.supplier.id);

      if (error) throw error;

      toast({
        title: 'Fornecedor rejeitado',
        description: 'O fornecedor foi rejeitado e o motivo foi registrado.',
        variant: 'destructive',
      });

      setRejectModal({ isOpen: false, supplier: null });
      setRejectionReason('');
      fetchPendingSuppliers();
    } catch (error) {
      console.error('Error rejecting supplier:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao rejeitar fornecedor',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (supplier: PendingSupplier) => {
    setRejectModal({ isOpen: true, supplier });
    setRejectionReason('');
  };

  const formatServiceTypes = (serviceType: string) => {
    if (!serviceType) return 'Não especificado';
    return serviceType.split(',').map(type => {
      const typeMap: { [key: string]: string } = {
        'buffet': 'Buffet',
        'doces': 'Doces',
        'decoracao': 'Decoração',
        'descartaveis': 'Descartáveis',
        'bolo': 'Bolos'
      };
      return typeMap[type.trim()] || type;
    }).join(', ');
  };

  if (loading) {
    return <div className="text-center py-8">Carregando fornecedores pendentes...</div>;
  }

  if (pendingSuppliers.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-muted-foreground">
          <Building className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg">Nenhum fornecedor aguardando aprovação</p>
          <p className="text-sm">Todos os fornecedores foram processados.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Novos Fornecedores</h2>
          <p className="text-muted-foreground">
            {pendingSuppliers.length} fornecedor(es) aguardando aprovação
          </p>
        </div>
        <Badge variant="secondary" className="text-lg px-3 py-1">
          {pendingSuppliers.length} pendente(s)
        </Badge>
      </div>

      <div className="grid gap-6">
        {pendingSuppliers.map((supplier) => (
          <Card key={supplier.id} className="border-l-4 border-l-amber-400">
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
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  Pendente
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

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={() => approveSupplier(supplier.id)}
                  disabled={processingId === supplier.id}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Check className="h-4 w-4 mr-2" />
                  {processingId === supplier.id ? 'Aprovando...' : 'Aprovar'}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => openRejectModal(supplier)}
                  disabled={processingId === supplier.id}
                  className="border-red-200 text-red-700 hover:bg-red-50"
                >
                  <X className="h-4 w-4 mr-2" />
                  Rejeitar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Rejection Modal */}
      <Dialog 
        open={rejectModal.isOpen} 
        onOpenChange={(open) => setRejectModal({ isOpen: open, supplier: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar Fornecedor</DialogTitle>
            <DialogDescription>
              Por favor, forneça um motivo para a rejeição de "{rejectModal.supplier?.name}".
              Esta informação será registrada no sistema.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Motivo da rejeição:</label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Descreva o motivo da rejeição..."
                className="mt-2"
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRejectModal({ isOpen: false, supplier: null })}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={rejectSupplier}
              disabled={!rejectionReason.trim() || processingId === rejectModal.supplier?.id}
            >
              {processingId === rejectModal.supplier?.id ? 'Rejeitando...' : 'Confirmar Rejeição'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PendingSuppliers;