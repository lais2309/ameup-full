
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const MobileMenu = () => {
  const { user, signOut } = useAuth();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="flex md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[250px] sm:w-[300px]">
        <nav className="flex flex-col gap-4 mt-8">
          <div className="py-2 px-4">
            <h3 className="font-medium mb-2">AmeUP</h3>
            <div className="pl-4 flex flex-col gap-2">
              <Link to="/sobre-nos" className="block py-1 hover:bg-accent rounded-md transition-all">
                Sobre Nós
              </Link>
              <Link to="/problema-solucao" className="block py-1 hover:bg-accent rounded-md transition-all">
                O Problema
              </Link>
              <Link to="/juntos-somos-melhores" className="block py-1 hover:bg-accent rounded-md transition-all">
                Juntos Somos Melhores
              </Link>
            </div>
          </div>
          
          <Link to="/como-funciona" className="block py-2 px-4 hover:bg-accent rounded-md transition-all">
            Como Funciona
          </Link>
          <Link to="/fornecedores" className="block py-2 px-4 hover:bg-accent rounded-md transition-all">
            Conheça Nossos Parceiros
          </Link>
          
          <Link to="/simulador" className="py-2 px-4 bg-primary text-white hover:bg-primary/90 rounded-md text-center transition-all">
            Simule seu evento
          </Link>
          
          <Link to="/cadastro-fornecedor" className="py-2 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-md text-center transition-all border border-gray-300">
            Quero ser fornecedor
          </Link>
          
          {user ? (
            <>
              <Link to="/meus-eventos" className="block py-2 px-4 hover:bg-accent rounded-md transition-all">
                Meus Eventos
              </Link>
              <Link to="/perfil" className="block py-2 px-4 hover:bg-accent rounded-md transition-all">
                Meu Perfil
              </Link>
              <button 
                onClick={signOut}
                className="text-left py-2 px-4 hover:bg-accent rounded-md transition-all text-red-500"
              >
                Sair
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="py-2 px-4 border border-primary text-primary hover:bg-primary/10 rounded-md text-center transition-all">
                Entrar
              </Link>
            </>
          )}
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export default MobileMenu;
