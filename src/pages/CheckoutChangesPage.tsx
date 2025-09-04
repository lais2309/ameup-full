import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Shield, Clock, Users, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PaymentMethodSelector } from "@/components/checkout/PaymentMethodSelector";
import { CreditCardForm } from "@/components/checkout/CreditCardForm";
import { PixPaymentForm } from "@/components/checkout/PixPaymentForm";
import { PaymentProcessing } from "@/components/checkout/PaymentProcessing";
import { SavedCardSelector } from "@/components/checkout/SavedCardSelector";
import { formatBRL, safeParsePrice } from "@/components/event-simulator/utils/priceUtils";
import { useTotalWithTax } from "@/hooks/useTotalWithTax";
import { applyPlatformTax } from "@/utils/priceWithTax";
import { calculateProductPriceWithRanges, findPriceRangeForGuests } from "@/components/event-simulator/utils/pricingRangeUtils";

type PaymentMethod = "pix" | "credit";
type ChangeType = "guests" | "hours";

interface EventData {
  id: string;
  guest_count: number;
  total_value: number;
  event_date: string;
  selected_suppliers: any;
  delivery_supplier: any;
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
}

interface SupplierProduct {
  id: string;
  name: string;
  price: number;
  special_pricing: boolean;
  special_price: any;
  event_hour_time?: number;
}

interface ChangeCalculation {
  changeType: ChangeType;
  originalValue: number;
  newValue: number;
  additionalAmount: number;
  guestsBefore?: number;
  guestsAfter?: number;
  hoursBefore?: number;
  hoursAfter?: number;
}

export default function CheckoutChangesPage() {
  const { eventId, supplierId, changeType } = useParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { calculateTotalWithTax, platformTax } = useTotalWithTax();
  
  const [event, setEvent] = useState<EventData | null>(null);
  const [supplier, setSupplier] = useState<any>(null);
  const [supplierProduct, setSupplierProduct] = useState<SupplierProduct | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>("pix");
  const [savedCards, setSavedCards] = useState<SavedCard[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showNewCardForm, setShowNewCardForm] = useState(false);
  
  // Change calculation states
  const [newGuestCount, setNewGuestCount] = useState<number>(0);
  const [newHourCount, setNewHourCount] = useState<number>(0);
  const [changeCalculation, setChangeCalculation] = useState<ChangeCalculation | null>(null);

  // Tax state
  const [currentTaxRate, setCurrentTaxRate] = useState<number>(0);
  const [currentInstallmentId, setCurrentInstallmentId] = useState<number>(1);
  const [currentCardBrand, setCurrentCardBrand] = useState<string>("");

  useEffect(() => {
    if (!eventId || !supplierId || !changeType) {
      navigate("/meus-eventos");
      return;
    }

    if (authLoading) return;
    
    if (!user?.id) {
      toast.error("Usuário não autenticado");
      navigate("/login");
      return;
    }

    fetchEventData();
    fetchSavedCards();
  }, [eventId, supplierId, changeType, user?.id, authLoading]);

  const fetchEventData = async () => {
    console.log('CheckoutChangesPage: Starting fetchEventData', { eventId, supplierId, changeType, userId: user?.id });
    
    try {
      // Fetch event
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .eq("user_id", user?.id)
        .eq("is_active", true)
        .maybeSingle();

      console.log('CheckoutChangesPage: Event fetch result', { eventData, eventError });

      if (eventError) throw eventError;
      if (!eventData) {
        console.error('CheckoutChangesPage: Event not found or access denied');
        toast.error("Evento não encontrado ou acesso negado");
        navigate("/meus-eventos");
        return;
      }

      console.log('CheckoutChangesPage: Event loaded successfully', eventData);
      setEvent(eventData);

      // Find supplier in delivery_supplier array
      const deliverySuppliers = Array.isArray(eventData.delivery_supplier) 
        ? eventData.delivery_supplier 
        : [];
      
      console.log('CheckoutChangesPage: Looking for supplier in delivery_supplier', { 
        supplierId, 
        deliverySuppliers, 
        totalSuppliers: deliverySuppliers.length 
      });
      
      const supplierData = deliverySuppliers.find((s: any) => s.supplier_id === supplierId);
      
      if (!supplierData) {
        console.error('CheckoutChangesPage: Supplier not found in event', { supplierId, availableSuppliers: deliverySuppliers.map((s: any) => s.supplier_id) });
        toast.error("Fornecedor não encontrado no evento");
        navigate("/meus-eventos");
        return;
      }

      console.log('CheckoutChangesPage: Supplier found', supplierData);
      setSupplier(supplierData);

      // Fetch supplier product data - get first active product for this supplier
      const { data: productData, error: productError } = await supabase
        .from("suppliers_product")
        .select("*")
        .eq("supplier_id", supplierId)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      console.log('CheckoutChangesPage: Product fetch result', { productData, productError, supplierId });

      if (productError) {
        console.error("Error fetching supplier product:", productError);
        toast.error("Erro ao carregar produto do fornecedor");
      } else if (productData) {
        console.log('CheckoutChangesPage: Product loaded successfully', productData);
        setSupplierProduct(productData);
      } else {
        console.warn('CheckoutChangesPage: No product found for supplier, using fallback');
        // Create a fallback product structure
        setSupplierProduct({
          id: supplierId || '',
          name: (supplierData as any)?.supplier_name || 'Produto',
          price: 0,
          special_pricing: false,
          special_price: null,
          event_hour_time: 4
        });
      }

      // Initialize change values from URL or fallback to event data
      const urlParams = new URLSearchParams(window.location.search);
      const newValueFromUrl = urlParams.get('newValue');
      
      console.log('CheckoutChangesPage: Initializing values', { 
        changeType, 
        newValueFromUrl, 
        currentGuests: eventData.guest_count,
        currentHours: productData?.event_hour_time || 4
      });
      
      if (changeType === "guests") {
        const guestValue = newValueFromUrl ? parseInt(newValueFromUrl) : eventData.guest_count;
        setNewGuestCount(guestValue);
        console.log('CheckoutChangesPage: Set guest count to', guestValue);
      } else if (changeType === "hours") {
        const hourValue = newValueFromUrl ? parseInt(newValueFromUrl) : (productData?.event_hour_time || 4);
        setNewHourCount(hourValue);
        console.log('CheckoutChangesPage: Set hour count to', hourValue);
      }

    } catch (error) {
      console.error("CheckoutChangesPage: Error fetching event data:", error);
      toast.error("Erro ao carregar dados do evento");
      navigate("/meus-eventos");
    } finally {
      console.log('CheckoutChangesPage: Setting loading to false');
      setIsLoading(false);
    }
  };

  const fetchSavedCards = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await supabase
        .from("profiles_payments")
        .select("id, last_four_numers, validate, holder_name, flag")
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

  const findPriceRangeForGuests = (specialPrice: any, guestCount: number) => {
    if (!specialPrice || !Array.isArray(specialPrice)) return null;
    
    return specialPrice.find((range: any) => 
      guestCount >= range.minGuests && guestCount <= range.maxGuests
    );
  };

  const calculateGuestChange = (newGuests: number) => {
    if (!event || !supplier || !supplierProduct || !platformTax) return null;

    let originalTotalBase = 0;
    let newTotalBase = 0;

    if (supplierProduct.special_pricing && supplierProduct.special_price) {
      // Calculate with special pricing ranges
      const originalRange = findPriceRangeForGuests(supplierProduct.special_price, event.guest_count);
      const newRange = findPriceRangeForGuests(supplierProduct.special_price, newGuests);

      if (!originalRange || !newRange) {
        toast.error("Faixa de preços não encontrada para a quantidade de convidados");
        return null;
      }

      originalTotalBase = originalRange.pricePerPerson * event.guest_count;
      newTotalBase = newRange.pricePerPerson * newGuests;
    } else {
      // Calculate with regular pricing
      const pricePerPerson = safeParsePrice(supplierProduct.price);
      originalTotalBase = pricePerPerson * event.guest_count;
      newTotalBase = pricePerPerson * newGuests;
    }

    // Apply platform tax to get the values the customer actually paid/will pay
    const originalTotalWithTax = applyPlatformTax(originalTotalBase, platformTax);
    const newTotalWithTax = applyPlatformTax(newTotalBase, platformTax);
    
    const additionalAmount = newTotalWithTax - originalTotalWithTax;

    if (additionalAmount <= 0) {
      toast.error("Não é possível reduzir o número de convidados. Entre em contato com o suporte.");
      return null;
    }

    console.log('💰 [Guest Change] Calculation results:', {
      originalGuests: event.guest_count,
      newGuests,
      originalTotalBase: `R$ ${originalTotalBase.toFixed(2)}`,
      newTotalBase: `R$ ${newTotalBase.toFixed(2)}`,
      originalTotalWithTax: `R$ ${originalTotalWithTax.toFixed(2)}`,
      newTotalWithTax: `R$ ${newTotalWithTax.toFixed(2)}`,
      additionalAmount: `R$ ${additionalAmount.toFixed(2)}`,
      platformTax: `${platformTax}%`
    });

    return {
      changeType: "guests" as ChangeType,
      originalValue: originalTotalWithTax,
      newValue: newTotalWithTax,
      additionalAmount: additionalAmount,
      guestsBefore: event.guest_count,
      guestsAfter: newGuests
    };
  };

  const calculateHourChange = (newHours: number) => {
    if (!event || !supplier || !supplierProduct || !platformTax) return null;

    const currentHours = supplierProduct.event_hour_time || 4;
    
    if (newHours <= currentHours) {
      toast.error("Não é possível reduzir o tempo de festa. Entre em contato com o suporte.");
      return null;
    }

    // Calculate base price using the same logic as guest change
    let basePriceWithoutTax = 0;
    
    if (supplierProduct.special_pricing && supplierProduct.special_price) {
      // Calculate with special pricing ranges
      const priceRange = findPriceRangeForGuests(supplierProduct.special_price, event.guest_count);
      
      if (!priceRange) {
        toast.error("Faixa de preços não encontrada para a quantidade de convidados");
        return null;
      }
      
      basePriceWithoutTax = priceRange.pricePerPerson * event.guest_count;
    } else {
      // Calculate with regular pricing
      const pricePerPerson = safeParsePrice(supplierProduct.price);
      basePriceWithoutTax = pricePerPerson * event.guest_count;
    }

    // Calculate hourly rate (divide base price by ACTUAL contracted hours)
    const pricePerHour = basePriceWithoutTax / currentHours;
    
    const additionalHours = newHours - currentHours;
    const additionalAmountBase = additionalHours * pricePerHour;

    // Apply platform tax to get the values the customer actually paid/will pay
    const originalTotalWithTax = applyPlatformTax(basePriceWithoutTax, platformTax);
    const newTotalWithTax = applyPlatformTax(basePriceWithoutTax + additionalAmountBase, platformTax);
    
    const additionalAmount = newTotalWithTax - originalTotalWithTax;

    console.log('💰 [Hour Change] Calculation results:', {
      currentHours,
      newHours,
      guestCount: event.guest_count,
      basePriceWithoutTax: `R$ ${basePriceWithoutTax.toFixed(2)}`,
      pricePerHour: `R$ ${pricePerHour.toFixed(2)}`,
      additionalHours,
      additionalAmountBase: `R$ ${additionalAmountBase.toFixed(2)}`,
      originalTotalWithTax: `R$ ${originalTotalWithTax.toFixed(2)}`,
      newTotalWithTax: `R$ ${newTotalWithTax.toFixed(2)}`,
      additionalAmount: `R$ ${additionalAmount.toFixed(2)}`,
      platformTax: `${platformTax}%`,
      specialPricing: supplierProduct.special_pricing
    });

    return {
      changeType: "hours" as ChangeType,
      originalValue: originalTotalWithTax,
      newValue: newTotalWithTax,
      additionalAmount: additionalAmount,
      hoursBefore: currentHours,
      hoursAfter: newHours
    };
  };

  // This useEffect is now handled in fetchEventData to avoid duplicate initialization

  useEffect(() => {
    console.log('CheckoutChangesPage: Calculating changes', { 
      changeType, 
      newGuestCount, 
      newHourCount, 
      hasEvent: !!event, 
      hasSupplier: !!supplier, 
      hasProduct: !!supplierProduct 
    });
    
    if (changeType === "guests" && newGuestCount > 0 && event && supplier && supplierProduct) {
      const calculation = calculateGuestChange(newGuestCount);
      console.log('CheckoutChangesPage: Guest calculation result', calculation);
      setChangeCalculation(calculation);
    } else if (changeType === "hours" && newHourCount > 0 && event && supplier && supplierProduct) {
      const calculation = calculateHourChange(newHourCount);
      console.log('CheckoutChangesPage: Hour calculation result', calculation);
      setChangeCalculation(calculation);
    }
  }, [newGuestCount, newHourCount, event, supplier, supplierProduct, changeType]);

  const handlePaymentSubmit = async (paymentData?: any) => {
    if (!event || !changeCalculation) return;
    
    setIsProcessing(true);
    try {
      let finalPaymentData = paymentData;

      // Handle saved card payment
      if (selectedPaymentMethod === "credit" && selectedCardId && !paymentData) {
        const selectedCard = savedCards.find(c => c.id === selectedCardId);
        if (!selectedCard) {
          toast.error("Cartão selecionado não encontrado");
          setIsProcessing(false);
          return;
        }

        const { data: savedCardData, error: cardError } = await supabase
          .from("profiles_payments")
          .select("card_encrypted")
          .eq("id", selectedCardId)
          .eq("profiles_id", user?.id)
          .single();

        if (cardError || !savedCardData?.card_encrypted) {
          toast.error("Erro ao carregar dados do cartão");
          setIsProcessing(false);
          return;
        }

        finalPaymentData = {
          savedCardId: selectedCardId,
          isSavedCard: true,
          encryptedCard: savedCardData.card_encrypted
        };
      } else if (selectedPaymentMethod === "credit" && paymentData) {
        // Save new card data
        const saved = await savePaymentData(paymentData);
        if (!saved) {
          setIsProcessing(false);
          return;
        }
      }

      // Process payment with change data
      const { data, error } = await supabase.functions.invoke("process-payment", {
        body: {
          eventId: event.id,
          paymentMethod: selectedPaymentMethod,
          paymentData: finalPaymentData,
          amount: changeCalculation.additionalAmount,
          changeType: changeType,
          supplierId: supplierId,
          changeData: changeCalculation
        }
      });

      if (error) throw error;

      if (selectedPaymentMethod === "pix") {
        toast.success("PIX gerado com sucesso! Escaneie o QR code para pagar.");
      } else {
        toast.success("Alteração processada com sucesso!");
        navigate("/meus-eventos");
      }
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Erro ao processar pagamento. Tente novamente.");
    } finally {
      setIsProcessing(false);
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

  const handleSavedCardPayment = () => {
    if (selectedCardId) {
      handlePaymentSubmit();
    }
  };

  const handleTaxChange = (taxRate: number, installmentId: number, cardBrand: string) => {
    setCurrentTaxRate(taxRate);
    setCurrentInstallmentId(installmentId);
    setCurrentCardBrand(cardBrand);
  };

  const handleBack = () => {
    navigate("/meus-eventos");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse">Carregando dados da alteração...</div>
      </div>
    );
  }

  if (!event || !supplier) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-lg font-medium">Erro ao carregar dados</div>
          <div className="text-gray-600">
            {!event && "Evento não encontrado"}
            {!supplier && "Fornecedor não encontrado"}
          </div>
          <Button onClick={handleBack} variant="outline">
            Voltar aos Meus Eventos
          </Button>
        </div>
      </div>
    );
  }

  if (!changeCalculation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-pulse">Calculando alterações...</div>
          <div className="text-sm text-gray-600">
            Processando alteração de {changeType === "guests" ? "convidados" : "horas"}
          </div>
        </div>
      </div>
    );
  }

  if (isProcessing) {
    return <PaymentProcessing paymentMethod={selectedPaymentMethod} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={handleBack} className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Voltar aos Meus Eventos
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
            {/* Change Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {changeType === "guests" ? <Users className="w-5 h-5" /> : <Timer className="w-5 h-5" />}
                  {changeType === "guests" ? "Alteração de Convidados" : "Alteração de Tempo"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Fornecedor:</span>
                      <span className="font-medium">{supplier.supplier_name}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Antes</div>
                      <div className="font-medium">
                        {changeType === "guests" ? 
                          `${changeCalculation.guestsBefore} convidados` : 
                          `${changeCalculation.hoursBefore}h de festa`
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatBRL(changeCalculation.originalValue)}
                      </div>
                    </div>
                    
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <div className="text-sm text-muted-foreground mb-1">Depois</div>
                      <div className="font-medium">
                        {changeType === "guests" ? 
                          `${changeCalculation.guestsAfter} convidados` : 
                          `${changeCalculation.hoursAfter}h de festa`
                        }
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {formatBRL(changeCalculation.newValue)}
                      </div>
                    </div>
                  </div>

                  {changeType === "guests" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nova quantidade de convidados:</label>
                      <input
                        type="number"
                        min={event.guest_count + 1}
                        value={newGuestCount}
                        onChange={(e) => setNewGuestCount(parseInt(e.target.value) || 0)}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      />
                    </div>
                  )}

                  {changeType === "hours" && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nova duração (horas):</label>
                      <input
                        type="number"
                        min={(supplierProduct?.event_hour_time || 4) + 1}
                        value={newHourCount}
                        onChange={(e) => setNewHourCount(parseInt(e.target.value) || 0)}
                        className="w-full p-2 border border-gray-300 rounded-md"
                      />
                    </div>
                  )}

                  <Separator />
                  
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Valor adicional a pagar:</span>
                    <Badge variant="outline" className="text-lg font-bold">
                      {formatBRL(changeCalculation.additionalAmount)}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payment Method */}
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

            {/* Payment Form */}
            {selectedPaymentMethod === "credit" ? (
              <div className="space-y-4">
                {savedCards.length > 0 && !showNewCardForm ? (
                  <SavedCardSelector
                    savedCards={savedCards}
                    selectedCardId={selectedCardId}
                    onSelectCard={setSelectedCardId}
                    onUseNewCard={() => setShowNewCardForm(true)}
                    onTaxChange={handleTaxChange}
                  />
                ) : (
                  <CreditCardForm
                    onSubmit={handlePaymentSubmit}
                    isLoading={isProcessing}
                    onTaxChange={handleTaxChange}
                  />
                )}
                
                {savedCards.length > 0 && showNewCardForm && (
                  <Button 
                    variant="outline" 
                    onClick={() => setShowNewCardForm(false)} 
                    className="w-full"
                  >
                    Voltar para Cartões Salvos
                  </Button>
                )}

                {selectedCardId && !showNewCardForm && (
                  <Button 
                    onClick={handleSavedCardPayment} 
                    disabled={isProcessing} 
                    className="w-full"
                  >
                    {isProcessing ? "Processando..." : "Finalizar Pagamento"}
                  </Button>
                )}
              </div>
            ) : (
              <PixPaymentForm 
                onSubmit={handlePaymentSubmit} 
                isLoading={isProcessing} 
                eventId={eventId!}
              />
            )}

            {/* Security Info */}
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

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Resumo da Alteração</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Evento:</span>
                    <span>{event.party_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Fornecedor:</span>
                    <span>{supplier.supplier_name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Tipo:</span>
                    <span>{changeType === "guests" ? "Convidados" : "Horas"}</span>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  {currentTaxRate > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Taxa de parcelamento ({currentTaxRate}%):</span>
                      <span>{formatBRL(changeCalculation.additionalAmount * currentTaxRate / 100)}</span>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div className="flex justify-between font-medium">
                  <span>Total a pagar:</span>
                  <span>{formatBRL(changeCalculation.additionalAmount * (1 + currentTaxRate / 100))}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}