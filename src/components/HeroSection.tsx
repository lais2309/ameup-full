import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { getUserActiveSimulations } from "@/services/simulationService";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import EventFiltersForm, { EventFiltersData } from "./EventFiltersForm";
interface HeroSectionProps {
  onSimulate?: (formData: any) => void;
}
const HeroSection = ({
  onSimulate
}: HeroSectionProps) => {
  const navigate = useNavigate();
  const {
    user
  } = useAuth();
  const [hasActiveSimulations, setHasActiveSimulations] = useState(false);
  useEffect(() => {
    if (user) {
      getUserActiveSimulations(user.id).then(simulations => {
        setHasActiveSimulations(simulations.length > 0);
      });
    }
  }, [user]);
  const handleFormSubmit = async (formData: EventFiltersData) => {
    try {
      // Format date as YYYY-MM-DD to avoid timezone issues
      const dateString = formData.date!.getFullYear() + '-' + String(formData.date!.getMonth() + 1).padStart(2, '0') + '-' + String(formData.date!.getDate()).padStart(2, '0');

      // Create initial simulation record
      const simulationData = {
        guests: formData.guestCount.toString(),
        budget: formData.budget.toString(),
        date: dateString,
        // Use local date string instead of ISO
        eventType: 'festa',
        selectedCategories: formData.selectedCategories,
        selectedSuppliers: {},
        location: {
          city: 'São Paulo',
          state: 'SP',
          cep: formData.cep
        },
        cep: formData.cep
      };
      console.log("Creating initial simulation record:", simulationData);

      // Save initial simulation and get simulationId
      const {
        saveEventSimulation
      } = await import("@/components/event-simulator/utils/apiService");
      const simulationId = await saveEventSimulation(simulationData, user?.id);
      if (simulationId) {
        // Store simulationId in sessionStorage for later use
        const {
          updateCacheData
        } = await import("@/utils/sessionStorage");
        updateCacheData('simulationId', simulationId);
        console.log("Initial simulation created with ID:", simulationId);

        // Navigate with simulationId
        navigate(`/resultados-busca?simulationId=${simulationId}`);
      } else {
        // Fallback to old method if simulation creation fails
        const params = new URLSearchParams({
          categories: formData.selectedCategories.join(','),
          guests: formData.guestCount.toString(),
          budget: formData.budget.toString(),
          date: dateString,
          // Use local date string here too
          cep: formData.cep
        });
        navigate(`/resultados-busca?${params.toString()}`);
      }
      if (onSimulate) {
        onSimulate(formData);
      }
    } catch (error) {
      console.error("Error creating initial simulation:", error);

      // Fallback to old method if anything fails
      const dateString = formData.date!.getFullYear() + '-' + String(formData.date!.getMonth() + 1).padStart(2, '0') + '-' + String(formData.date!.getDate()).padStart(2, '0');
      const params = new URLSearchParams({
        categories: formData.selectedCategories.join(','),
        guests: formData.guestCount.toString(),
        budget: formData.budget.toString(),
        date: dateString,
        // Use local date string in fallback too
        cep: formData.cep
      });
      navigate(`/resultados-busca?${params.toString()}`);
      if (onSimulate) {
        onSimulate(formData);
      }
    }
  };
  return <div className="bg-white min-h-screen">
      {/* Hero Section with Form */}
      <div className="relative bg-gradient-to-br from-primary/90 to-amber-600/90 py-16 min-h-[90vh] flex items-center" style={{
      backgroundImage: "url(https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/image-introdution/image1.jpg)",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundBlendMode: 'overlay'
    }}>
        <div className="container-custom w-full">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white">
              Sonhe seu evento, nós conectamos tudo para torná-lo real
            </h1>
          </div>

          <div className="max-w-5xl mx-auto space-y-6">
            {hasActiveSimulations && <div className="text-center">
                
              </div>}
            
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <EventFiltersForm onSubmit={handleFormSubmit} submitButtonText="Simule seu evento" />
            </div>
          </div>
        </div>
      </div>
    </div>;
};
export default HeroSection;