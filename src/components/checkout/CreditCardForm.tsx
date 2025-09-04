
import React, { useState, useEffect } from "react";
import InputMask from "react-input-mask";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, Lock, CheckCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { usePagBankIntegration } from "@/hooks/usePagBankIntegration";
import { useTaxCheckout } from "@/hooks/useTaxCheckout";

interface CreditCardFormProps {
  onSubmit: (data: any) => void;
  isLoading: boolean;
  onTaxChange?: (taxRate: number, installmentId: number, cardBrand: string) => void;
}

export const CreditCardForm = ({ onSubmit, isLoading, onTaxChange }: CreditCardFormProps) => {
  const { processCardEncryption, isProcessing } = usePagBankIntegration();
  const { getInstallmentOptions, getTaxByInstallment, isLoading: taxLoading } = useTaxCheckout();
  const [formData, setFormData] = useState({
    cardNumber: "",
    cardName: "",
    holderTaxId: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
    installments: "1",
  });
  
  const [cardBrand, setCardBrand] = useState<string>("");

  // Função para detectar a bandeira do cartão
  const detectCardBrand = (cardNumber: string) => {
    const sanitized = cardNumber.replace(/\D/g, '');
    
    if (sanitized.length < 4) return "";
    
    // Visa
    if (/^4[0-9]{12}(?:[0-9]{3})?$/.test(sanitized)) {
      return "Visa";
    }
    // MasterCard
    if (/^5[1-5][0-9]{14}$/.test(sanitized) || /^2[2-7][0-9]{14}$/.test(sanitized)) {
      return "MasterCard";
    }
    // Hipercard
    if (/^(606282\d{10}(\d{3})?)|(3841\d{15})$/.test(sanitized)) {
      return "Hipercard";
    }
    // Elo
    if (/^4011(78|79)|^43(1274|8935)|^45(1416|7393|763(1|2))|^504175|^627780|^63(6297|6368|6369)|(65003[5-9]|65004[0-9]|65005[01])|(65040[5-9]|6504[1-3][0-9])|(65048[5-9]|65049[0-9]|6505[0-2][0-9]|65053[0-8])|(65054[1-9]|6505[5-8][0-9]|65059[0-8])|(65070[0-9]|65071[0-8])|(65072[0-7])|(65090[1-9]|6509[1-6][0-9]|65097[0-8])|(65165[2-9]|6516[67][0-9])|(65500[0-9]|65501[0-9])|(65502[1-9]|6550[34][0-9]|65505[0-8])|^(506699|5067[0-6][0-9]|50677[0-8])|^(509[0-8][0-9]{2}|5099[0-8][0-9]|50999[0-9])|^65003[1-3]|^(65003[5-9]|65004\d|65005[0-1])|^(65040[5-9]|6504[1-3]\d)|^(65048[5-9]|65049\d|6505[0-2]\d|65053[0-8])|^(65054[1-9]|6505[5-8]\d|65059[0-8])|^(65070\d|65071[0-8])|^65072[0-7]|^(65090[1-9]|65091\d|650920)|^(65165[2-9]|6516[6-7]\d)|^(65500\d|65501\d)|^(65502[1-9]|6550[3-4]\d|65505[0-8])/.test(sanitized)) {
      return "Elo";
    }
    
    return sanitized.length >= 13 ? "Demais bandeiras" : "";
  };

  // Salvar bandeira no cache
  const saveCardBrandToCache = (brand: string) => {
    if (brand) {
      try {
        sessionStorage.setItem('detectedCardBrand', brand);
      } catch (error) {
        console.log('Erro ao salvar bandeira no cache:', error);
      }
    }
  };

  // Effect para detectar bandeira quando o número do cartão mudar
  useEffect(() => {
    const brand = detectCardBrand(formData.cardNumber);
    setCardBrand(brand);
    saveCardBrandToCache(brand);
    
    // Reset installments when card brand changes
    if (brand !== cardBrand) {
      setFormData(prev => ({ ...prev, installments: "1" }));
    }
  }, [formData.cardNumber]);

  // Effect para notificar mudança de taxa quando installment ou bandeira mudar
  useEffect(() => {
    if (cardBrand && formData.installments && onTaxChange) {
      const taxRate = getTaxByInstallment(parseInt(formData.installments), cardBrand);
      onTaxChange(taxRate, parseInt(formData.installments), cardBrand);
    }
  }, [cardBrand, formData.installments, onTaxChange, getTaxByInstallment]);

  const installmentOptions = getInstallmentOptions(cardBrand);

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];
    
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    
    if (parts.length) {
      return parts.join(" ");
    } else {
      return v;
    }
  };

  const validateCPF = (cpf: string): boolean => {
    const cleanCpf = cpf.replace(/\D/g, '');
    if (cleanCpf.length !== 11) return false;
    
    // Verifica sequências repetidas
    if (/^(\d)\1{10}$/.test(cleanCpf)) return false;
    
    // Valida dígitos verificadores
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCpf[i]) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    if (remainder !== parseInt(cleanCpf[9])) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCpf[i]) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10) remainder = 0;
    return remainder === parseInt(cleanCpf[10]);
  };

  const validateCNPJ = (cnpj: string): boolean => {
    const cleanCnpj = cnpj.replace(/\D/g, '');
    if (cleanCnpj.length !== 14) return false;
    
    // Verifica sequências repetidas
    if (/^(\d)\1{13}$/.test(cleanCnpj)) return false;
    
    // Valida primeiro dígito
    let sum = 0;
    let weight = 2;
    for (let i = 11; i >= 0; i--) {
      sum += parseInt(cleanCnpj[i]) * weight;
      weight = weight === 9 ? 2 : weight + 1;
    }
    let remainder = sum % 11;
    const digit1 = remainder < 2 ? 0 : 11 - remainder;
    if (digit1 !== parseInt(cleanCnpj[12])) return false;
    
    // Valida segundo dígito
    sum = 0;
    weight = 2;
    for (let i = 12; i >= 0; i--) {
      sum += parseInt(cleanCnpj[i]) * weight;
      weight = weight === 9 ? 2 : weight + 1;
    }
    remainder = sum % 11;
    const digit2 = remainder < 2 ? 0 : 11 - remainder;
    return digit2 === parseInt(cleanCnpj[13]);
  };

  const validateCard = () => {
    if (formData.cardNumber.replace(/\s/g, "").length < 16) {
      toast({
        title: "Erro",
        description: "Número do cartão inválido",
        variant: "destructive"
      });
      return false;
    }
    if (!formData.cardName.trim()) {
      toast({
        title: "Erro", 
        description: "Nome do titular é obrigatório",
        variant: "destructive"
      });
      return false;
    }
    if (!formData.holderTaxId.trim()) {
      toast({
        title: "Erro",
        description: "CPF/CNPJ é obrigatório", 
        variant: "destructive"
      });
      return false;
    }
    
    const cleanTaxId = formData.holderTaxId.replace(/\D/g, '');
    if (cleanTaxId.length === 11 && !validateCPF(formData.holderTaxId)) {
      toast({
        title: "Erro",
        description: "CPF inválido",
        variant: "destructive"
      });
      return false;
    } else if (cleanTaxId.length === 14 && !validateCNPJ(formData.holderTaxId)) {
      toast({
        title: "Erro",
        description: "CNPJ inválido", 
        variant: "destructive"
      });
      return false;
    } else if (cleanTaxId.length !== 11 && cleanTaxId.length !== 14) {
      toast({
        title: "Erro",
        description: "CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos",
        variant: "destructive"
      });
      return false;
    }
    
    if (!formData.expiryMonth || !formData.expiryYear) {
      toast({
        title: "Erro",
        description: "Data de validade é obrigatória",
        variant: "destructive"
      });
      return false;
    }
    if (formData.cvv.length < 3) {
      toast({
        title: "Erro",
        description: "CVV inválido",
        variant: "destructive"
      });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCard()) return;
    
    try {
      // Processar criptografia dos dados do cartão com PagBank
      const encryptedCard = await processCardEncryption({
        cardNumber: formData.cardNumber,
        cardName: formData.cardName,
        expiryMonth: formData.expiryMonth,
        expiryYear: formData.expiryYear,
        cvv: formData.cvv,
      });

      if (!encryptedCard) {
        // Limpar formulário em caso de erro (mensagens específicas já foram exibidas pelo hook)
        setFormData({
          cardNumber: "",
          cardName: "",
          holderTaxId: "",
          expiryMonth: "",
          expiryYear: "",
          cvv: "",
          installments: "1",
        });
        return;
      }

      // Submeter dados com cartão criptografado
      onSubmit({
        type: "credit",
        ...formData,
        cardNumber: formData.cardNumber.replace(/\s/g, ""),
        encryptedCard: encryptedCard,
        cardBrand: cardBrand.toLowerCase() // Adicionar bandeira em minúsculo
      });
      
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      toast({
        title: "Erro", 
        description: "Erro interno. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => currentYear + i);
  const months = [
    { value: "01", label: "01 - Janeiro" },
    { value: "02", label: "02 - Fevereiro" },
    { value: "03", label: "03 - Março" },
    { value: "04", label: "04 - Abril" },
    { value: "05", label: "05 - Maio" },
    { value: "06", label: "06 - Junho" },
    { value: "07", label: "07 - Julho" },
    { value: "08", label: "08 - Agosto" },
    { value: "09", label: "09 - Setembro" },
    { value: "10", label: "10 - Outubro" },
    { value: "11", label: "11 - Novembro" },
    { value: "12", label: "12 - Dezembro" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Dados do Cartão de Crédito
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="cardNumber">Número do Cartão</Label>
            <Input
              id="cardNumber"
              placeholder="0000 0000 0000 0000"
              value={formData.cardNumber}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                cardNumber: formatCardNumber(e.target.value) 
              }))}
              maxLength={19}
              required
            />
            {cardBrand && (
              <div className="flex items-center gap-2 mt-2 p-2 bg-muted/50 rounded-md">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm text-muted-foreground">
                  Bandeira detectada: <strong className="text-foreground">{cardBrand}</strong>
                </span>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="cardName">Nome do Titular</Label>
            <Input
              id="cardName"
              placeholder="Como está no cartão"
              value={formData.cardName}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                cardName: e.target.value.toUpperCase() 
              }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="holderTaxId">CPF/CNPJ do Titular</Label>
            <InputMask
              mask={formData.holderTaxId.replace(/\D/g, '').length <= 11 ? "999.999.999-99" : "99.999.999/9999-99"}
              value={formData.holderTaxId}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                holderTaxId: e.target.value 
              }))}
            >
              {(inputProps: any) => (
                <Input
                  {...inputProps}
                  id="holderTaxId"
                  placeholder="000.000.000-00 ou 00.000.000/0000-00"
                  required
                />
              )}
            </InputMask>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label>Mês</Label>
              <Select 
                value={formData.expiryMonth} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, expiryMonth: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Mês" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Ano</Label>
              <Select 
                value={formData.expiryYear} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, expiryYear: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="cvv">CVV</Label>
              <Input
                id="cvv"
                placeholder="000"
                value={formData.cvv}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  cvv: e.target.value.replace(/\D/g, "") 
                }))}
                maxLength={4}
                required
              />
            </div>
          </div>

          <div>
            <Label>Parcelamento</Label>
            <Select 
              value={formData.installments} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, installments: value }))}
              disabled={!cardBrand || taxLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder={!cardBrand ? "Detecte a bandeira primeiro" : "Selecione o parcelamento"} />
              </SelectTrigger>
              <SelectContent>
                {installmentOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id.toString()}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!cardBrand && (
              <p className="text-sm text-muted-foreground mt-1">
                Digite o número do cartão para ver as opções de parcelamento
              </p>
            )}
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading || isProcessing}
            size="lg"
          >
            <Lock className="w-4 h-4 mr-2" />
            {(isLoading || isProcessing) ? "Processando..." : "Finalizar Pagamento"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
