
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Zap, Copy, QrCode, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { TaxIdForm } from "./TaxIdForm";
import { usePagBankPixPayment } from "@/hooks/usePagBankPixPayment";

interface PixPaymentFormProps {
  onSubmit: (data: any) => void;
  isLoading: boolean;
  eventId: string;
}

export const PixPaymentForm = ({ onSubmit, isLoading, eventId }: PixPaymentFormProps) => {
  const [pixCode, setPixCode] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [timeLeft, setTimeLeft] = useState(15 * 60); // 15 minutes in seconds
  const [isPaid, setIsPaid] = useState(false);
  const [showTaxIdForm, setShowTaxIdForm] = useState(true);
  const [taxIdData, setTaxIdData] = useState<{ taxId: string; documentType: "cpf" | "cnpj" } | null>(null);
  const [pixOrderData, setPixOrderData] = useState<any>(null);
  
  const { processPixPayment, isProcessing: isProcessingPix } = usePagBankPixPayment();

  // Update PIX code when order data is available
  useEffect(() => {
    if (pixOrderData?.qrCode) {
      // Use the text from PagBank response for copy/paste
      setPixCode(pixOrderData.qrCode.text);
      
      // Find QR Code image URL from PagBank response links
      const qrCodeLink = pixOrderData.qrCode.links?.find((link: any) => link.rel === "QRCODE.PNG");
      if (qrCodeLink?.href) {
        setQrCodeUrl(qrCodeLink.href);
      } else {
        // Fallback to generated QR code if PagBank doesn't provide the image
        setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixOrderData.qrCode.text)}`);
      }
      
      // Calculate time left based on expiration date
      const expirationDate = new Date(pixOrderData.qrCode.expirationDate);
      const now = new Date();
      const timeLeftSeconds = Math.max(0, Math.floor((expirationDate.getTime() - now.getTime()) / 1000));
      setTimeLeft(timeLeftSeconds);
      
      console.log('🕐 [PIX Form] PIX code generated:', {
        hasQrCode: !!pixOrderData.qrCode.text,
        qrCodeImageUrl: qrCodeLink?.href || 'fallback',
        expirationDate: pixOrderData.qrCode.expirationDate,
        timeLeftMinutes: Math.floor(timeLeftSeconds / 60)
      });
    }
  }, [pixOrderData]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          toast.error("Tempo do PIX expirou. Gere um novo código.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const copyPixCode = async () => {
    try {
      await navigator.clipboard.writeText(pixCode);
      toast.success("Código PIX copiado!");
    } catch (err) {
      toast.error("Erro ao copiar código");
    }
  };

  const handleTaxIdSubmit = async (data: { taxId: string; documentType: "cpf" | "cnpj" }) => {
    setTaxIdData(data);
    setShowTaxIdForm(false);
    
    // Process PIX payment with real PagBank integration
    console.log('🚀 [PIX Form] Starting PIX payment process with tax ID:', data);
    
    const result = await processPixPayment(eventId, data);
    
    if (result.success && result.qrCode) {
      setPixOrderData(result);
      toast.success("PIX gerado com sucesso! Escaneie o QR Code para pagar.");
    } else {
      toast.error(result.error || "Erro ao gerar PIX. Tente novamente.");
      setShowTaxIdForm(true); // Voltar para o formulário em caso de erro
    }
  };

  const handleGeneratePix = async () => {
    if (taxIdData) {
      console.log('🔄 [PIX Form] Regenerating PIX with existing tax ID');
      const result = await processPixPayment(eventId, taxIdData);
      
      if (result.success && result.qrCode) {
        setPixOrderData(result);
        toast.success("PIX gerado com sucesso!");
      } else {
        toast.error(result.error || "Erro ao gerar PIX. Tente novamente.");
      }
    } else {
      setShowTaxIdForm(true);
    }
  };

  const handleCheckPayment = () => {
    // Simulate payment check - in real app, this would call the payment gateway
    setTimeout(() => {
      setIsPaid(true);
      toast.success("Pagamento confirmado!");
    }, 1000);
  };

  if (isPaid) {
    return (
      <Card className="bg-green-50 border-green-200">
        <CardContent className="pt-6">
          <div className="text-center">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-green-900 mb-2">
              Pagamento Confirmado!
            </h3>
            <p className="text-green-700">
              Seu pagamento PIX foi processado com sucesso.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show tax ID form first
  if (showTaxIdForm) {
    return <TaxIdForm onSubmit={handleTaxIdSubmit} isLoading={isLoading || isProcessingPix} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Pagamento PIX
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!pixCode ? (
          <div className="text-center py-8">
            <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Gerar Código PIX
            </h3>
            <p className="text-gray-600 mb-6">
              Clique no botão abaixo para gerar seu código PIX
            </p>
            <Button 
              onClick={handleGeneratePix} 
              disabled={isLoading || isProcessingPix}
              size="lg"
              className="bg-green-600 hover:bg-green-700"
            >
              <Zap className="w-4 h-4 mr-2" />
              {isLoading || isProcessingPix ? "Gerando..." : "Gerar PIX"}
            </Button>
          </div>
        ) : (
          <>
            {/* Timer */}
            <div className="flex items-center justify-center gap-2 p-3 bg-orange-50 rounded-lg">
              <Clock className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-medium text-orange-800">
                Tempo restante: {formatTime(timeLeft)}
              </span>
            </div>

            {/* QR Code */}
            <div className="text-center">
              <h3 className="text-lg font-medium mb-4">Escaneie o QR Code</h3>
              <div className="inline-block p-4 bg-white rounded-lg shadow-sm border">
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code PIX" 
                  className="w-48 h-48 mx-auto"
                />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Use o app do seu banco para escanear
              </p>
            </div>

            <Separator />

            {/* PIX Code */}
            <div>
              <h4 className="font-medium mb-2">Ou copie o código PIX:</h4>
              <div className="flex gap-2">
                <div className="flex-1 p-3 bg-gray-50 rounded-lg border font-mono text-sm break-all">
                  {pixCode}
                </div>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={copyPixCode}
                  className="shrink-0"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Como pagar:</h4>
              <ol className="text-sm text-blue-800 space-y-1">
                <li>1. Abra o app do seu banco</li>
                <li>2. Escolha a opção PIX</li>
                <li>3. Escaneie o QR Code ou cole o código</li>
                <li>4. Confirme o pagamento</li>
              </ol>
            </div>

            <Button 
              onClick={handleCheckPayment}
              variant="outline"
              className="w-full"
            >
              Verificar Pagamento
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
