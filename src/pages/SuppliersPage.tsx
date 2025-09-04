import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { createClient } from '@supabase/supabase-js';
import { categories } from "@/components/event-simulator/EventTypes";

// Simple client without complex types
const supabaseUrl = "https://dfhnhgcouieevvnewott.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmaG5oZ2NvdWllZXZ2bmV3b3R0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY2MjQ5NjAsImV4cCI6MjA2MjIwMDk2MH0.jZlmVqC-GlEcq2h3L9Nh15S1jwfQtVrfzyvgkS2Hbn4";
const supabaseClient = createClient(supabaseUrl, supabaseKey);

interface SupplierType {
  id: string;
  name: string;
  service_type: string;
  description: string | null;
  logo_url: string | null;
}

const fetchSuppliers = async (): Promise<SupplierType[]> => {
  const { data, error } = await supabaseClient
    .from('suppliers')
    .select('id, name, service_type, description, logo_url')
    .eq('apresentation_home', true)
    .order('name');

  if (error) {
    console.error('Error fetching suppliers:', error);
    throw error;
  }

  return (data as SupplierType[]) || [];
};

const SuppliersPage = () => {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: suppliers = [], isLoading, error } = useQuery({
    queryKey: ['suppliers'],
    queryFn: fetchSuppliers,
  });

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (supplier.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getCategoryLabel = (serviceType: string) => {
    const category = categories.find(cat => cat.id === serviceType);
    return category ? category.label : serviceType;
  };

  const getCategoriesLabels = (serviceTypes: string) => {
    const labels = serviceTypes.split(",").map((e) => getCategoryLabel(e))
    return labels.join(", ")
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center mb-12">
              <h1 className="heading-1 mb-4">Fornecedores Parceiros</h1>
              <p className="text-lg text-muted-foreground">
                Conheça nossos fornecedores parceiros, todos verificados e prontos para tornar seu evento especial.
              </p>
              
              <div className="flex justify-center mt-8">
                <Link to="/cadastro-fornecedor">
                  <Button className="bg-primary hover:bg-primary/90 text-white rounded-full px-8 py-6 text-base">
                    Quero ser fornecedor
                  </Button>
                </Link>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, index) => (
                <Card key={index} className="overflow-hidden hover:shadow-md transition-shadow h-full">
                  <div className="aspect-video relative overflow-hidden bg-gray-100 animate-pulse" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
                    <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                    <div className="h-3 bg-gray-200 rounded animate-pulse mb-3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-grow py-16">
          <div className="container-custom">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="heading-1 mb-4">Fornecedores Parceiros</h1>
              <p className="text-lg text-muted-foreground">
                Erro ao carregar fornecedores. Tente novamente mais tarde.
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <h1 className="heading-1 mb-4">Fornecedores Parceiros</h1>
            <p className="text-lg text-muted-foreground">
              Conheça nossos fornecedores parceiros, todos verificados e prontos para tornar seu evento especial.
            </p>
            
            <div className="flex justify-center mt-8">
              <Link to="/cadastro-fornecedor">
                <Button className="bg-primary hover:bg-primary/90 text-white rounded-full px-8 py-6 text-base">
                  Quero ser fornecedor
                </Button>
              </Link>
            </div>
          </div>
          
          <div className="max-w-3xl mx-auto mb-10">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Buscar por nome ou serviço..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          {filteredSuppliers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSuppliers.map(supplier => (
                <Card key={supplier.id} className="overflow-hidden hover:shadow-md transition-shadow h-full">
                  <div className="aspect-video relative overflow-hidden bg-gray-100 flex items-center justify-center p-4">
                    <img 
                      src={supplier.logo_url || "/placeholder.svg"} 
                      alt={supplier.name}
                      className="object-contain w-full h-full max-h-40 hover:scale-105 transition-transform"
                    />
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg mb-1">{supplier.name}</h3>
                    <span className="text-sm text-primary font-medium mb-2 block">
                      {getCategoriesLabels(supplier.service_type)}
                    </span>
                    <p className="text-sm text-muted-foreground">
                      {supplier.description || "Fornecedor especializado em eventos"}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-xl">Nenhum fornecedor encontrado com esses critérios.</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setSearchTerm("")}
              >
                Limpar Pesquisa
              </Button>
            </div>
          )}
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default SuppliersPage;