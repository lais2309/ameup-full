import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Event, getFilteredEvents } from "@/services/eventService";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DemoAlert from "@/components/events/DemoAlert";
import { getDemoEvents } from "@/components/events/utils";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users, Clock, Star, Eye, MessageSquare, Plus, Edit, Package, CreditCard, XCircle, MessageCircle } from "lucide-react";
import EventStatusBadge from "@/components/events/EventStatusBadge";
import HiredSuppliersModal from "@/components/events/HiredSuppliersModal";
import EditEventModal from "@/components/events/EditEventModal";
import SupplierMenuModal from "@/components/events/SupplierMenuModal";
import FloatingChat from "@/components/events/FloatingChat";
import DetailedMenuModal from "@/components/events/DetailedMenuModal";
import { ContractedServicesModal } from "@/components/events/ContractedServicesModal";
import EventScheduleSection from "@/components/events/EventScheduleSection";
import { supabase } from "@/integrations/supabase/client";
import WhatsAppFallbackModal from "@/components/events/WhatsAppFallbackModal";
import { useWhatsAppContact } from "@/hooks/useWhatsAppContact";
import EventNavigationButtons from "@/components/events/EventNavigationButtons";

const EventsPage = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoadingEvents, setIsLoadingEvents] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);
  const [showSuppliersModal, setShowSuppliersModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [selectedSupplierForMenu, setSelectedSupplierForMenu] = useState<any>(null);
  const [showDetailedMenuModal, setShowDetailedMenuModal] = useState(false);
  const [showContractedServices, setShowContractedServices] = useState(false);
  const [highlightEventId, setHighlightEventId] = useState<string | null>(null);
  const [firstName, setFirstName] = useState<string>('');
  const [selectedEventIndex, setSelectedEventIndex] = useState(0);

  const {
    handleWhatsAppContact,
    isLoading: whatsappLoading,
    showFallbackModal,
    setShowFallbackModal,
    contactInfo,
    copyToClipboard
  } = useWhatsAppContact();

  // Filtrar eventos futuros para navegação
  const futureEvents = events.filter(event => {
    const eventDate = new Date(event.event_date + 'T00:00:00');
    const today = new Date();
    return eventDate >= today;
  });

  // Evento atual selecionado
  const currentEvent = futureEvents[selectedEventIndex];

  // Function to format address without duplication
  const formatAddress = (event: Event) => {
    const addressParts = [event.address_location, event.address_number, event.address_complement].filter(Boolean);
    const locationParts = [event.address_city, event.address_state].filter(Boolean);
    const addressString = addressParts.join(', ');
    const locationString = locationParts.join('/');
    if (addressString && locationString) {
      return `${addressString} - ${locationString}`;
    } else if (addressString) {
      return addressString;
    } else if (locationString) {
      return locationString;
    }
    return "Endereço não informado";
  };

  useEffect(() => {
    if (!user && !isLoading) {
      setDemoMode(true);
    }

    // Fetch user's first name when user is available
    const fetchUserName = async () => {
      if (user) {
        try {
          const {
            data
          } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
          if (data?.full_name) {
            setFirstName(data.full_name.split(' ')[0]);
          } else {
            setFirstName('Usuário');
          }
        } catch (error) {
          console.error("Error fetching user name:", error);
          setFirstName('Usuário');
        }
      } else if (demoMode) {
        setFirstName('Visitante');
      }
    };
    fetchUserName();

    // Check for highlight parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const highlight = urlParams.get('highlight');
    if (highlight) {
      setHighlightEventId(highlight);
      // Auto-scroll to highlighted event after a brief delay
      setTimeout(() => {
        const element = document.getElementById(`event-${highlight}`);
        if (element) {
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        }
      }, 500);
    }
  }, [user, isLoading]);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setIsLoadingEvents(true);
        if (user) {
          // Pass user ID explicitly for additional security
          const eventsData = await getFilteredEvents(user.id);
          setEvents(eventsData);
        } else if (demoMode) {
          setEvents(getDemoEvents());
        }
      } catch (error) {
        console.error("Error fetching events:", error);
        toast.error("Não foi possível carregar seus eventos. Tente novamente mais tarde.");
      } finally {
        setIsLoadingEvents(false);
      }
    };
    fetchEvents();
  }, [user, demoMode]);

  const handleEventClick = (eventId: string) => {
    if (demoMode) {
      toast.info("Você está no modo de demonstração. Faça login para ver os detalhes completos.");
    } else {
      navigate(`/evento-detalhe?id=${eventId}`);
    }
  };

  const handleTalkToSupplier = (event: Event) => {
    setSelectedEvent(event);
    setShowSuppliersModal(true);
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setShowEditModal(true);
  };

  const handleEventUpdated = (updatedEvent: Event) => {
    setEvents(prev => prev.map(event => event.id === updatedEvent.id ? updatedEvent : event));
  };

  const handleShowMenu = (supplier: any) => {
    setSelectedSupplier(supplier);
    setShowMenuModal(true);
  };

  const handleShowDetailedMenu = (supplier: any) => {
    setSelectedSupplierForMenu(supplier);
    setShowDetailedMenuModal(true);
  };

  const handleShowContractedServices = () => {
    setShowContractedServices(true);
  };

  const handleEventSelection = (index: number) => {
    setSelectedEventIndex(index);
  };

  const formatDate = (dateString: string) => {
    try {
      // Parse the date string properly to avoid timezone issues
      const date = new Date(dateString + 'T00:00:00');
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'America/Sao_Paulo'
      });
    } catch (e) {
      return dateString;
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const unreadMessages = {
    '1': 1,
    '2': 0,
    '3': 2
  };

  const mockSuppliers = [{
    id: '1',
    supplier_id: '1',
    supplier_name: 'Doces & Sabores',
    supplier_service: 'Doces',
    value: 450,
    notes: null,
    logo: '/lovable-uploads/4beb4b07-7eec-401d-bd98-e79ae229fa3a.png',
    menu: 'Brigadeiros gourmet, Beijinhos especiais, Bem-casados artesanais, Docinhos de festa'
  }, {
    id: '2',
    supplier_id: '2',
    supplier_name: 'Salgados Premium',
    supplier_service: 'Salgados',
    value: 650,
    notes: null,
    logo: '/lovable-uploads/4beb4b07-7eec-401d-bd98-e79ae229fa3a.png',
    menu: 'Coxinhas especiais, Risoles de camarão, Pastéis variados, Mini sanduíches'
  }, {
    id: '3',
    supplier_id: '3',
    supplier_name: 'Decorações Especiais',
    supplier_service: 'Decoração',
    value: 800,
    notes: null,
    logo: '/lovable-uploads/4beb4b07-7eec-401d-bd98-e79ae229fa3a.png',
    menu: 'Tema Festa Junina Completo: Bandeirinhas, Balões, Mesa decorada, Cenário'
  }];

  const totalEventValue = mockSuppliers.reduce((total, supplier) => total + supplier.value, 0);

  if (isLoadingEvents) {
    return <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-grow flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-orange-500 border-t-transparent mx-auto"></div>
            <p className="text-muted-foreground animate-pulse">Carregando seus eventos...</p>
          </div>
        </main>
        <Footer />
      </div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      
      <main className="flex-grow py-8 px-4 md:px-8 lg:px-16 max-w-7xl mx-auto w-full">
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Olá, {firstName || 'Usuário'}! 👋</h1>
                <p className="text-muted-foreground">Gerencie seus eventos de forma simples e eficiente</p>
              </div>
            </div>
            
            <Button onClick={() => navigate("/")} className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white px-6 py-3" size="lg">
              <Plus className="h-5 w-5 mr-2" />
              Simular um evento
            </Button>
          </div>
          
          {demoMode && <DemoAlert />}
        </div>
        
        {futureEvents.length > 0 && currentEvent ? (
          <div style={{ animationDelay: '0.2s' }} className="space-y-6 animate-fade-in mx-0 px-0">
            {/* Próximo Evento */}
            <section>
              <div className="flex items-center gap-2 mb-6">
                <Star className="h-5 w-5 text-orange-500" />
                <h2 className="text-2xl font-bold text-foreground">Seu Próximo Evento</h2>
              </div>

              {/* Navigation Buttons for Multiple Events - Positioned after title */}
              <EventNavigationButtons 
                events={futureEvents}
                selectedIndex={selectedEventIndex}
                onEventSelect={handleEventSelection}
              />
              
              <Card 
                id={`event-${currentEvent?.id}`} 
                className={`overflow-hidden border-0 text-white transform hover:scale-[1.02] transition-all duration-300 cursor-pointer ${
                  highlightEventId === currentEvent?.id 
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500 ring-4 ring-yellow-300 shadow-xl' 
                    : 'bg-gradient-to-r from-orange-500 to-pink-500'
                }`} 
                onClick={() => handleEditEvent(currentEvent)}
              >
                <CardContent className="p-0">
                  <div className="flex flex-col lg:flex-row">
                    <div className="lg:w-2/5 relative">
                      <div className="aspect-[4/3] lg:aspect-auto lg:h-full bg-black/20 overflow-hidden relative">
                        <img 
                          src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/tyofparty/Design%20sem%20nome%20(1).png" 
                          alt="Próximo evento" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    </div>
                    
                    <div className="lg:w-3/5 p-8 space-y-6 relative">
                      <div className="absolute top-4 right-4 space-y-2">
                        <Badge variant="secondary" className="text-xs bg-white/20 border-white/30">
                          <span className="text-orange-300">#</span>
                          <span className="text-white">{currentEvent?.event_code}</span>
                        </Badge>
                        <div className="flex justify-end">
                          <EventStatusBadge status={currentEvent?.status || 'programado'} />
                        </div>
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold mb-2">{currentEvent?.party_name || currentEvent?.type_of_event}</h3>
                        <p className="text-white/80">{currentEvent?.event_type}</p>
                        <p className="text-xl font-bold mt-2">Valor Total: {formatCurrency(currentEvent?.total_value || 0)}</p>
                      </div>
                      
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <Calendar className="h-5 w-5 text-white/80" />
                          <span className="font-medium">{formatDate(currentEvent?.event_date || '')}</span>
                        </div>
                        
                        <div className="flex items-start gap-3 text-slate-50">
                          <MapPin className="h-5 w-5 text-white/80 mt-0.5" />
                          <div className="flex-1">
                            <span className="font-medium">
                              {formatAddress(currentEvent)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-slate-50">
                          <Users className="h-5 w-5 text-white/80" />
                          <span className="text-base">{currentEvent?.guest_count} convidados</span>
                        </div>

                        <div className="flex items-center gap-3 text-slate-50">
                          <CreditCard className="h-5 w-5 text-white/80" />
                          <span className="text-base">
                            {currentEvent?.payment_method === 'transferencia' ? 'PIX/Transferência' : currentEvent?.payment_method === 'cartao_credito' ? 'Cartão de Crédito' : currentEvent?.payment_method === 'cartao_debito' ? 'Cartão de Débito' : currentEvent?.payment_method === 'dinheiro' ? 'Dinheiro' : 'Forma não informada'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex gap-3 flex-wrap">
                        <Button 
                          variant="outline" 
                          className="bg-white border-white text-orange-600 hover:bg-white/90 flex items-center gap-2" 
                          onClick={e => {
                            e.stopPropagation();
                            handleShowContractedServices();
                          }}
                        >
                          <Package className="h-4 w-4" />
                          Produtos e Serviços Contratados
                        </Button>
                        <Button 
                          className="bg-green-500 hover:bg-green-600 text-white flex items-center gap-2" 
                          onClick={e => {
                            e.stopPropagation();
                            handleWhatsAppContact();
                          }}
                          disabled={whatsappLoading}
                        >
                          <MessageCircle className="h-4 w-4" />
                          {whatsappLoading ? 'Abrindo...' : 'Fale com a Ame'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Fornecedores do Próximo Evento */}
              <div className="mt-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Supplier cards will be implemented here */}
                </div>
              </div>
            </section>

            {/* Programação e Atendimento - Now uses currentEvent correctly with key for re-rendering */}
            <EventScheduleSection 
              key={`event-schedule-${currentEvent.id}-${selectedEventIndex}`}
              event={currentEvent} 
              onChatClick={supplier => {
                // Handle chat functionality here if needed
                console.log('Chat clicked for supplier:', supplier);
              }} 
            />

            {/* Eventos Anteriores - Seção oculta conforme solicitado */}
            {false && events.length > 1 && <section className="animate-fade-in" style={{
          animationDelay: '0.4s'
        }}>
                {/* Conteúdo oculto por enquanto */}
              </section>}
          </div>
        ) : (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-24 h-24 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="h-12 w-12 text-white" />
            </div>
            <h3 className="text-2xl font-semibold mb-4">Nenhum evento encontrado</h3>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              {demoMode ? "Os eventos de demonstração não puderam ser carregados." : "Você não possui eventos ativos no momento. Que tal criar seu próximo evento?"}
            </p>
            <Button onClick={() => navigate("/")} size="lg" className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white px-8 py-3">
              {demoMode ? "Simular um evento" : "Criar meu primeiro evento"}
            </Button>
          </div>
        )}
      </main>
      
      <Footer />
      
      {selectedEvent && <>
          <HiredSuppliersModal isOpen={showSuppliersModal} onClose={() => setShowSuppliersModal(false)} suppliers={mockSuppliers} eventId={selectedEvent.id} />
          
            <EditEventModal isOpen={showEditModal} onClose={() => setShowEditModal(false)} event={selectedEvent} onEventUpdated={handleEventUpdated} status={selectedEvent?.status} readOnly={true} />
        </>}

      <ContractedServicesModal isOpen={showContractedServices} onClose={() => setShowContractedServices(false)} event={currentEvent || null} />

      {selectedSupplier && <SupplierMenuModal isOpen={showMenuModal} onClose={() => setShowMenuModal(false)} supplier={selectedSupplier} />}

      {selectedSupplierForMenu && <DetailedMenuModal isOpen={showDetailedMenuModal} onClose={() => setShowDetailedMenuModal(false)} supplier={selectedSupplierForMenu} />}

      {contactInfo && (
        <WhatsAppFallbackModal
          isOpen={showFallbackModal}
          onClose={() => setShowFallbackModal(false)}
          phoneNumber={contactInfo.phoneNumber}
          message={contactInfo.message}
          onCopyNumber={copyToClipboard}
          onCopyMessage={copyToClipboard}
        />
      )}
    </div>
  );
};

export default EventsPage;
