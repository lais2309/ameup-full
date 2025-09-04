
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Clock, Users, MapPin, MessageSquare } from "lucide-react";
import { formatCurrency } from "./utils";

interface DetailedMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  supplier: any;
}

const DetailedMenuModal = ({ isOpen, onClose, supplier }: DetailedMenuModalProps) => {
  const menuItems = [
    {
      category: "Salgados Especiais",
      items: [
        { name: "Coxinha de Frango", description: "Massa crocante com recheio cremoso de frango desfiado" },
        { name: "Risole de Camarão", description: "Massa dourada com camarão temperado e catupiry" },
        { name: "Pastel de Queijo", description: "Massa fina e crocante com queijo derretido" },
        { name: "Mini Sanduíche", description: "Pão de forma com presunto, queijo e maionese especial" }
      ]
    },
    {
      category: "Doces Gourmet",
      items: [
        { name: "Brigadeiro Premium", description: "Chocolate belga com granulado importado" },
        { name: "Beijinho Especial", description: "Coco fresco com leite condensado artesanal" },
        { name: "Bem-casado", description: "Massa aerada com doce de leite cremoso" },
        { name: "Trufa de Chocolate", description: "Chocolate meio amargo com ganache suave" }
      ]
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cardápio Completo - {supplier?.supplier_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header do Fornecedor */}
          <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
            <img 
              src={supplier?.logo} 
              alt={supplier?.supplier_name}
              className="w-16 h-16 rounded-full object-cover border-2 border-orange-200"
            />
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="font-bold text-xl">{supplier?.supplier_name}</h3>
                <Badge variant="outline" className="text-orange-600 border-orange-200">
                  {supplier?.supplier_service}
                </Badge>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span>4.8 (127 avaliações)</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <span>Entrega em 2-3 dias</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  <span>Min. 30 pessoas</span>
                </div>
              </div>

              <div className="flex items-center gap-1 text-sm text-gray-600">
                <MapPin className="h-4 w-4" />
                <span>Atende toda região metropolitana</span>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-sm text-gray-600">Valor Total</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(supplier?.value)}</p>
            </div>
          </div>

          {/* Menu Categorizado */}
          <div className="space-y-6">
            {menuItems.map((category, categoryIndex) => (
              <div key={categoryIndex}>
                <h4 className="text-lg font-semibold mb-4 text-gray-800 border-b border-gray-200 pb-2">
                  {category.category}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {category.items.map((item, itemIndex) => (
                    <Card key={itemIndex} className="hover:shadow-sm transition-shadow">
                      <CardContent className="p-4">
                        <h5 className="font-medium text-gray-800 mb-1">{item.name}</h5>
                        <p className="text-sm text-gray-600">{item.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Informações Adicionais */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2">Informações Importantes</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Todos os produtos são preparados no dia da entrega</li>
              <li>• Possibilidade de personalização do cardápio mediante consulta</li>
              <li>• Embalagens descartáveis inclusas no valor</li>
              <li>• Entrega gratuita em um raio de 20km</li>
            </ul>
          </div>

          {/* Botões de Ação */}
          <div className="flex gap-3 pt-4 border-t">
            <Button 
              className="bg-orange-500 hover:bg-orange-600 text-white flex-1"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Conversar com Fornecedor
            </Button>
            <Button 
              variant="outline" 
              onClick={onClose}
              className="flex-1"
            >
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DetailedMenuModal;
