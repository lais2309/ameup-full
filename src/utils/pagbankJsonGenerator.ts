interface EventData {
  id: string;
  event_code: string;
  user_id: string;
  guest_count: number;
  total_value: number;
  event_date: string;
  selected_suppliers: any;
  delivery_supplier: any[];
  address_location: string;
  address_number: string;
  address_complement: string;
  address_city: string;
  address_state: string;
  address_code: string;
}

interface ProfileData {
  full_name: string;
  email: string;
  phone: string;
}

interface TaxIdData {
  taxId: string;
  documentType: 'cpf' | 'cnpj';
}

interface CreditCardData {
  cardNumber?: string;
  cardName: string;
  holderTaxId: string;
  expiryMonth?: string;
  expiryYear?: string;
  cvv?: string;
  installments: string;
  encryptedCard?: string;
  cardBrand: string;
  type: 'credit' | 'saved';
  cardId?: string;
}

/**
 * Valida se uma string é um UUID válido
 */
export const isValidUUID = (id: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
};

/**
 * Extrai supplier IDs dinamicamente de selected_suppliers
 * SEMPRE prioriza supplier_id sobre id para garantir que apenas UUIDs de fornecedores sejam retornados
 */
export const extractSupplierIds = (selectedSuppliers: any): string[] => {
  const supplierIds: string[] = [];
  const rejectedIds: string[] = [];
  
  if (!selectedSuppliers || typeof selectedSuppliers !== 'object') {
    return supplierIds;
  }

  // Iterar sobre todas as categorias dinamicamente
  Object.keys(selectedSuppliers).forEach(category => {
    const items = selectedSuppliers[category];
    
    if (Array.isArray(items)) {
      items.forEach(item => {
        // Estrutura direta (supplier no nível do item)
        // SEMPRE priorizar supplier_id sobre id
        const candidateId = item.supplier_id || item.id;
        
        if (candidateId) {
          if (isValidUUID(candidateId)) {
            if (!supplierIds.includes(candidateId)) {
              supplierIds.push(candidateId);
              console.log(`✅ [Supplier IDs] Added supplier ID: ${candidateId} (category: ${category})`);
            }
          } else {
            rejectedIds.push(candidateId);
            console.warn(`❌ [Supplier IDs] Rejected invalid UUID: ${candidateId} (category: ${category})`);
          }
        }
        
        // Estrutura de buffet (items aninhados)
        if (item.items && Array.isArray(item.items)) {
          item.items.forEach((nestedItem: any) => {
            // SEMPRE priorizar supplier_id sobre id para items aninhados também
            const nestedCandidateId = nestedItem.supplier_id || nestedItem.id;
            
            if (nestedCandidateId) {
              if (isValidUUID(nestedCandidateId)) {
                if (!supplierIds.includes(nestedCandidateId)) {
                  supplierIds.push(nestedCandidateId);
                  console.log(`✅ [Supplier IDs] Added nested supplier ID: ${nestedCandidateId} (category: ${category})`);
                }
              } else {
                rejectedIds.push(nestedCandidateId);
                console.warn(`❌ [Supplier IDs] Rejected invalid nested UUID: ${nestedCandidateId} (category: ${category})`);
              }
            }
          });
        }

        // Caso especial para buffet: usar supplier_id do nível superior se disponível
        if (category === 'salgados' && item.supplier_id && isValidUUID(item.supplier_id)) {
          if (!supplierIds.includes(item.supplier_id)) {
            supplierIds.push(item.supplier_id);
            console.log(`✅ [Supplier IDs] Added buffet supplier ID: ${item.supplier_id} (category: ${category})`);
          }
        }
      });
    }
  });

  console.log('🔍 [Supplier IDs] Final results:', {
    validSupplierIds: supplierIds,
    rejectedIds: rejectedIds,
    totalValid: supplierIds.length,
    totalRejected: rejectedIds.length
  });
  
  return supplierIds;
};

/**
 * Processa telefone para formato PagBank (country: 55, area: XX, number: XXXXXXXXX)
 */
export const processPhone = (phone: string): { country: string; area: string; number: string } => {
  // Remove todos os caracteres não numéricos
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Remove o código do país se estiver presente
  const phoneNumber = cleanPhone.startsWith('55') ? cleanPhone.substring(2) : cleanPhone;
  
  return {
    country: "55",
    area: phoneNumber.substring(0, 2),
    number: phoneNumber.substring(2)
  };
};

/**
 * Converte valor para centavos
 */
export const toCents = (value: number): number => {
  return Math.round(value * 100);
};

/**
 * Gera data de expiração (agora + 15 minutos) no timezone -03:00
 */
export const generateExpirationDate = (): string => {
  const now = new Date();
  const expiration = new Date(now.getTime() + 15 * 60 * 1000); // +15 minutos
  
  // Formato ISO 8601 com timezone -03:00
  const offsetDate = new Date(expiration.getTime() - (3 * 60 * 60 * 1000)); // -3 horas
  return offsetDate.toISOString().replace('Z', '-03:00');
};

/**
 * Gera data de liberação (data do evento + 6 dias) no timezone -03:00
 */
export const generateReleaseDate = (eventDate: string): string => {
  const event = new Date(eventDate);
  const release = new Date(event.getTime() + 6 * 24 * 60 * 60 * 1000); // +6 dias
  
  // Formato ISO 8601 com timezone -03:00
  const offsetDate = new Date(release.getTime() - (3 * 60 * 60 * 1000)); // -3 horas
  return offsetDate.toISOString().replace('Z', '-03:00');
};

/**
 * Gera itens do pedido a partir de selected_suppliers
 */
export const generateOrderItems = (selectedSuppliers: any, guestCount: number): any[] => {
  const items: any[] = [];
  
  if (!selectedSuppliers || typeof selectedSuppliers !== 'object') {
    return items;
  }

  Object.keys(selectedSuppliers).forEach(category => {
    const categoryItems = selectedSuppliers[category];
    
    if (Array.isArray(categoryItems)) {
      categoryItems.forEach(item => {
        // Estrutura direta - aceita tanto 'name' quanto 'product_name'
        const itemName = item.name || item.product_name;
        if (itemName && (item.price || item.pricePerPerson || item.totalPrice)) {
          let unitAmount = 0;
          let quantity = 1;

          if (item.totalPrice) {
            unitAmount = toCents(parseFloat(item.totalPrice));
          } else if (item.pricePerPerson) {
            unitAmount = toCents(parseFloat(item.pricePerPerson));
            quantity = guestCount;
          } else if (item.price) {
            unitAmount = toCents(parseFloat(item.price));
            quantity = item.quantity || 1;
          }

          items.push({
            reference_id: item.id || item.supplier_id || `${category}_${items.length}`,
            name: itemName,
            quantity: quantity,
            unit_amount: unitAmount
          });
          
          console.log(`✅ [Order Items] Added direct item: ${itemName} (${category}) - Qty: ${quantity}, Amount: ${unitAmount}`);
        } else {
          console.warn(`❌ [Order Items] Skipped item - missing name or price:`, {
            category,
            hasName: !!item.name,
            hasProductName: !!item.product_name,
            hasPrice: !!(item.price || item.pricePerPerson || item.totalPrice),
            item: { name: item.name, product_name: item.product_name, price: item.price }
          });
        }
        
        // Estrutura de buffet (items aninhados)
        if (item.items && Array.isArray(item.items)) {
          item.items.forEach((nestedItem: any, index: number) => {
            const nestedItemName = nestedItem.name || nestedItem.product_name;
            if (nestedItemName && (nestedItem.price || nestedItem.pricePerPerson || nestedItem.totalPrice)) {
              let unitAmount = 0;
              let quantity = 1;

              if (nestedItem.totalPrice) {
                unitAmount = toCents(parseFloat(nestedItem.totalPrice));
              } else if (nestedItem.pricePerPerson) {
                unitAmount = toCents(parseFloat(nestedItem.pricePerPerson));
                quantity = guestCount;
              } else if (nestedItem.price) {
                unitAmount = toCents(parseFloat(nestedItem.price));
                quantity = nestedItem.quantity || 1;
              }

              items.push({
                reference_id: nestedItem.id || nestedItem.supplier_id || `${category}_nested_${index}`,
                name: nestedItemName,
                quantity: quantity,
                unit_amount: unitAmount
              });
              
              console.log(`✅ [Order Items] Added nested item: ${nestedItemName} (${category}) - Qty: ${quantity}, Amount: ${unitAmount}`);
            } else {
              console.warn(`❌ [Order Items] Skipped nested item - missing name or price:`, {
                category,
                index,
                hasName: !!nestedItem.name,
                hasProductName: !!nestedItem.product_name,
                hasPrice: !!(nestedItem.price || nestedItem.pricePerPerson || nestedItem.totalPrice),
                nestedItem: { name: nestedItem.name, product_name: nestedItem.product_name, price: nestedItem.price }
              });
            }
          });
        }
      });
    }
  });

  console.log('📦 [Order Items] Generated items:', items);
  return items;
};

/**
 * Gera array de receivers para splits baseado em delivery_supplier.payments
 */
export const generateSplitReceivers = (deliverySupplier: any[], eventDate: string): any[] => {
  const receivers: any[] = [];
  let ameupTotalValue = 0;
  
  if (!Array.isArray(deliverySupplier)) {
    return receivers;
  }

  // Primeiro, coletar todos os valores ameup_value
  deliverySupplier.forEach(supplier => {
    if (supplier.payments && Array.isArray(supplier.payments)) {
      supplier.payments.forEach((payment: any) => {
        if (payment.ameup_value && payment.ameup_value > 0) {
          ameupTotalValue += parseFloat(payment.ameup_value);
        }
      });
    }
  });

  deliverySupplier.forEach((supplier, supplierIndex) => {
    if (supplier.payments && Array.isArray(supplier.payments)) {
      supplier.payments.forEach((payment: any, paymentIndex: number) => {
        const receiver: any = {
          account: {
            id: payment.account_id
          },
          amount: {
            value: toCents(payment.total_split)
          },
          reason: supplier.supplier_name || `Fornecedor ${supplierIndex + 1}`
        };

        // Adicionar custody quando payment.percentage != 100
        if (payment.percentage && payment.percentage !== 100) {
          // Converte date_custody para formato ISO 8601 com timezone -03:00
          const custodyDate = new Date(payment.date_custody);
          const offsetDate = new Date(custodyDate.getTime() - (3 * 60 * 60 * 1000)); // -3 horas
          const formattedCustodyDate = offsetDate.toISOString().replace('Z', '-03:00');
          
          receiver.configurations = {
            custody: {
              apply: true,
              percentage: payment.percentage,
              release: {
                scheduled: formattedCustodyDate
              }
            }
          };
        }

        // Se este é um fornecedor de decoração/descartáveis (supplier_id específico) e há valor AmeUp para somar
        if (supplier.supplier_id === '55149252-099b-42ea-a5a5-b3a60750ddc2' && ameupTotalValue > 0 && paymentIndex === 0) {
          receiver.amount.value += toCents(ameupTotalValue);
          receiver.reason = " Plataforma AmeUp";
          console.log('💰 [Split Receivers] Added AmeUp value to decoracao/descartaveis receiver:', toCents(ameupTotalValue));
          ameupTotalValue = 0; // Marcar como usado para não duplicar
        }

        receivers.push(receiver);
      });
    }
  });

  console.log('💰 [Split Receivers] Generated receivers:', receivers);
  return receivers;
};

/**
 * Calcula o valor total com base no delivery_supplier.payments
 */
export const calculateTotalAmount = (deliverySupplier: any[]): number => {
  let total = 0;
  
  if (Array.isArray(deliverySupplier)) {
    deliverySupplier.forEach(supplier => {
      if (supplier.payments && Array.isArray(supplier.payments)) {
        supplier.payments.forEach((payment: any) => {
          if (payment.total_split) {
            total += parseFloat(payment.total_split);
          }
        });
      }
    });
  }
  
  return total;
};

/**
 * Gera o JSON completo para a API PagBank (PIX)
 */
export const generatePagBankOrderJson = (
  eventData: EventData,
  profileData: ProfileData,
  taxIdData: TaxIdData,
  totalAmountWithTax: number
): any => {
  const phone = processPhone(profileData.phone);
  const items = generateOrderItems(eventData.selected_suppliers, eventData.guest_count);
  const receivers = generateSplitReceivers(eventData.delivery_supplier, eventData.event_date);
  
  console.log(`📦 [PagBank JSON] Processing ${eventData.guest_count} guests with ${items.length} items`);
  
  const orderJson = {
    reference_id: eventData.event_code,
    customer: {
      name: profileData.full_name,
      email: profileData.email,
      tax_id: taxIdData.taxId.replace(/\D/g, ''), // Remove formatação
      phones: [
        {
          country: phone.country,
          area: phone.area,
          number: phone.number,
          type: "MOBILE"
        }
      ]
    },
    items: items,
    shipping: {
      address: {
        street: eventData.address_location,
        number: eventData.address_number,
        complement: eventData.address_complement || "",
        locality: eventData.address_city, // Using city as locality since address_locality doesn't exist
        city: eventData.address_city,
        region_code: eventData.address_state,
        country: "BRA",
        postal_code: eventData.address_code
      }
    },
    qr_codes: [
      {
        amount: {
          value: toCents(eventData.total_value)
        },
        expiration_date: generateExpirationDate(),
        splits: {
          method: "FIXED",
          receivers: receivers
        }
      }
    ],
    notification_urls: []
  };

  console.log('🏦 [PagBank JSON] Generated complete order JSON:', JSON.stringify(orderJson, null, 2));
  
  return orderJson;
};

/**
 * Gera charges array para pagamento com cartão de crédito (apenas 1 charge única)
 */
export const generateCreditCardCharges = (
  eventData: EventData,
  profileData: ProfileData,
  taxIdData: TaxIdData,
  totalAmountWithTax: number,
  cardData: CreditCardData,
  installments: number
): any[] => {
  console.log('💳 [Credit Card Charges] Starting single charge generation for event:', eventData.event_code);
  
  const splitReceivers = generateSplitReceivers(eventData.delivery_supplier, eventData.event_date);
  const paymentMethod = generateCardPaymentMethod(cardData, installments);
  
  console.log(`💳 [Credit Card Charges] Total amount: R$ ${totalAmountWithTax}`);
  console.log(`💳 [Credit Card Charges] Split receivers: ${splitReceivers.length} receivers`);
  
  // Criar uma única charge com o valor total e todos os splits
  const singleCharge = {
    reference_id: eventData.event_code,
    description: `Pagamento do evento - ${eventData.event_code}`,
    amount: {
      value: toCents(totalAmountWithTax),
      currency: "BRL"
    },
    payment_method: paymentMethod,
    splits: {
      method: "FIXED",
      receivers: splitReceivers
    }
  };

  console.log('💳 [Credit Card Charges] Generated single charge successfully');
  return [singleCharge];
};

/**
 * Gera payment_method para cartão de crédito
 */
export const generateCardPaymentMethod = (
  cardData: CreditCardData,
  installments: number
): any => {
  const basePaymentMethod = {
    type: "CREDIT_CARD",
    installments: installments,
    capture: true
  };

  if (cardData.type === 'saved' && cardData.encryptedCard) {
    // Cartão salvo - usar dados criptografados
    return {
      ...basePaymentMethod,
      card: {
        encrypted: cardData.encryptedCard,
        holder: {
          name: cardData.cardName.toUpperCase()
        },
        store: false
      }
    };
  } else {
    // Cartão novo - usar dados criptografados
    if (cardData.encryptedCard) {
      return {
        ...basePaymentMethod,
        card: {
          encrypted: cardData.encryptedCard,
          holder: {
            name: cardData.cardName.toUpperCase(),
            tax_id: cardData.holderTaxId.replace(/\D/g, '')
          },
          store: false
        }
      };
    } else {
      // Fallback para dados não criptografados (desenvolvimento)
      return {
        ...basePaymentMethod,
        card: {
          number: cardData.cardNumber?.replace(/\s/g, ''),
          exp_month: cardData.expiryMonth,
          exp_year: cardData.expiryYear,
          security_code: cardData.cvv,
          holder: {
            name: cardData.cardName.toUpperCase(),
            tax_id: cardData.holderTaxId.replace(/\D/g, '')
          },
          store: false
        }
      };
    }
  }
};

/**
 * Gera o JSON completo para a API PagBank (Cartão de Crédito)
 */
export const generatePagBankCreditOrderJson = (
  eventData: EventData,
  profileData: ProfileData,
  taxIdData: TaxIdData,
  totalAmountWithTax: number,
  cardData: CreditCardData,
  installments: number
): any => {
  const phone = processPhone(profileData.phone);
  const items = generateOrderItems(eventData.selected_suppliers, eventData.guest_count);
  const charges = generateCreditCardCharges(eventData, profileData, taxIdData, totalAmountWithTax, cardData, installments);

  const orderJson = {
    reference_id: eventData.event_code,
    customer: {
      name: profileData.full_name,
      email: profileData.email,
      tax_id: taxIdData.taxId.replace(/\D/g, ''),
      phones: [{
        country: phone.country,
        area: phone.area,
        number: phone.number,
        type: "MOBILE"
      }]
    },
    items: items,
    shipping: {
      address: {
        street: eventData.address_location,
        number: eventData.address_number,
        complement: eventData.address_complement || "",
        locality: eventData.address_city,
        city: eventData.address_city,
        region_code: eventData.address_state,
        country: "BRA",
        postal_code: eventData.address_code
      }
    },
    charges: charges,
    notification_urls: []
  };

  console.log('🏦 [PagBank Credit JSON] Generated complete credit order JSON');
  console.log('🏦 [PagBank Credit JSON] Customer data:', JSON.stringify(orderJson.customer, null, 2));
  console.log('🏦 [PagBank Credit JSON] Charges structure:', JSON.stringify(orderJson.charges, null, 2));
  console.log('🏦 [PagBank Credit JSON] Total charges:', orderJson.charges.length);
  
  return orderJson;
};