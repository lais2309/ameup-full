
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { categories } from "./event-simulator/EventTypes";

interface FeaturedSupplier {
  id: string;
  name: string;
  service_type: string;
  description: string | null;
  logo_url: string | null;
}

const fetchFeaturedSuppliers = async (): Promise<FeaturedSupplier[]> => {
  const { data, error } = await supabase
    .from('suppliers')
    .select('id, name, service_type, description, logo_url')
    .eq('featured', true)
    .eq('is_active', true)
    .eq('is_approved', true)
    .limit(6);

  if (error) {
    console.error('Error fetching featured suppliers:', error);
    throw error;
  }

  return data || [];
};

const FeaturedSuppliers = () => {
  const { data: suppliers = [], isLoading, error } = useQuery({
    queryKey: ['featured-suppliers'],
    queryFn: fetchFeaturedSuppliers,
  });

  if (isLoading) {
    return (
      <section className="py-8 sm:py-16 md:py-24 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-ubuntu">Fornecedores Parceiros</h2>
            <p className="text-base sm:text-lg text-gray-600 px-4 sm:px-0">
              Profissionais qualificados e verificados para tornar seu evento inesquecível
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
            {[...Array(6)].map((_, index) => (
              <Card key={index} className="border-none shadow-sm rounded-xl overflow-hidden">
                <div className="aspect-video relative overflow-hidden bg-gray-100 animate-pulse" />
                <CardContent className="p-3 sm:p-5">
                  <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                  <div className="h-3 bg-gray-200 rounded animate-pulse mb-3" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const getCategoryLabel = (serviceType: string) => {
    const category = categories.find(cat => cat.id === serviceType);
    return category ? category.label : serviceType;
  };

  const getCategoriesLabels = (serviceTypes: string) => {
    const labels = serviceTypes.split(",").map((e) => getCategoryLabel(e))
    return labels.join(", ")
  };

  if (error || suppliers.length === 0) {
    return (
      <section className="py-8 sm:py-16 md:py-24 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-ubuntu">Fornecedores Parceiros</h2>
            <p className="text-base sm:text-lg text-gray-600">
              Erro ao carregar fornecedores.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-16 md:py-24 bg-white">
      <div className="container-custom">
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl mb-3 sm:mb-4 font-ubuntu">Fornecedores Parceiros</h2>
          <p className="text-base sm:text-lg text-gray-600 px-4 sm:px-0">
            Profissionais qualificados e verificados para tornar seu evento inesquecível
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
          {suppliers.map((supplier) => (
            <Card key={supplier.id} className="border-none shadow-sm hover:shadow-lg transition-shadow duration-300 rounded-xl overflow-hidden group">
              <div className="aspect-video relative overflow-hidden bg-gray-100 flex items-center justify-center">
                <img 
                  src={supplier.logo_url || "/placeholder.svg"} 
                  alt={supplier.name}
                  className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <CardContent className="p-3 sm:p-5">
                <span className="text-sm text-primary font-medium mb-2 block">
                  {getCategoriesLabels(supplier.service_type)}
                </span>
                <h3 className="font-semibold text-base sm:text-lg mb-1 sm:mb-2">{supplier.name}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                  {supplier.description || "Fornecedor especializado em eventos"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="flex justify-center mt-8 sm:mt-12">
          <Link to="/fornecedores">
            <Button variant="outline" className="rounded-full border-primary text-primary hover:bg-primary/10 text-sm sm:text-base">
              Ver todos os fornecedores
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedSuppliers;
