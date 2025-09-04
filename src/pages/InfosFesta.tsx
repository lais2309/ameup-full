import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchCEPInfo } from "@/components/event-simulator/utils/apiService";
import { linkAnonymousSimulationByIdToUser } from "@/services/simulationService";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MapPin, PartyPopper, Mail, Lock, ArrowLeft, Clock, Truck, User, Package, Calendar, Home, Timer, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuditFields } from "@/hooks/useAuditFields";
import { useFormProgression } from "@/components/event-simulator/hooks/useFormProgression";
import ImprovedTimeSection from "@/components/event-simulator/components/ImprovedTimeSection";
import { convertToOptimizedStructure, normalizeSelectedSuppliers } from "@/utils/supplierJsonOptimizer";
import { addBusinessDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { calculateDeliveryDate, formatDateForStorage } from "@/utils/dateUtils";
import { useAmeUpTax } from "@/hooks/useAmeUpTax";
import { formatMonetaryValue } from "@/utils/persistSimulation";

// Utility function to remove formatting from CEP (keep only numbers)
const formatCepForStorage = (cep: string) => {
  return cep.replace(/\D/g, ''); // Remove all non-digit characters
};

const InfosFesta = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    user,
    signIn,
    signUp,
    saveSimulationData
  } = useAuth();
  const {
    getAuditFieldsForInsert
  } = useAuditFields();
  const [loading, setLoading] = useState(false);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [formSaved, setFormSaved] = useState(false);
  const [loadingSimulation, setLoadingSimulation] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [loadingDeliveryCep, setLoadingDeliveryCep] = useState(false);
  const simulationId = searchParams.get('simulationId');
  const requireLogin = searchParams.get('requireLogin') === 'true';

  // Festa form state
  const [festaNome, setFestaNome] = useState("");
  const [tipoEvento, setTipoEvento] = useState("");
  const [endereco, setEndereco] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [cep, setCep] = useState("");
  const [bairro, setBairro] = useState("");
  const [cidade, setCidade] = useState("");
  const [estado, setEstado] = useState("");
  const [detalhes, setDetalhes] = useState("");

  // Horário state
  const [horarioInicio, setHorarioInicio] = useState("");
  const [horarioFornecedor, setHorarioFornecedor] = useState("");

  // Selected suppliers data
  const [selectedSuppliers, setSelectedSuppliers] = useState<any>({});
  const [salgadosSupplier, setSalgadosSupplier] = useState<any>(null);

  // Supplier timings for individual suppliers
  const [supplierTimings, setSupplierTimings] = useState<{
    [supplierId: string]: string;
  }>({});

  // Step 5 - Product Delivery state
  const [showProductDeliveryStep, setShowProductDeliveryStep] = useState(false);
  const [confirmCurrentAddress, setConfirmCurrentAddress] = useState(true);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [simulationEventDate, setSimulationEventDate] = useState<string>("");
  const [deliveryAddress, setDeliveryAddress] = useState({
    cep: '',
    endereco: '',
    complemento: '',
    numero: '',
    cidade: '',
    estado: '',
    remetente: ''
  });

  // Validation errors state
  const [errors, setErrors] = useState({
    festaNome: false,
    tipoEvento: false,
    endereco: false,
    cep: false,
    supplierTimings: {} as {
      [supplierId: string]: boolean;
    },
    cidade: false,
    estado: false,
    numero: false,
    horarioInicio: false
  });

  // Login form state
  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  // State para controlar qual etapa mostrar
  const [currentStep, setCurrentStep] = useState<'login' | 'form' | 'success'>('login');
  const progression = useFormProgression({
    festaNome,
    tipoEvento,
    endereco,
    cep,
    cidade,
    estado,
    numero,
    selectedSuppliers
  });
  const { calculateAmeUpTax } = useAmeUpTax();
  const tiposEvento = ["Aniversário", "Chá de Panela", "Chá de Cozinha", "Batizado", "Confraternização", "Outros"];

  // Check if Step 3 (location) is complete
  const locationComplete = endereco.trim() && cep.trim() && bairro.trim() && cidade.trim() && estado.trim() && numero.trim() && simulationEventDate;

  // Load simulation data on mount and check auth status
  useEffect(() => {
    // Se requireLogin é true, forçar login primeiro
    if (requireLogin) {
      if (user) {
        // Se já logado, ir direto para o formulário
        setCurrentStep('form');
        if (simulationId) {
          linkAndLoadSimulation();
        }
      } else {
        // Se não logado, mostrar login
        setCurrentStep('login');
      }
    } else {
      // Fluxo antigo - manter por compatibilidade
      setCurrentStep('form');
      if (simulationId) {
        loadSimulationData();
      }
    }
  }, [simulationId, requireLogin, user]);

  const linkAndLoadSimulation = async () => {
    if (!simulationId || !user) {
      console.log('linkAndLoadSimulation: Missing data', {
        simulationId,
        userId: user?.id
      });
      return;
    }
    console.log('linkAndLoadSimulation: Starting process', {
      simulationId,
      userId: user.id
    });
    try {
      // Verificar se a sessão está ativa no Supabase
      const {
        data: sessionCheck
      } = await supabase.auth.getSession();
      console.log('Current Supabase session:', {
        hasSession: !!sessionCheck.session,
        userId: sessionCheck.session?.user?.id
      });

      // Primeiro, tentar vincular a simulação anônima ao usuário
      console.log('Attempting to link simulation to user...');
      const linked = await linkAnonymousSimulationByIdToUser(simulationId, user.id);
      if (linked) {
        console.log('✅ Simulação vinculada com sucesso ao usuário');
      } else {
        console.log('❌ Falha ao vincular simulação ao usuário');
      }

      // Em seguida, carregar os dados da simulação (agora vinculada)
      console.log('Loading simulation data...');
      await loadSimulationData();
    } catch (error) {
      console.error('Erro ao vincular e carregar simulação:', error);
      // Mesmo com erro na vinculação, tentar carregar os dados
      await loadSimulationData();
    }
  };

  const loadSimulationData = async () => {
    if (!simulationId) return;
    setLoadingSimulation(true);
    try {
      const {
        data: simulation,
        error
      } = await supabase.from('event_simulations').select('cep, selected_suppliers, event_date').eq('id', simulationId).maybeSingle();
      if (error) {
        console.error('Error loading simulation:', error);
        toast.error('Erro ao carregar dados da simulação');
        return;
      }
      if (simulation) {
        // Pre-fill CEP and auto-fetch address data
        if (simulation.cep) {
          setCep(simulation.cep);
          await handleCepAutoFetch(simulation.cep);
        }

        // Store event date for delivery calculations
        if (simulation.event_date) {
          setSimulationEventDate(simulation.event_date);
        }

        // Load selected suppliers data
        if (simulation.selected_suppliers && typeof simulation.selected_suppliers === 'object' && simulation.selected_suppliers !== null) {
          // Normalize suppliers data to handle both optimized and legacy formats
          const normalizedSuppliers = normalizeSelectedSuppliers(simulation.selected_suppliers);
          setSelectedSuppliers(normalizedSuppliers);

          // Check if there's a salgados supplier
          if (normalizedSuppliers.salgados) {
            console.log('Salgados supplier found:', normalizedSuppliers.salgados);
            setSalgadosSupplier(normalizedSuppliers.salgados);
          } else {
            console.log('No salgados supplier found in simulation');
            setSalgadosSupplier(null);
          }

          // Check if we should show product delivery step
          if (hasDeliveryProducts(normalizedSuppliers)) {
            setShowProductDeliveryStep(true);
          }
        } else {
          console.log('No selected_suppliers data found');
          setSalgadosSupplier(null);
        }
      }
    } catch (error) {
      console.error('Error loading simulation:', error);
      toast.error('Erro ao carregar dados da simulação');
    } finally {
      setLoadingSimulation(false);
    }
  };

  const handleCepAutoFetch = async (cepValue: string) => {
    const cleanCep = cepValue.replace(/\D/g, '');
    if (cleanCep.length === 8) {
      setLoadingCep(true);
      try {
        const cepData = await fetchCEPInfo(cleanCep);
        if (cepData) {
          // Auto-fill address fields with CEP data
          setEndereco(cepData.logradouro || '');
          setBairro(cepData.neighborhood || '');
          setCidade(cepData.city || '');
          setEstado(cepData.state || '');
        }
      } catch (error) {
        console.error('Error fetching CEP:', error);
      } finally {
        setLoadingCep(false);
      }
    }
  };

  const handleCepChange = async (newCep: string) => {
    const formatted = newCep.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').substr(0, 9);
    setCep(formatted);
    if (errors.cep && formatted.trim()) {
      setErrors(prev => ({
        ...prev,
        cep: false
      }));
    }

    // Auto-fetch address when CEP is complete
    await handleCepAutoFetch(formatted);
  };

  const validateForm = () => {
    const newErrors = {
      festaNome: !festaNome.trim(),
      tipoEvento: !tipoEvento,
      endereco: !endereco.trim(),
      cep: !cep.trim(),
      cidade: !cidade.trim(),
      estado: !estado.trim(),
      numero: false,
      horarioInicio: false,
      supplierTimings: {} as {
        [supplierId: string]: boolean;
      }
    };

    // Se não marcou "sem número" e não preencheu número, é erro
    if (!numero.trim()) {
      newErrors.numero = true;
    }

    // Only validate supplier timings if we're not dealing with delivery-only products
    if (!progression.hasOnlyDeliveryProducts) {
      // Validate supplier timings - check if there are relevant suppliers and if they have timing set
      const relevantSuppliers = getRelevantSuppliers();
      relevantSuppliers.forEach(supplier => {
        if (!supplierTimings[supplier.id]?.trim()) {
          newErrors.supplierTimings[supplier.id] = true;
        }
      });
    }

    setErrors(newErrors);

    // Verificar se há algum erro
    const hasBasicErrors = Object.entries(newErrors).some(([key, error]) => {
      if (key === 'supplierTimings') return false; // Check supplier timing errors separately
      return error;
    });
    const hasSupplierTimingErrors = Object.values(newErrors.supplierTimings).some(error => error);
    
    // Don't check supplier timing errors for delivery-only products
    const shouldCheckSupplierTimings = !progression.hasOnlyDeliveryProducts;
    
    if (hasBasicErrors || (shouldCheckSupplierTimings && hasSupplierTimingErrors)) {
      toast.error("Por favor, preencha todos os campos obrigatórios marcados em vermelho");
      return false;
    }
    return true;
  };

  // Helper function to get relevant suppliers (synchronized with ImprovedTimeSection)
  const getRelevantSuppliers = () => {
    const suppliers: any[] = [];

    // Process salgados suppliers - extract supplier_id and fetch from database
    if (selectedSuppliers?.salgados && Array.isArray(selectedSuppliers.salgados)) {
      selectedSuppliers.salgados.forEach((supplier: any) => {
        // Usar supplier_id (novo) ou id (compatibilidade)
        const supplierId = supplier?.supplier_id || supplier?.id;
        if (supplierId) {
          console.log('Adding salgados supplier:', {
            supplierId,
            supplier
          });
          suppliers.push({
            id: supplierId,
            name: supplier?.supplier?.name || supplier?.name || 'Fornecedor de Salgados',
            logo_url: supplier?.supplier?.logo_url || supplier?.logo_url,
            items: supplier?.items || []
          });
        }
      });
    }

    // Process doces suppliers - group by supplier_id
    if (selectedSuppliers?.doces && Array.isArray(selectedSuppliers.doces)) {
      const docesBySupplier: {
        [supplierId: string]: any;
      } = {};
      selectedSuppliers.doces.forEach((item: any) => {
        const supplierId = item?.supplier_id || item?.id;
        if (supplierId) {
          if (!docesBySupplier[supplierId]) {
            docesBySupplier[supplierId] = {
              id: supplierId,
              name: item?.supplier?.name || item?.name || 'Fornecedor de Doces',
              logo_url: item?.supplier?.logo_url || item?.logo_url,
              items: [],
              productTypes: new Set()
            };
          }
          docesBySupplier[supplierId].items.push(item);

          // Detect product types for unified display
          if (item?.name?.toLowerCase().includes('bolo') || item?.category === 'bolo') {
            docesBySupplier[supplierId].productTypes.add('Bolo');
          } else {
            docesBySupplier[supplierId].productTypes.add('Doces');
          }
        }
      });

      // Add grouped doces suppliers
      Object.values(docesBySupplier).forEach((supplier: any) => {
        console.log('Adding doces supplier:', {
          supplierId: supplier.id,
          supplier
        });
        suppliers.push({
          ...supplier,
          productTypes: Array.from(supplier.productTypes)
        });
      });
    }
    console.log('getRelevantSuppliers result:', suppliers);
    return suppliers;
  };

  // Function to get the display address for delivery
  const getDeliveryDisplayAddress = () => {
    // If we have a delivery address and it's not confirmed as current address, show the alternative
    if (deliveryAddress.cep && !confirmCurrentAddress) {
      return {
        formatted1: `${deliveryAddress.endereco}, ${deliveryAddress.numero}${deliveryAddress.complemento ? ` - ${deliveryAddress.complemento}` : ''}`,
        formatted2: `${deliveryAddress.cidade} - ${deliveryAddress.estado} | CEP: ${deliveryAddress.cep}`,
        recipient: deliveryAddress.remetente,
        isAlternative: true
      };
    }
    // Otherwise, show the event address
    return {
      formatted1: `${endereco}, ${numero}${complemento ? ` - ${complemento}` : ''}`,
      formatted2: `${cidade} - ${estado} | CEP: ${cep}`,
      recipient: null,
      isAlternative: false
    };
  };

  // Function to check if there are decoration or disposable products
  const hasDeliveryProducts = (suppliers: any = selectedSuppliers) => {
    const hasDecoracao = suppliers?.decoracao && Array.isArray(suppliers.decoracao) && suppliers.decoracao.length > 0;
    const hasDescartaveis = suppliers?.descartaveis && Array.isArray(suppliers.descartaveis) && suppliers.descartaveis.length > 0;
    return hasDecoracao || hasDescartaveis;
  };

  // Function to calculate delivery date (event date minus 2 business days)
  const calculateDeliveryDate = (eventDate: string) => {
    if (!eventDate) return '';
    try {
      const eventDateObj = parseISO(eventDate);
      const deliveryDate = addBusinessDays(eventDateObj, -2);
      return format(deliveryDate, 'dd/MM/yyyy', {
        locale: ptBR
      });
    } catch (error) {
      console.error('Error calculating delivery date:', error);
      return '';
    }
  };

  // Function to get delivery suppliers and item count
  const getDeliverySuppliers = () => {
    const suppliers: any[] = [];
    let totalItems = 0;

    // Process decoration suppliers
    if (selectedSuppliers?.decoracao && Array.isArray(selectedSuppliers.decoracao)) {
      const decoracaoBySupplier: {
        [supplierId: string]: any;
      } = {};
      selectedSuppliers.decoracao.forEach((item: any) => {
        const supplierId = item?.supplier_id || item?.suppliers?.id;
        totalItems += item?.quantity || 1;
        if (supplierId && !decoracaoBySupplier[supplierId]) {
          decoracaoBySupplier[supplierId] = {
            id: supplierId,
            name: item?.suppliers?.name || 'Fornecedor de Decoração',
            logo_url: item?.suppliers?.logo_url || null
          };
        }
      });
      suppliers.push(...Object.values(decoracaoBySupplier));
    }

    // Process disposable suppliers
    if (selectedSuppliers?.descartaveis && Array.isArray(selectedSuppliers.descartaveis)) {
      const descartaveisBySupplier: {
        [supplierId: string]: any;
      } = {};
      selectedSuppliers.descartaveis.forEach((item: any) => {
        const supplierId = item?.supplier_id || item?.suppliers?.id;
        totalItems += item?.quantity || 1;
        if (supplierId && !descartaveisBySupplier[supplierId]) {
          descartaveisBySupplier[supplierId] = {
            id: supplierId,
            name: item?.suppliers?.name || 'Fornecedor de Descartáveis',
            logo_url: item?.suppliers?.logo_url || null
          };
        }
      });
      suppliers.push(...Object.values(descartaveisBySupplier));
    }
    return {
      suppliers,
      totalItems
    };
  };

  // Handle delivery address change
  const handleDeliveryAddressChange = async (newCep: string) => {
    const formatted = newCep.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2').substr(0, 9);
    setDeliveryAddress(prev => ({
      ...prev,
      cep: formatted
    }));

    // Auto-fetch address when CEP is complete
    if (formatted.replace(/\D/g, '').length === 8) {
      setLoadingDeliveryCep(true);
      try {
        const cepData = await fetchCEPInfo(formatted.replace(/\D/g, ''));
        if (cepData) {
          setDeliveryAddress(prev => ({
            ...prev,
            endereco: cepData.logradouro || '',
            cidade: cepData.city || '',
            estado: cepData.state || ''
          }));
          toast.success('Endereço encontrado e preenchido automaticamente!');
        } else {
          toast.error('CEP não encontrado. Verifique o número digitado.');
        }
      } catch (error) {
        console.error('Error fetching CEP for delivery address:', error);
        toast.error('Erro ao buscar CEP. Tente novamente.');
      } finally {
        setLoadingDeliveryCep(false);
      }
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLoginView) {
        const {
          error
        } = await signIn(email, password, 'simulation');
        if (error) {
          toast.error("Erro ao fazer login", {
            description: error.message || "Verifique suas credenciais e tente novamente."
          });
        } else {
          toast.success("Login realizado com sucesso!");
          // Após login bem-sucedido, mostrar formulário da festa
          setCurrentStep('form');
          if (simulationId) {
            linkAndLoadSimulation();
          }
        }
      } else {
        if (!fullName.trim()) {
          toast.error("Nome é obrigatório");
          setLoading(false);
          return;
        }
        const {
          error
        } = await signUp(email, password, fullName);
        if (error) {
          toast.error("Erro ao criar conta", {
            description: error.message || "Verifique suas informações e tente novamente."
          });
        } else {
          toast.success("Conta criada com sucesso!", {
            description: "Agora você pode preencher os detalhes da sua festa."
          });
          // Após cadastro bem-sucedido, mostrar formulário da festa
          setCurrentStep('form');
          if (simulationId) {
            linkAndLoadSimulation();
          }
        }
      }
    } catch (error: any) {
      toast.error("Ocorreu um erro", {
        description: error.message || "Tente novamente mais tarde."
      });
    }
    setLoading(false);
  };

  const generateEventCode = async () => {
    // Gerar código único usando timestamp + random ID (thread-safe)
    const randomId = Math.random().toString(36).substr(2, 9).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    return `EVT-${timestamp}-${randomId}`;
  };

  // Função para gerar dados de entrega dos fornecedores
  const generateDeliveryData = async (selectedSuppliers: any, eventCode: string, eventDate: string, supplierTimings: any = {}, deliveryAddressData?: any, useCurrentAddress: boolean = true, guestCount?: number) => {
    console.log('GenerateDeliveryData - Input data:', selectedSuppliers);
    console.log('GenerateDeliveryData - Event date:', eventDate);
    console.log('GenerateDeliveryData - SupplierTimings received:', supplierTimings);


    // 1. Normalizar dados usando convertToOptimizedStructure
    const optimizedData = convertToOptimizedStructure(selectedSuppliers, guestCount);
    console.log('GenerateDeliveryData - Normalized data:', optimizedData);
    console.log('GenerateDeliveryData - Supplier IDs found:', Object.keys(optimizedData));
    const deliveryData = [];

    // 2. Processar dados já agrupados por supplier_id (chaves do objeto)
    for (const [supplierId, supplierInfo] of Object.entries(optimizedData)) {
      try {
        console.log(`Processing supplier: ${supplierId}`, supplierInfo);

        // Buscar dados do fornecedor na tabela suppliers (incluindo method_supplier)
        const {
          data: supplierData,
          error: supplierError
        } = await supabase.from('suppliers').select('id, name, logo_url, service_type, method_supplier').eq('id', supplierId).maybeSingle();
        if (supplierError || !supplierData) {
          console.warn('Supplier not found:', supplierId, supplierError);
          continue;
        }
        console.log('Found supplier data:', supplierData);

        // Buscar account do fornecedor diretamente da tabela suppliers
        let supplierAccountId = null;
        try {
          // Query direta para buscar o campo account do supplier
          const { data: supplierAccountData, error: accountError } = await (supabase as any)
            .from('suppliers')
            .select('account')
            .eq('id', supplierId)
            .maybeSingle();

          if ((supplierAccountData as any)?.account && !accountError) {
            supplierAccountId = (supplierAccountData as any).account;
            console.log(`Using supplier account for ${supplierData.name}:`, supplierAccountId);
          } else {
            console.warn(`Supplier ${supplierData.name} has no account field - using null`);
          }
        } catch (error) {
          console.error(`Error fetching account for supplier ${supplierData.name}:`, error);
          supplierAccountId = null;
        }

        // Agrupar itens por categoria
        const itemsByCategory: {
          [key: string]: any[];
        } = {};
        (supplierInfo as any).items.forEach((item: any) => {
          const category = item.category || 'outros';
          if (!itemsByCategory[category]) {
            itemsByCategory[category] = [];
          }
          itemsByCategory[category].push(item);
        });
        console.log('Items by category:', itemsByCategory);

        // Calcular o total_price dos itens deste fornecedor com formatação monetária
        const totalPrice = formatMonetaryValue((supplierInfo as any).items.reduce((total: number, item: any) => {
          const itemPrice = formatMonetaryValue(item.totalPrice || item.price || 0);
          return total + itemPrice;
        }, 0));

        // Verificar se este fornecedor tem decoração E descartáveis para determinar taxa
        const hasDecoracao = itemsByCategory['decoracao'];
        const hasDescartaveis = itemsByCategory['descartaveis'];
        const shouldUnifyDecoracaoDescartaveis = hasDecoracao && hasDescartaveis;

        // Calcular AmeUp tax - categoria decoracao_descartaveis não aplica taxa
        const ameupTaxResult = shouldUnifyDecoracaoDescartaveis ? { success: true, taxRate: 0 } : await calculateAmeUpTax(1, 'others', [supplierId]);
        const ameupTaxPercentage = ameupTaxResult.success ? ameupTaxResult.taxRate || 0 : 0;
        const ameupValue = formatMonetaryValue((totalPrice * ameupTaxPercentage) / 100);
        const totalSplit = formatMonetaryValue(totalPrice - ameupValue);

        // Gerar estrutura de pagamento único para todos os fornecedores
        const methodSupplier = supplierData.method_supplier || 100;
        const eventDateObj = new Date(eventDate);
        
        // Calcular date_custody (event_date + 6 dias)
        const dateCustody = new Date(eventDateObj);
        dateCustody.setDate(eventDateObj.getDate() + 6);
        
        // Criar único objeto de pagamento conforme nova especificação
        const payments = [{
          account_id: supplierAccountId,
          date: new Date().toISOString().split('T')[0], // Data atual
          status: 'aguardando pagamento',  
          percentage: methodSupplier,
          ameup_tax: formatMonetaryValue(ameupValue),
          ameup_value: formatMonetaryValue(ameupValue),
          total_price: formatMonetaryValue(totalPrice),
          total_split: formatMonetaryValue(totalSplit),
          date_custody: dateCustody.toISOString().split('T')[0]
        }];
        console.log(`Payment structure for supplier ${supplierData.name} (method: ${methodSupplier}%):`, payments);

        // 3. Verificar se este fornecedor tem decoração E descartáveis para unificar (já verificado acima)
        // const hasDecoracao = itemsByCategory['decoracao'];
        // const hasDescartaveis = itemsByCategory['descartaveis'];
        // const shouldUnifyDecoracaoDescartaveis = hasDecoracao && hasDescartaveis;

        // As variáveis de cálculo já foram definidas acima
        // ameupTaxPercentage, ameupValue, totalSplit já estão disponíveis

        // Se deve unificar decoração e descartáveis, criar um registro unificado
        if (shouldUnifyDecoracaoDescartaveis) {
          console.log(`Unifying decoracao and descartaveis for supplier ${supplierData.name}`);
          
          // Combinar itens de decoração e descartáveis
          const combinedItems = [...hasDecoracao, ...hasDescartaveis];
          
          // Preparar lista de itens do menu unificada
          const unifiedMenuItems = combinedItems.map((item: any) => {
            const itemName = item.name || item.product_name || item.product || item.sub_product || `${item.product || 'Produto'} ${item.sub_product || ''}`.trim();
            return {
              name: itemName,
              category: item.category || 'outros',
              quantity: item.quantity || 1,
              ...(item.color && {
                color: item.color
              }),
              ...(item.size && {
                size: item.size
              }),
              ...(item.material && {
                material: item.material
              })
            };
          });

          // Determinar endereço de entrega para categoria unificada
          const shouldUseAlternativeAddress = !useCurrentAddress && deliveryAddressData;
          
          // Criar registro unificado para decoração + descartáveis
          const unifiedDeliveryRecord = {
            order_number: eventCode,
            supplier_id: (supplierData as any).id,
            supplier_name: (supplierData as any).name,
            supplier_logo: (supplierData as any).logo_url,
            category: 'decoracao_descartaveis', // Nova categoria unificada
            date: calculateDeliveryDate(eventDate), // 2 dias úteis antes do evento
            menu_items: unifiedMenuItems,
            value: formatMonetaryValue(totalSplit), // Net amount supplier receives
            delivery_address: shouldUseAlternativeAddress ? {
              address_code: formatCepForStorage(deliveryAddressData.cep),
              address_location: deliveryAddressData.endereco,
              address_number: deliveryAddressData.numero,
              address_complement: deliveryAddressData.complemento,
              address_city: deliveryAddressData.cidade,
              address_state: deliveryAddressData.estado,
              recipient_name: deliveryAddressData.remetente
            } : {
              address_code: formatCepForStorage(cep),
              address_location: endereco,
              address_number: numero,
              address_complement: complemento,
              address_city: cidade,
              address_state: estado
            },
            start_time: '09:00',
            end_time: '18:00',
            status: 'aguardando pagamento',
            payments: payments,
            created_at: new Date().toISOString()
          };
          
          deliveryData.push(unifiedDeliveryRecord);
          console.log(`Added unified delivery record for ${supplierData.name} - decoracao_descartaveis:`, unifiedDeliveryRecord);
          
          // Remover decoração e descartáveis do processamento individual
          delete itemsByCategory['decoracao'];
          delete itemsByCategory['descartaveis'];
        }

        // 4. Criar um registro separado para cada categoria restante do fornecedor
        for (const [category, categoryItems] of Object.entries(itemsByCategory)) {
          // Determinar data baseada na categoria
          let categoryDate: string;
          if (['decoracao', 'descartaveis'].includes(category)) {
            // Decoração e descartáveis: 2 dias úteis antes do evento
            categoryDate = calculateDeliveryDate(eventDate);
          } else {
            // Doces e salgados: data do evento
            categoryDate = formatDateForStorage(new Date(eventDate));
          }

          // Determinar horários baseado na categoria específica
          let startTime = '09:00';
          let endTime = '18:00';

          // Se é categoria com horário específico (salgados, buffet ou doces), usar horário específico do fornecedor
          if (['salgados', 'buffet', 'doces'].includes(category)) {
            // Buscar horário específico para este fornecedor primeiro
            const supplierSpecificTime = supplierTimings[supplierId];
            startTime = supplierSpecificTime || horarioInicio || '09:00';
            console.log(`Using start time for supplier ${supplierId} (${category}):`, startTime, {
              supplierSpecificTime,
              horarioInicio,
              fallback: '09:00'
            });

            // Buscar event_hour_time do produto para calcular endTime (apenas para salgados)
            if (category === 'salgados' && categoryItems.length > 0) {
              const productId = categoryItems[0].id;
              const {
                data: productData
              } = await supabase.from('suppliers_product').select('event_hour_time').eq('id', productId).maybeSingle();
              if (productData && productData.event_hour_time) {
                const startHour = parseInt(startTime.split(':')[0]);
                const endHour = startHour + productData.event_hour_time;
                endTime = `${endHour.toString().padStart(2, '0')}:00`;
                console.log(`Calculated end time for salgados: ${endTime} (${productData.event_hour_time}h duration)`);
              }
            } else if (category === 'doces') {
              // Para doces, manter o horário do cliente ou configurar como necessário
              endTime = startTime; // Pode ser ajustado conforme necessário
            }
          } else if (['decoracao', 'descartaveis'].includes(category)) {
            // Decoração e descartáveis sempre usam horário fixo
            startTime = '09:00';
            endTime = '18:00';
          }

          console.log(`Category ${category} timing: ${startTime} - ${endTime}, date: ${categoryDate}`);

          // Preparar lista de itens do menu apenas para esta categoria
          const menuItems = categoryItems.map((item: any) => {
            // Para diferentes tipos de produtos, usar campos apropriados para o nome
            const itemName = item.name || item.product_name || item.product || item.sub_product || `${item.product || 'Produto'} ${item.sub_product || ''}`.trim();
            return {
              name: itemName,
              category: item.category || 'outros',
              quantity: item.quantity || 1,
              ...(item.color && {
                color: item.color
              }),
              ...(item.size && {
                size: item.size
              }),
              ...(item.material && {
                material: item.material
              })
            };
          });
          console.log(`Menu items for supplier ${supplierData.name} - category ${category}:`, menuItems);

          // Determinar endereço de entrega baseado na categoria e na escolha do usuário
          const isDeliveryCategory = ['decoracao', 'descartaveis'].includes(category);
          const shouldUseAlternativeAddress = isDeliveryCategory && !useCurrentAddress && deliveryAddressData;
          console.log(`Address logic for category ${category}:`, {
            isDeliveryCategory,
            useCurrentAddress,
            shouldUseAlternativeAddress,
            hasDeliveryAddressData: !!deliveryAddressData
          });

          // Criar registro de entrega específico para esta categoria
          const deliveryRecord = {
            order_number: eventCode,
            supplier_id: (supplierData as any).id,
            supplier_name: (supplierData as any).name,
            supplier_logo: (supplierData as any).logo_url,
            category: category,
            date: categoryDate, // Data calculada baseada na categoria
            menu_items: menuItems,
            value: formatMonetaryValue(totalSplit), // Net amount supplier receives
            delivery_address: shouldUseAlternativeAddress ? {
              address_code: formatCepForStorage(deliveryAddressData.cep),
              address_location: deliveryAddressData.endereco,
              address_number: deliveryAddressData.numero,
              address_complement: deliveryAddressData.complemento,
              address_city: deliveryAddressData.cidade,
              address_state: deliveryAddressData.estado,
              recipient_name: deliveryAddressData.remetente
            } : {
              address_code: formatCepForStorage(cep),
              address_location: endereco,
              address_number: numero,
              address_complement: complemento,
              address_city: cidade,
              address_state: estado
            },
            start_time: startTime,
            end_time: endTime,
            status: 'aguardando pagamento',
            payments: payments,
            created_at: new Date().toISOString()
          };
          deliveryData.push(deliveryRecord);
          console.log(`Added delivery record for ${supplierData.name} - ${category}:`, deliveryRecord);
        }
      } catch (error) {
        console.error('Error processing supplier:', supplierId, error);
        continue;
      }
    }
    console.log('Final delivery data:', deliveryData);
    return deliveryData;
  };

  const handleFestaSubmit = async () => {
    // Validar todos os campos obrigatórios
    if (!validateForm()) {
      return;
    }
    if (!user) {
      toast.error("Você precisa estar logado para salvar as informações da festa");
      return;
    }
    setLoading(true);
    try {
      // 1. Buscar dados da simulação primeiro
      const {
        data: simulationData,
        error: simError
      } = await supabase.from('event_simulations').select('event_date, guests, calculated_total, selected_suppliers').eq('id', simulationId).maybeSingle();
      if (simError) {
        console.error('Error fetching simulation:', simError);
        toast.error('Erro ao buscar dados da simulação');
        return;
      }
      if (!simulationData) {
        toast.error('Simulação não encontrada');
        return;
      }

      // 2. Gerar código do evento
      const eventCode = await generateEventCode();

      // 3. Gerar dados de entrega dos fornecedores
      console.log('Passing supplierTimings to generateDeliveryData:', supplierTimings);
      console.log('Delivery address info:', {
        confirmCurrentAddress,
        deliveryAddress
      });
      const deliverySupplierData = await generateDeliveryData(simulationData.selected_suppliers || {}, eventCode, simulationData.event_date, supplierTimings, deliveryAddress, confirmCurrentAddress, simulationData.guests);

      // 4. Criar registro na tabela events com campos de auditoria
      const baseEventData = {
        user_id: user.id,
        event_type: tipoEvento,
        type_of_event: tipoEvento,
        party_name: festaNome,
        event_date: simulationData.event_date,
        guest_count: simulationData.guests,
        total_value: formatMonetaryValue(simulationData.calculated_total || 0),
        payment_method: 'cartao_credito',
        status: 'aguardando pagamento',
        address_location: endereco,
        address_number: numero,
        address_complement: complemento,
        address_code: formatCepForStorage(cep),
        address_locality: bairro,
        address_city: cidade,
        address_state: estado,
        party_details: detalhes,
        party_time: horarioInicio,
        party_time_supplier: horarioFornecedor || null,
        selected_suppliers: simulationData.selected_suppliers || {},
        delivery_supplier: deliverySupplierData,
        additional_details: detalhes,
        event_code: eventCode
      };
      const eventData = getAuditFieldsForInsert(baseEventData);
      const {
        data: createdEvent,
        error: eventError
      } = await supabase.from('events').insert(eventData).select().single();
      if (eventError) {
        console.error('Error creating event:', eventError);
        toast.error('Erro ao criar evento');
        return;
      }
      
      // 5. Redirecionar diretamente para a página de checkout com o ID do evento
      toast.success("Informações da festa salvas com sucesso!");
      navigate(`/checkout/${createdEvent.id}`);
    } catch (error) {
      console.error('Error saving party info:', error);
      toast.error('Erro ao salvar informações da festa');
    } finally {
      setLoading(false);
    }
  };

  return <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gradient-to-b from-accent to-white">
        <div className="container-custom">
          {/* Botão Voltar */}
          <Button variant="outline" onClick={async () => {
          if (simulationId) {
            try {
              await supabase.from('event_simulations').update({
                status: 'simulation'
              }).eq('id', simulationId);
            } catch (error) {
              console.error('Error updating simulation status:', error);
            }
            navigate(`/evento-detalhe?simulationId=${simulationId}`);
          } else {
            navigate('/evento-detalhe');
          }
        }} className="mb-6 flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>

          <div className="max-w-4xl mx-auto flex flex-col gap-8">
            
            {/* Loading simulation data */}
            {loadingSimulation && <Card className="border-none shadow-lg">
                <CardContent className="py-12 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-gray-600">Carregando dados da simulação...</p>
                </CardContent>
              </Card>}

            {/* Seção de Login - mostra primeiro se requireLogin=true */}
            {currentStep === 'login' && <Card className="border-none shadow-lg">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl font-bold">Entre na sua conta</CardTitle>
                  <p className="text-gray-600">Faça login para continuar com os detalhes da sua festa</p>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    {!isLoginView && <div className="space-y-2">
                        <Label htmlFor="name">Nome completo</Label>
                        <Input id="name" type="text" placeholder="Seu nome completo" required value={fullName} onChange={e => setFullName(e.target.value)} />
                      </div>}
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">E-mail</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input id="email" type="email" placeholder="seu@email.com" required className="pl-10" value={email} onChange={e => setEmail(e.target.value)} />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">Senha</Label>
                        {isLoginView && <button type="button" className="text-sm text-primary hover:text-primary/80">
                            Esqueceu a senha?
                          </button>}
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                        <Input id="password" type="password" placeholder="••••••••" required className="pl-10" value={password} onChange={e => setPassword(e.target.value)} />
                      </div>
                    </div>
                    
                    {isLoginView && <div className="flex items-center space-x-2">
                        <Checkbox id="remember" checked={rememberMe} onCheckedChange={checked => setRememberMe(!!checked)} />
                        <Label htmlFor="remember" className="text-sm">
                          Lembrar de mim
                        </Label>
                      </div>}
                    
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={loading}>
                      {loading ? isLoginView ? "Entrando..." : "Criando conta..." : isLoginView ? "Entrar" : "Cadastrar"}
                    </Button>
                  </form>
                  
                  <div className="mt-6 text-center">
                    <p className="text-sm">
                      {isLoginView ? "Não tem uma conta?" : "Já tem uma conta?"}{" "}
                      <button type="button" onClick={() => setIsLoginView(!isLoginView)} className="text-primary font-medium hover:text-primary/80">
                        {isLoginView ? "Cadastre-se" : "Entre"}
                      </button>
                    </p>
                  </div>
                  
                  <div className="text-center text-sm text-gray-600 mt-4">
                    ou continue com
                  </div>
                  
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <Button variant="outline" type="button" className="flex items-center justify-center">
                      <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.27 0 3.198 2.698 1.24 6.65l4.026 3.115Z" />
                        <path fill="#34A853" d="M16.04 18.013c-1.09.703-2.474 1.078-4.04 1.078a7.077 7.077 0 0 1-6.723-4.823l-4.04 3.067A11.965 11.965 0 0 0 12 24c2.933 0 5.735-1.043 7.834-3l-3.793-2.987Z" />
                        <path fill="#4A90E2" d="M19.834 21c2.195-2.048 3.62-5.096 3.62-9 0-.71-.109-1.473-.272-2.182H12v4.637h6.436c-.317 1.559-1.17 2.766-2.395 3.558L19.834 21Z" />
                        <path fill="#FBBC05" d="M5.277 14.268A7.12 7.12 0 0 1 4.909 12c0-.782.125-1.533.357-2.235L1.24 6.65A11.934 11.934 0 0 0 0 1.92.445 3.73 1.237 5.335l4.04-3.067Z" />
                      </svg>
                      Google
                    </Button>
                    <Button variant="outline" type="button" className="flex items-center justify-center">
                      <svg className="h-5 w-5 mr-2" fill="#1877F2" viewBox="0 0 24 24">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                      Facebook
                    </Button>
                  </div>
                </CardContent>
              </Card>}

            {/* Formulário da Festa - mostra após login */}
            {currentStep === 'form' && !loadingSimulation && <Card className="border-none shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <PartyPopper className="h-6 w-6 text-primary" />
                    <CardTitle className="text-2xl font-bold">Conte-nos sobre sua festa</CardTitle>
                  </div>
                   <div className="flex items-center gap-2 mt-2">
                     <div className={`h-2 w-8 rounded-full ${festaNome.trim() ? 'bg-primary' : 'bg-gray-200'} transition-colors`} />
                     <div className={`h-2 w-8 rounded-full ${progression.showEventType && tipoEvento ? 'bg-primary' : 'bg-gray-200'} transition-colors`} />
                     <div className={`h-2 w-8 rounded-full ${progression.showLocation && endereco && cep && bairro && cidade && estado && numero ? 'bg-primary' : 'bg-gray-200'} transition-colors`} />
                     {!progression.hasOnlyDeliveryProducts && <div className={`h-2 w-8 rounded-full ${progression.showTime && horarioInicio ? 'bg-primary' : 'bg-gray-200'} transition-colors`} />}
                     {showProductDeliveryStep && <div className={`h-2 w-8 rounded-full ${confirmCurrentAddress || deliveryAddress.cep && deliveryAddress.endereco && deliveryAddress.cidade && deliveryAddress.estado && deliveryAddress.numero && deliveryAddress.remetente ? 'bg-primary' : 'bg-gray-200'} transition-colors`} />}
                   </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* 1. Nome da festa - sempre visível */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <PartyPopper className="h-5 w-5 text-orange-500" />
                      <Label className={`text-lg font-semibold ${errors.festaNome ? 'text-red-500' : ''}`}>
                        1. Dê um nome para sua festa *
                      </Label>
                    </div>
                    <Input placeholder="Ex: Festa de Aniversário da Maria, Chá de Bebê do João..." value={festaNome} onChange={e => {
                  setFestaNome(e.target.value);
                  if (errors.festaNome && e.target.value.trim()) {
                    setErrors(prev => ({
                      ...prev,
                      festaNome: false
                    }));
                  }
                }} className={`w-full ${errors.festaNome ? 'border-red-500' : ''}`} />
                    {errors.festaNome && <p className="text-red-500 text-sm">Nome da festa é obrigatório</p>}
                  </div>

                  {/* 2. Tipo de evento - aparece após nome */}
                  {progression.showEventType && <div className="space-y-2 animate-in slide-in-from-top-4 duration-500">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-orange-500" />
                        <Label className={`text-lg font-semibold ${errors.tipoEvento ? 'text-red-500' : ''}`}>
                          2. Qual tipo de evento está organizando? *
                        </Label>
                      </div>
                      <Select value={tipoEvento} onValueChange={value => {
                  setTipoEvento(value);
                  if (errors.tipoEvento) {
                    setErrors(prev => ({
                      ...prev,
                      tipoEvento: false
                    }));
                  }
                }}>
                        <SelectTrigger className={errors.tipoEvento ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Selecione o tipo de evento" />
                        </SelectTrigger>
                        <SelectContent>
                          {tiposEvento.map(tipo => <SelectItem key={tipo} value={tipo}>
                              {tipo}
                            </SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.tipoEvento && <p className="text-red-500 text-sm">Tipo de evento é obrigatório</p>}
                    </div>}

                  {/* 3. Local da festa - aparece após tipo */}
                  {progression.showLocation && <div className="space-y-4 animate-in slide-in-from-top-4 duration-500">
                      <div className="flex items-center gap-2">
                        <Home className="h-5 w-5 text-orange-500" />
                        <Label className="text-lg font-semibold">3. Onde será a festa? *</Label>
                      </div>
                      
                      <div className="space-y-3 bg-gray-50 rounded-lg p-4">
                        <div>
                          <Label className={`text-sm text-gray-600 ${errors.endereco ? 'text-red-500' : ''}`}>
                            Endereço *
                          </Label>
                          <Input placeholder="Nome da rua ou avenida" value={endereco} onChange={e => {
                      setEndereco(e.target.value);
                      if (errors.endereco && e.target.value.trim()) {
                        setErrors(prev => ({
                          ...prev,
                          endereco: false
                        }));
                      }
                    }} className={errors.endereco ? 'border-red-500' : ''} />
                          {errors.endereco && <p className="text-red-500 text-sm">Endereço é obrigatório</p>}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <Label className={`text-sm text-gray-600 ${errors.numero ? 'text-red-500' : ''}`}>
                              Número *
                            </Label>
                            <Input placeholder="123" value={numero} onChange={e => {
                        setNumero(e.target.value);
                        if (errors.numero && e.target.value.trim()) {
                          setErrors(prev => ({
                            ...prev,
                            numero: false
                          }));
                        }
                      }} className={errors.numero ? 'border-red-500' : ''} />
                            {errors.numero && <p className="text-red-500 text-sm">Número é obrigatório</p>}
                          </div>
                          <div>
                            <Label className="text-sm text-gray-600">Complemento</Label>
                            <Input placeholder="Apto, casa, etc." value={complemento} onChange={e => setComplemento(e.target.value)} />
                          </div>
                        </div>
                        
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                           <div>
                             <Label className={`text-sm text-gray-600 ${errors.cep ? 'text-red-500' : ''}`}>
                               CEP * {loadingCep && <span className="text-blue-500">Buscando...</span>}
                             </Label>
                             <Input placeholder="12345-678" value={cep} onChange={e => handleCepChange(e.target.value)} className={errors.cep ? 'border-red-500' : ''} disabled={loadingCep} />
                             {errors.cep && <p className="text-red-500 text-sm">CEP é obrigatório</p>}
                           </div>
                           <div>
                             <Label className="text-sm text-gray-600">
                               Bairro
                             </Label>
                             <Input placeholder="Ex: Vila Madalena, Centro..." value={bairro} onChange={e => setBairro(e.target.value)} />
                           </div>
                         </div>
                         
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                           <div>
                             <Label className={`text-sm text-gray-600 ${errors.cidade ? 'text-red-500' : ''}`}>
                               Cidade *
                             </Label>
                             <Input placeholder="Ex: São Paulo, Rio de Janeiro..." value={cidade} onChange={e => {
                         setCidade(e.target.value);
                         if (errors.cidade && e.target.value.trim()) {
                           setErrors(prev => ({
                             ...prev,
                             cidade: false
                           }));
                         }
                       }} className={errors.cidade ? 'border-red-500' : ''} />
                             {errors.cidade && <p className="text-red-500 text-sm">Cidade é obrigatória</p>}
                           </div>
                        
                           <div>
                             <Label className={`text-sm text-gray-600 ${errors.estado ? 'text-red-500' : ''}`}>
                               Estado *
                             </Label>
                             <Input placeholder="Ex: SP, RJ, MG..." value={estado} onChange={e => {
                         setEstado(e.target.value);
                         if (errors.estado && e.target.value.trim()) {
                           setErrors(prev => ({
                             ...prev,
                             estado: false
                           }));
                         }
                       }} className={errors.estado ? 'border-red-500' : ''} />
                             {errors.estado && <p className="text-red-500 text-sm">Estado é obrigatório</p>}
                           </div>
                         </div>
                      </div>
                    </div>}

                  {/* 4. Horário do Início dos Serviços - aparece após local, mas apenas se NÃO for apenas produtos de entrega */}
                  {progression.showTime && !progression.hasOnlyDeliveryProducts && <ImprovedTimeSection selectedSuppliers={selectedSuppliers} supplierTimings={supplierTimings} setSupplierTimings={setSupplierTimings} errors={errors} setErrors={setErrors} />}

                   {/* 5. Data e Hora para Recebimento dos Produtos - aparece após horários se houver produtos de entrega, OU após local completo se for apenas produtos de entrega */}
                   {(progression.showTime || (progression.hasOnlyDeliveryProducts && locationComplete)) && showProductDeliveryStep && 
                    (progression.hasOnlyDeliveryProducts || Object.values(supplierTimings).some(timing => timing.trim())) && 
                    <div className="space-y-6 animate-in slide-in-from-top-4 duration-500">
                       <div className="flex items-center gap-2">
                         <Package className="h-5 w-5 text-orange-500" />
                         <Label className="text-lg font-semibold">5. Data e Hora para Recebimento dos Produtos</Label>
                       </div>
                       
                       <div className="grid gap-6">
                         {(() => {
                    const {
                      suppliers,
                      totalItems
                    } = getDeliverySuppliers();
                    return <>
                               {/* Card de Produtos de Entrega */}
                               <div className="bg-white rounded-xl p-6 border shadow-sm animate-in slide-in-from-top-2 duration-300">
                                 <div className="flex items-center gap-3 mb-4">
                                   <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                     <Package className="h-5 w-5 text-orange-600" />
                                   </div>
                                   <div>
                                     <h3 className="font-semibold text-gray-900">Produtos para Entrega</h3>
                                     <p className="text-sm text-gray-600">Decoração e Descartáveis • {totalItems} itens</p>
                                   </div>
                                 </div>
                                 
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                   <div className="flex items-center gap-2">
                                     <Calendar className="h-4 w-4 text-orange-600" />
                                     <span className="font-medium">Data de entrega:</span>
                                     <span className="text-orange-600 font-semibold">
                                       {calculateDeliveryDate(simulationEventDate)}
                                     </span>
                                   </div>
                                   
                                   <div className="flex items-center gap-2">
                                     <Timer className="h-4 w-4 text-orange-600" />
                                     <span className="font-medium">Horário:</span>
                                     <span className="text-orange-600 font-semibold">9h às 18h</span>
                                   </div>
                                 </div>
                               </div>

                               {/* Card de Endereço de Entrega */}
                               <div className="bg-white rounded-xl p-6 border shadow-sm animate-in slide-in-from-top-2 duration-300">
                                 <div className="flex items-center gap-3 mb-4">
                                   <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                     <MapPin className="h-5 w-5 text-blue-600" />
                                   </div>
                                   <div>
                                     <h3 className="font-semibold text-gray-900">Endereço de Entrega</h3>
                                     <p className="text-sm text-gray-600">Local onde os produtos serão entregues</p>
                                   </div>
                                 </div>
                                 
                                  {/* Endereço de entrega com lógica dinâmica */}
                                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                                    <div className="flex items-start gap-2">
                                      <Home className="h-4 w-4 text-gray-500 mt-0.5" />
                                      <div className="text-sm">
                                        {(() => {
                                          const addressInfo = getDeliveryDisplayAddress();
                                          return (
                                            <>
                                              <p className="font-medium text-gray-900">
                                                {addressInfo.isAlternative ? 'Endereço alternativo:' : 'Endereço da festa:'}
                                              </p>
                                              {addressInfo.recipient && (
                                                <p className="text-gray-700 font-medium">{addressInfo.recipient}</p>
                                              )}
                                              <p className="text-gray-700">{addressInfo.formatted1}</p>
                                              <p className="text-gray-700">{addressInfo.formatted2}</p>
                                            </>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  </div>

                                 {/* Botão único para alterar endereço */}
                                 <Dialog open={showDeliveryModal} onOpenChange={setShowDeliveryModal}>
                                   <DialogTrigger asChild>
                                     <Button 
                                       type="button" 
                                       variant="outline" 
                                       onClick={() => {
                                         setConfirmCurrentAddress(false);
                                         setShowDeliveryModal(true);
                                       }} 
                                       className="w-full flex items-center gap-2"
                                     >
                                       <Truck className="h-4 w-4" />
                                       Quero que entregue em outro endereço
                                     </Button>
                                   </DialogTrigger>
                                   
                                   <DialogContent className="max-w-2xl">
                                     <DialogHeader>
                                       <DialogTitle className="flex items-center gap-2">
                                         <User className="h-5 w-5 text-primary" />
                                         Endereço para Entrega dos Produtos
                                       </DialogTitle>
                                     </DialogHeader>
                                     
                                     <div className="space-y-4">
                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                          <div>
                                            <Label className="text-sm font-medium">CEP *</Label>
                                            <div className="relative">
                                              <Input 
                                                placeholder="12345-678" 
                                                value={deliveryAddress.cep} 
                                                onChange={e => handleDeliveryAddressChange(e.target.value)}
                                                disabled={loadingDeliveryCep}
                                              />
                                              {loadingDeliveryCep && (
                                                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
                                              )}
                                            </div>
                                          </div>
                                         <div>
                                           <Label className="text-sm font-medium">Remetente *</Label>
                                           <Input placeholder="Nome de quem receberá" value={deliveryAddress.remetente} onChange={e => setDeliveryAddress(prev => ({
                                    ...prev,
                                    remetente: e.target.value
                                  }))} />
                                         </div>
                                       </div>

                                       <div>
                                         <Label className="text-sm font-medium">Endereço *</Label>
                                         <Input placeholder="Nome da rua ou avenida" value={deliveryAddress.endereco} onChange={e => setDeliveryAddress(prev => ({
                                  ...prev,
                                  endereco: e.target.value
                                }))} />
                                       </div>

                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                         <div>
                                           <Label className="text-sm font-medium">Número *</Label>
                                           <Input placeholder="123" value={deliveryAddress.numero} onChange={e => setDeliveryAddress(prev => ({
                                    ...prev,
                                    numero: e.target.value
                                  }))} />
                                         </div>
                                         <div>
                                           <Label className="text-sm font-medium">Complemento</Label>
                                           <Input placeholder="Apto, casa, etc." value={deliveryAddress.complemento} onChange={e => setDeliveryAddress(prev => ({
                                    ...prev,
                                    complemento: e.target.value
                                  }))} />
                                         </div>
                                       </div>

                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                         <div>
                                           <Label className="text-sm font-medium">Cidade *</Label>
                                           <Input placeholder="Ex: São Paulo" value={deliveryAddress.cidade} onChange={e => setDeliveryAddress(prev => ({
                                    ...prev,
                                    cidade: e.target.value
                                  }))} />
                                         </div>
                                         <div>
                                           <Label className="text-sm font-medium">Estado *</Label>
                                           <Input placeholder="Ex: SP" value={deliveryAddress.estado} onChange={e => setDeliveryAddress(prev => ({
                                    ...prev,
                                    estado: e.target.value
                                  }))} />
                                         </div>
                                       </div>

                                       <div className="flex gap-3 pt-4">
                                         <Button type="button" variant="outline" onClick={() => setShowDeliveryModal(false)} className="flex-1">
                                           Cancelar
                                         </Button>
                                         <Button type="button" onClick={() => {
                                  if (deliveryAddress.cep && deliveryAddress.endereco && deliveryAddress.cidade && deliveryAddress.estado && deliveryAddress.numero && deliveryAddress.remetente) {
                                    setShowDeliveryModal(false);
                                    toast.success("Endereço de entrega salvo!");
                                  } else {
                                    toast.error("Preencha todos os campos obrigatórios");
                                  }
                                }} className="flex-1 bg-primary hover:bg-primary/90">
                                           Salvar Endereço
                                         </Button>
                                       </div>
                                     </div>
                                   </DialogContent>
                                  </Dialog>
                               </div>

                               {/* Caixa informativa em laranja */}
                               <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg animate-in slide-in-from-top-1 duration-200">
                                 <p className="text-sm text-black">
                                   <span className="font-medium">💡 Importante:</span> Os produtos de decoração e descartáveis chegam <strong>2 dias antes da festa</strong> para que você tenha tempo de organizar tudo perfeitamente
                                 </p>
                               </div>
                             </>;
                  })()}
                       </div>
                   </div>}

                   {/* Submit button - show when appropriate conditions are met */}
                   {((progression.showTime && !progression.hasOnlyDeliveryProducts) || 
                     (progression.hasOnlyDeliveryProducts && locationComplete)) && 
                    (!showProductDeliveryStep || 
                     (confirmCurrentAddress || 
                      (deliveryAddress.cep && deliveryAddress.endereco && deliveryAddress.cidade && deliveryAddress.estado && deliveryAddress.numero && deliveryAddress.remetente))) && (
                     <Button onClick={handleFestaSubmit} className="w-full bg-primary hover:bg-primary/90 text-white" disabled={loading || loadingSimulation}>
                       {loading ? 'Preparando pagamento...' : 'Ir para Pagamento'}
                     </Button>
                   )}
                 </CardContent>
               </Card>}
          </div>
        </div>
      </main>
      
      <Footer />
    </div>;
};

export default InfosFesta;
