import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, DollarSign, User, Phone, Cake, Cookie, Menu, X } from "lucide-react";

interface CardapioDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'gourmet' | 'bolo';
  data: any;
  eventInfo: any;
}

const CardapioDetailsModal = ({ 
  isOpen, 
  onClose, 
  type, 
  data, 
  eventInfo 
}: CardapioDetailsModalProps) => {
  // Early return if modal is not open or data is invalid
  if (!isOpen || !data || !eventInfo) {
    return null;
  }
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatFullAddress = (deliveryAddress: any) => {
    if (!deliveryAddress) return 'Endereço não informado';
    
    const addressParts = [];
    
    if (deliveryAddress.address_location) {
      addressParts.push(deliveryAddress.address_location);
    }
    
    if (deliveryAddress.address_number) {
      addressParts.push(`nº ${deliveryAddress.address_number}`);
    }
    
    if (deliveryAddress.address_complement) {
      addressParts.push(deliveryAddress.address_complement);
    }
    
    if (deliveryAddress.address_code) {
      addressParts.push(`CEP: ${deliveryAddress.address_code}`);
    }
    
    return addressParts.length > 0 ? addressParts.join(', ') : 'Endereço não informado';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const renderGourmetContent = () => {
    const itemData = data?.itemData || data?.docesData;
    
    return (
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center gap-3 pb-4 border-b">
          <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg">
            <Cookie className="h-6 w-6 text-purple-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Doces Gourmet</h3>
            <p className="text-sm text-gray-500">Detalhes do item</p>
          </div>
        </div>

        {/* Item Details */}
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900 flex items-center gap-2">
            <Menu className="h-4 w-4" />
            Item do Cardápio
          </h4>
          
          {itemData ? (
            <div className="p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-center justify-between mb-3">
                <h5 className="font-medium text-gray-900 text-lg">
                  {itemData.name || 'Item Gourmet'}
                </h5>
                <Badge variant="secondary" className="font-medium">
                  {itemData.quantity || 1}x
                </Badge>
              </div>
              
              {itemData.description && (
                <p className="text-sm text-gray-600 mb-3">{itemData.description}</p>
              )}
              
              {itemData.fullDescription && (
                <p className="text-sm text-gray-600 mb-3">{itemData.fullDescription}</p>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Valor unitário:</span>
                <span className="text-sm font-medium text-green-600">
                  {formatCurrency(Number(itemData.price) || 0)}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Cookie className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>Dados do item não encontrados</p>
            </div>
          )}

          {/* Total Section */}
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                <span className="font-medium text-gray-900">Valor Total:</span>
              </div>
              <span className="text-lg font-bold text-green-600">
                {formatCurrency(data?.totalPrice || itemData?.totalPrice || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCakeContent = () => {
    const cakeData = data?.itemData || data?.docesData;
    
    return (
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex items-center gap-3 pb-4 border-b">
          <div className="flex items-center justify-center w-12 h-12 bg-pink-100 rounded-lg">
            <Cake className="h-6 w-6 text-pink-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Detalhes do Bolo</h3>
            <p className="text-sm text-gray-500">Especificações completas</p>
          </div>
        </div>

        {/* Cake Details */}
        <div className="space-y-4">
          {/* Size Section */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
              <Badge variant="outline" className="w-fit">Tamanho</Badge>
            </h4>
            <p className="text-lg font-semibold text-blue-700">
              {cakeData?.size || 'Tamanho não especificado'}
            </p>
          </div>

          {/* Description Section */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
              <Badge variant="outline" className="w-fit">Descrição Completa</Badge>
            </h4>
            
            {cakeData?.description ? (
              <div className="space-y-2">
                {cakeData.description.split('|').map((part: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">•</span>
                    <p className="text-gray-700 flex-1">{part.trim()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <Cake className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                <p>Descrição não informada</p>
              </div>
            )}
          </div>

          {/* Total Section */}
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                <span className="font-medium text-gray-900">Valor Total:</span>
              </div>
              <span className="text-lg font-bold text-green-600">
                {formatCurrency(data?.totalPrice || cakeData?.totalPrice || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderEventInfo = () => (
    <div className="mt-6 pt-6 border-t space-y-4">
      <h4 className="font-medium text-gray-900">Informações do Evento</h4>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-500" />
          <div>
            <span className="font-medium text-gray-700">Data:</span>
            <span className="text-gray-600 ml-1">
              {eventInfo.event_date ? formatDate(eventInfo.event_date) : 'Não informada'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-orange-500" />
          <div>
            <span className="font-medium text-gray-700">Início:</span>
            <span className="text-gray-600 ml-1">{data?.startTime || 'Não informado'}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-green-500" />
          <div>
            <span className="font-medium text-gray-700">Convidados:</span>
            <span className="text-gray-600 ml-1">{eventInfo.guest_count || 0}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-purple-500" />
          <div>
            <span className="font-medium text-gray-700">Cliente:</span>
            <span className="text-gray-600 ml-1">{eventInfo.client_name || 'Não informado'}</span>
          </div>
        </div>
      </div>

      {/* Full Address */}
      {data?.deliveryAddress && (
        <div className="mt-4">
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-red-500 mt-0.5" />
            <div className="flex-1">
              <span className="font-medium text-gray-700">Endereço de Entrega:</span>
              <p className="text-gray-600 mt-1 leading-relaxed break-words">
                {formatFullAddress(data?.deliveryAddress)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center justify-between">
            <span>
              {type === 'gourmet' ? 'Detalhes - Doces Gourmet' : 'Detalhes - Bolo'}
            </span>
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-6">
            {type === 'gourmet' ? renderGourmetContent() : renderCakeContent()}
            {renderEventInfo()}
          </div>
        </ScrollArea>
        
        <div className="flex-shrink-0 pt-4 border-t">
          <Button onClick={onClose} className="w-full">
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CardapioDetailsModal;