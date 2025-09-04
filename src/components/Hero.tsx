
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { CheckCircle, ArrowRight } from "lucide-react";

const Hero = () => {
  return (
    <div className="bg-white">
      <div className="container-custom py-16 md:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1">
            <h1 className="heading-1 text-[#111] mb-6 leading-tight">
              Organize sua festa sem preocupação
            </h1>
            <p className="text-xl mb-8 text-[#555] leading-relaxed">
              Conectamos você aos melhores fornecedores para tornar seu evento inesquecível.
            </p>
            
            <div className="flex flex-wrap gap-5 mb-12">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-primary mr-2" />
                <span className="text-sm font-medium">Fornecedores verificados</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-primary mr-2" />
                <span className="text-sm font-medium">Orçamento personalizado</span>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/simulador">
                <Button className="bg-primary text-white hover:bg-primary/90 rounded-full px-8 py-6 font-medium text-base">
                  Simular meu evento
                </Button>
              </Link>
              <Link to="/cadastro-fornecedor" className="flex items-center text-primary hover:text-primary/80 font-medium mt-4 sm:mt-0 sm:ml-4">
                Quero ser fornecedor
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </div>
          </div>
          <div className="order-1 lg:order-2 flex justify-center">
            <div className="relative w-full max-w-md">
              <div className="absolute -z-10 w-64 h-64 bg-primary/10 rounded-full top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
              <img 
                src="https://images.unsplash.com/photo-1542596594-649edbc13630?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" 
                alt="Mulher organizando uma festa" 
                className="rounded-2xl shadow-lg object-cover w-full animate-float"
              />
              <div className="absolute -bottom-4 -right-4 bg-white p-3 rounded-lg shadow-md">
                <div className="flex items-center">
                  <div className="bg-primary p-2 rounded-full mr-3">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="font-medium">Fornecedores confiáveis</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
