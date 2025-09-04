
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Zap } from "lucide-react";

type PaymentMethod = "pix" | "credit";

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod | null;
  onMethodChange: (method: PaymentMethod) => void;
}

export const PaymentMethodSelector = ({
  selectedMethod,
  onMethodChange,
}: PaymentMethodSelectorProps) => {
  const methods = [
    {
      id: "pix" as const,
      name: "PIX",
      description: "Pagamento instantâneo",
      icon: Zap,
      badge: "Instantâneo",
      badgeColor: "bg-green-500",
    },
    {
      id: "credit" as const,
      name: "Cartão de Crédito",
      description: "Visa, Mastercard, Elo",
      icon: CreditCard,
      badge: "Parcelado",
      badgeColor: "bg-blue-500",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {methods.map((method) => {
        const Icon = method.icon;
        const isSelected = selectedMethod === method.id;
        
        return (
          <Card
            key={method.id}
            className={`cursor-pointer transition-all hover:shadow-md ${
              isSelected 
                ? "ring-2 ring-blue-500 border-blue-200" 
                : "hover:border-gray-300"
            }`}
            onClick={() => onMethodChange(method.id)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${isSelected ? "bg-blue-100" : "bg-gray-100"}`}>
                    <Icon className={`w-5 h-5 ${isSelected ? "text-blue-600" : "text-gray-600"}`} />
                  </div>
                  <div>
                    <h3 className={`font-medium ${isSelected ? "text-blue-900" : "text-gray-900"}`}>
                      {method.name}
                    </h3>
                    <p className="text-sm text-gray-600">{method.description}</p>
                  </div>
                </div>
                <Badge className={`${method.badgeColor} text-white`}>
                  {method.badge}
                </Badge>
              </div>
              
              {isSelected && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  Método selecionado
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
