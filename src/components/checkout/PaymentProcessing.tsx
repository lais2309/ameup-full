
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, CreditCard, Zap } from "lucide-react";

interface PaymentProcessingProps {
  paymentMethod: "pix" | "credit";
}

export const PaymentProcessing = ({ paymentMethod }: PaymentProcessingProps) => {
  const getIcon = () => {
    return paymentMethod === "pix" ? Zap : CreditCard;
  };

  const getMessage = () => {
    return paymentMethod === "pix" 
      ? "Gerando código PIX..." 
      : "Processando pagamento...";
  };

  const Icon = getIcon();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <div className="text-center space-y-6">
            <div className="relative">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <Icon className="w-8 h-8 text-blue-600" />
              </div>
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 absolute -bottom-1 -right-1" />
            </div>
            
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {getMessage()}
              </h3>
              <p className="text-gray-600">
                Aguarde um momento, estamos processando sua solicitação.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
