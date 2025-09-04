import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Shield, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PaymentMethodSelector } from "@/components/checkout/PaymentMethodSelector";
import { CreditCardForm } from "@/components/checkout/CreditCardForm";
import { PixPaymentForm } from "@/components/checkout/PixPaymentForm";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { PaymentProcessing } from "@/components/checkout/PaymentProcessing";
import { SavedCardSelector } from "@/components/checkout/SavedCardSelector";
import { usePagBankPixPayment } from '@/hooks/usePagBankPixPayment';
import { usePagBankCreditPayment } from '@/hooks/usePagBankCreditPayment';

type PaymentMethod = "pix" | "credit";

interface EventData {
  id: string;
  guest_count: number;
  total_value: number;
  event_date: string;
  selected_suppliers: any;
  status: string;
  payment_method: string;
  party_name: string;
  event_type: string;
  user_id: string;
}

interface SavedCard {
  id: string;
  last_four_numers: number;
  validate: string;
  holder_name: string;
  flag?: string;
  holder_tax_id?: string;
  card_encrypted?: string;
}

export default function CheckoutPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  
  const [eventData, setEventData] = useState<EventData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [savedCards, setSavedCards] = useState<SavedCard[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showNewCardForm, setShowNewCardForm] = useState(false);

  // Tax state
  const [taxRate, setTaxRate] = useState<number>(0);
  const [installmentId, setInstallmentId] = useState<number>(1);
  const [cardBrand, setCardBrand] = useState<string>("");
  
  // Tax ID state for PIX
  const [taxIdFormData, setTaxIdFormData] = useState({
    taxId: "",
    documentType: "cpf" as "cpf" | "cnpj"
  });

  // Payment hooks
  const { processPixPayment, isProcessing: isPixProcessing } = usePagBankPixPayment();
  const { processCreditCardPayment, isProcessing: isCreditProcessing } = usePagBankCreditPayment();

  useEffect(() => {
    if (!eventId) {
      navigate("/");
      return;
    }

    if (authLoading) {
      return;
    }
    
    if (!user?.id) {
      toast.error("Usuário não autenticado");
      navigate("/login");
      return;
    }
    
    fetchEvent();
    fetchSavedCards();
  }, [eventId, user?.id, authLoading]);

  const fetchEvent = async () => {
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .eq("user_id", user?.id)
        .eq("is_active", true)
        .single();

      if (error) throw error;
      
      if (!data) {
        toast.error("Evento não encontrado");
        navigate("/");
        return;
      }
      
      setEventData(data);
    } catch (error) {
      console.error("Error fetching event:", error);
      toast.error("Erro ao carregar dados do evento");
      navigate("/");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSavedCards = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from("profiles_payments")
        .select("id, last_four_numers, validate, holder_name, flag, holder_tax_id, card_encrypted")
        .eq("profiles_id", user.id)
        .eq("status", "ativo")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      setSavedCards(data || []);

      if (data && data.length > 0) {
        setShowNewCardForm(false);
      } else {
        setShowNewCardForm(true);
      }
    } catch (error) {
      console.error("Error fetching saved cards:", error);
    }
  };

  const savePaymentData = async (paymentData: any) => {
    if (!user || selectedPaymentMethod !== "credit") return true;
    
    try {
      const lastFourNumbers = paymentData.cardNumber.slice(-4);
      const validateDate = `${paymentData.expiryMonth}/${paymentData.expiryYear.slice(-2)}`;

      const { data, error } = await supabase.functions.invoke('save-payment-data', {
        body: {
          holder_name: paymentData.cardName,
          holder_tax_id: paymentData.holderTaxId,
          last_four_numbers: lastFourNumbers,
          validate: validateDate,
          installments: paymentData.installments,
          card_encrypted: paymentData.encryptedCard,
          flag: paymentData.cardBrand || ''
        }
      });
      
      if (error) {
        console.error("Error saving payment data:", error);
        toast.error("Erro ao salvar dados de pagamento");
        return false;
      }
      
      return true;
    } catch (error) {
      console.error("Error in savePaymentData:", error);
      toast.error("Erro ao salvar dados de pagamento");
      return false;
    }
  };

  const handlePaymentSubmit = async (paymentData?: any) => {
    if (!eventData || !user) return;
    
    setIsProcessingPayment(true);
    
    try {
      let result;
      
      if (selectedPaymentMethod === 'pix') {
        // PIX Payment
        result = await processPixPayment(
          eventData.id, 
          { taxId: paymentData.taxId, documentType: paymentData.documentType }
        );
        
        if (result.success && result.qrCode) {
          console.log('PIX payment successful');
          navigate('/meus-eventos');
        } else {
          throw new Error(result.error || 'Erro no pagamento PIX');
        }
      } else if (selectedPaymentMethod === 'credit') {
        // Credit Card Payment
        if (!paymentData) {
          toast.error("Dados do cartão não fornecidos");
          return;
        }

        // Salvar dados do cartão se necessário (cartão novo)
        if (paymentData.encryptedCard && paymentData.type !== 'saved') {
          await savePaymentData(paymentData);
        }

        // Processar pagamento com cartão usando novo hook
        const taxIdToUse = paymentData.holderTaxId || taxIdFormData.taxId;
        const documentTypeToUse = taxIdToUse?.replace(/\D/g, '').length === 11 ? 'cpf' : 'cnpj';
        
        console.log('🔍 [Checkout] Credit card payment data:', {
          hasPaymentData: !!paymentData,
          taxIdSource: paymentData.holderTaxId ? 'paymentData' : 'taxIdFormData', 
          taxIdToUse: taxIdToUse,
          documentTypeToUse: documentTypeToUse
        });
        
        result = await processCreditCardPayment(
          eventData.id,
          paymentData,
          { taxId: taxIdToUse, documentType: documentTypeToUse }
        );

        if (result.success) {
          console.log('Credit card payment successful');
          navigate('/meus-eventos');
        } else {
          throw new Error(result.error || 'Erro no pagamento com cartão');
        }
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      toast.error(error.message || 'Tente novamente ou entre em contato com o suporte');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const [tempTaxIds, setTempTaxIds] = useState<Record<string, string>>({});

  const handleSavedCardPayment = () => {
    if (!selectedCardId) return;
    
    const selectedCard = savedCards.find(card => card.id === selectedCardId);
    if (!selectedCard) return;

    // Usar tax_id temporário se cartão não tem um salvo
    const holderTaxId = selectedCard.holder_tax_id || tempTaxIds[selectedCardId] || taxIdFormData.taxId;
    
    if (!holderTaxId) {
      toast.error("CPF/CNPJ é obrigatório para continuar");
      return;
    }

    const savedCardData = {
      type: "saved" as const,
      cardId: selectedCardId,
      cardName: selectedCard.holder_name,
      holderTaxId: holderTaxId,
      installments: installmentId.toString(),
      cardBrand: selectedCard.flag || 'visa',
      encryptedCard: selectedCard.card_encrypted
    };

    console.log('🔍 [Checkout] Saved card payment data:', {
      cardId: selectedCardId,
      hasHolderTaxId: !!holderTaxId,
      taxIdSource: selectedCard.holder_tax_id ? 'saved' : 'temporary',
      holderTaxId: holderTaxId
    });

    handlePaymentSubmit(savedCardData);
  };

  const handleTaxIdUpdate = (cardId: string, taxId: string) => {
    setTempTaxIds(prev => ({
      ...prev,
      [cardId]: taxId
    }));
  };

  const handleTaxChange = (taxRateValue: number, installmentIdValue: number, cardBrandValue: string) => {
    setTaxRate(taxRateValue);
    setInstallmentId(installmentIdValue);
    setCardBrand(cardBrandValue);
  };

  const handleBack = () => {
    navigate("/infos-festa");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse">Carregando dados do pagamento...</div>
      </div>
    );
  }

  if (!eventData) {
    return null;
  }

  if (isProcessingPayment && selectedPaymentMethod) {
    return <PaymentProcessing paymentMethod={selectedPaymentMethod} />;
  }

  const totalWithTax = eventData.total_value * (1 + (taxRate / 100));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={handleBack} className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-600" />
              <span className="text-sm text-gray-600">Pagamento Seguro</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Formulário de Pagamento */}
          <div className="lg:col-span-2 space-y-6">
            {/* Método de Pagamento */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Método de Pagamento
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PaymentMethodSelector 
                  selectedMethod={selectedPaymentMethod} 
                  onMethodChange={setSelectedPaymentMethod} 
                />
              </CardContent>
            </Card>

            {/* Formulário baseado no método selecionado */}
            {selectedPaymentMethod ? (
              selectedPaymentMethod === "credit" ? (
                <div className="space-y-4">
                  {savedCards.length > 0 && !showNewCardForm ? (
                    <SavedCardSelector 
                      savedCards={savedCards} 
                      selectedCardId={selectedCardId} 
                      onSelectCard={setSelectedCardId} 
                      onUseNewCard={() => setShowNewCardForm(true)} 
                      onTaxChange={handleTaxChange} 
                      onTaxIdUpdate={handleTaxIdUpdate}
                    />
                  ) : (
                    <CreditCardForm 
                      onSubmit={handlePaymentSubmit} 
                      isLoading={isProcessingPayment || isPixProcessing || isCreditProcessing}
                      onTaxChange={handleTaxChange} 
                    />
                  )}
                  
                  {savedCards.length > 0 && showNewCardForm && (
                    <Button variant="outline" onClick={() => setShowNewCardForm(false)} className="w-full">
                      Voltar para Cartões Salvos
                    </Button>
                  )}

                  {selectedCardId && !showNewCardForm && (
                    <Button 
                      onClick={handleSavedCardPayment} 
                      disabled={isProcessingPayment || isPixProcessing || isCreditProcessing}
                      className="w-full"
                    >
                      {(isProcessingPayment || isPixProcessing || isCreditProcessing) ? "Processando..." : "Finalizar Pagamento"}
                    </Button>
                  )}
                </div>
              ) : (
                <PixPaymentForm 
                  onSubmit={handlePaymentSubmit} 
                  isLoading={isProcessingPayment || isPixProcessing || isCreditProcessing}
                  eventId={eventId!} 
                />
              )
            ) : (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-blue-900 font-medium mb-2">Selecione um método de pagamento</p>
                    <p className="text-blue-700 text-sm">Escolha como deseja pagar para continuar com o checkout.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Informações de Segurança */}
            <Card className="bg-orange-50 border-orange-200">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-orange-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-orange-900 mb-1">
                      Seus dados estão protegidos
                    </h3>
                    <p className="text-sm text-orange-700">
                      Utilizamos criptografia de ponta para garantir a segurança das suas informações de pagamento.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resumo do Pedido */}
          <div className="lg:col-span-1">
            <OrderSummary 
              event={eventData} 
              taxRate={taxRate} 
              installmentId={installmentId} 
              cardBrand={cardBrand} 
              paymentMethod={selectedPaymentMethod} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}