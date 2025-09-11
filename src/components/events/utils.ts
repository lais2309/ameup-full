import { Event } from "@/services/eventService";

export const formatCurrency = (value: number) => {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
};

export const formatPaymentMethod = (method: string) => {
  switch (method) {
    case "cartao_credito":
      return "Cartão de Crédito";
    case "cartao_debito":
      return "Cartão de Débito";
    case "pix":
      return "PIX";
    case "transferencia":
      return "Transferência";
    case "dinheiro":
      return "Dinheiro";
    case "outro":
      return "Outro";
    default:
      return method;
  }
};

export const getDemoEvents = (): Event[] => {
  const today = new Date();
  
  return [
    {
      id: "evento-001",
      type_of_event: "Aniversário da Maria",
      event_type: "Festa de Aniversário",
      event_date: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 50,
      address_location: "Salão de Festas Primavera - Rua das Flores, 123",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "123",
      address_complement: null,
      address_locality: "Vila das Flores",
      address_code: "01234-567",
      total_value: 2500.00,
      payment_method: "pix",
      payment_installment: null,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Festa da Maria",
      selected_suppliers: null,
      additional_details: "Festa temática com decoração rosa e dourada. Bolo de chocolate com morangos.",
      event_code: "PED000001",
      party_time: "15:00",
      party_time_supplier: "14:00",
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-001",
          supplier_id: "fornecedor-001",
          supplier_name: "Doces & Salgados da Vovó",
          supplier_service: "Buffet",
          value: 2500.00,
          notes: "Contato: (11) 99999-1111 - contato@docesdavovo.com.br"
        }
      ]
    },
    {
      id: "evento-002",
      type_of_event: "Casamento João e Ana",
      event_type: "Casamento",
      event_date: new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 120,
      address_location: "Chácara Bela Vista - Estrada Municipal, Km 15",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "Km 15",
      address_complement: null,
      address_locality: "Chácara Bela Vista",
      address_code: "01234-567",
      total_value: 8500.00,
      payment_method: "cartao_credito",
      payment_installment: 12,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Casamento João e Ana",
      selected_suppliers: null,
      additional_details: "Cerimônia ao ar livre seguida de recepção. Cardápio variado com opções vegetarianas.",
      event_code: "PED000002",
      party_time: "18:00",
      party_time_supplier: "16:00",
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-002",
          supplier_id: "fornecedor-002",
          supplier_name: "Buffet Elegance",
          supplier_service: "Buffet Completo",
          value: 8500.00,
          notes: "Contato: (11) 99999-2222 - eventos@elegance.com.br"
        }
      ]
    },
    {
      id: "evento-003",
      type_of_event: "Formatura Turma 2024",
      event_type: "Formatura",
      event_date: new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 80,
      address_location: "Clube dos Empresários - Av. Principal, 456",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "456",
      address_complement: null,
      address_locality: "Clube dos Empresários",
      address_code: "01234-567",
      total_value: 4200.00,
      payment_method: "transferencia",
      payment_installment: null,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Formatura Turma 2024",
      selected_suppliers: null,
      additional_details: "Evento de formatura com jantar e apresentação cultural. Necessário equipamento de som.",
      event_code: "PED000003",
      party_time: "19:30",
      party_time_supplier: null,
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-003",
          supplier_id: "fornecedor-003",
          supplier_name: "Catering Premium",
          supplier_service: "Buffet Executivo",
          value: 4200.00,
          notes: "Contato: (11) 99999-3333 - premium@catering.com.br"
        }
      ]
    },
    {
      id: "evento-004",
      type_of_event: "Festa Junina da Empresa",
      event_type: "Festa Corporativa",
      event_date: new Date(today.getTime() + 28 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 200,
      address_location: "Pátio da Empresa - Distrito Industrial",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "S/N",
      address_complement: "Distrito Industrial",
      address_locality: "Distrito Industrial",
      address_code: "01234-567",
      total_value: 6800.00,
      payment_method: "pix",
      payment_installment: null,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Festa Junina da Empresa",
      selected_suppliers: null,
      additional_details: "Festa junina corporativa com comidas típicas, quadrilha e brincadeiras tradicionais.",
      event_code: "PED000004",
      party_time: "17:00",
      party_time_supplier: "16:30",
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-004",
          supplier_id: "fornecedor-004",
          supplier_name: "Sabores do Interior",
          supplier_service: "Buffet Temático",
          value: 6800.00,
          notes: "Contato: (11) 99999-4444 - interior@sabores.com.br"
        }
      ]
    },
    {
      id: "evento-005",
      type_of_event: "Chá de Bebê da Juliana",
      event_type: "Chá de Bebê",
      event_date: new Date(today.getTime() + 35 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 30,
      address_location: "Residência - Rua dos Jardins, 789",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "789",
      address_complement: null,
      address_locality: "Rua dos Jardins",
      address_code: "01234-567",
      total_value: 1500.00,
      payment_method: "cartao_debito",
      payment_installment: 1,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Chá de Bebê da Juliana",
      selected_suppliers: null,
      additional_details: "Chá de bebê com tema safari. Doces e salgados delicados para um evento intimista.",
      event_code: "PED000005",
      party_time: "14:00",
      party_time_supplier: null,
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-005",
          supplier_id: "fornecedor-005",
          supplier_name: "Mimo Doces",
          supplier_service: "Doces Finos",
          value: 1500.00,
          notes: "Contato: (11) 99999-5555 - pedidos@mimodomes.com.br"
        }
      ]
    },
    {
      id: "evento-006",
      type_of_event: "Confraternização de Fim de Ano",
      event_type: "Evento Corporativo",
      event_date: new Date(today.getTime() + 42 * 24 * 60 * 60 * 1000).toISOString(),
      guest_count: 150,
      address_location: "HotelExecutivo - Sala de Convenções",
      address_city: "São Paulo",
      address_state: "SP",
      address_number: "S/N",
      address_complement: "Sala de Convenções",
      address_locality: "Hotel Executivo",
      address_code: "01234-567",
      total_value: 5500.00,
      payment_method: "transferencia",
      payment_installment: null,
      status: "programado",
      created_at: today.toISOString(),
      created_by: null,
      updated_at: null,
      updated_by: null,
      deleted_at: null,
      deleted_by: null,
      is_active: true,
      version: 1,
      user_id: "demo-user",
      party_details: null,
      party_name: "Confraternização de Fim de Ano",
      selected_suppliers: null,
      additional_details: "Confraternização de fim de ano com jantar, música ao vivo e sorteio de brindes.",
      event_code: "PED000006",
      party_time: "20:00",
      party_time_supplier: "19:00",
      delivery_supplier: [],
      orders: null,
      order_payment: null,
      stock_reserved: false,
      item_stock_reserved: false,
      suppliers: [
        {
          id: "fornecedor-006",
          supplier_id: "fornecedor-006",
          supplier_name: "Eventos Corporativos Plus",
          supplier_service: "Buffet Corporativo",
          value: 5500.00,
          notes: "Contato: (11) 99999-6666 - corporativo@eventosplus.com.br"
        }
      ]
    }
  ];
};

export const getDemoEvent = (): Event => {
  const today = new Date();
  
  return {
    id: "",
    type_of_event: "",
    event_type: "",
    event_date: today.toISOString(),
    guest_count: 0,
    address_location: "",
    address_city: "",
    address_state: "",
    address_number: "",
    address_complement: null,
    address_locality: "",
    address_code: "",
    total_value: 0,
    payment_method: "pix",
    payment_installment: null,
    status: "programado",
    created_at: today.toISOString(),
    created_by: null,
    updated_at: null,
    updated_by: null,
    deleted_at: null,
    deleted_by: null,
    is_active: true,
    version: 1,
    user_id: "",
    party_details: null,
    party_name: "",
    selected_suppliers: null,
    additional_details: "",
    event_code: null,
    party_time: null,
    party_time_supplier: null,
    delivery_supplier: [],
    orders: null,
    order_payment: null,
    stock_reserved: false,
    item_stock_reserved: false,
    suppliers: []
  };
};