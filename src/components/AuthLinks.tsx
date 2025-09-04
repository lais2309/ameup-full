
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ProfileMenu from "@/components/ProfileMenu";

interface AuthLinksProps {
  user: any;
  isLoading: boolean;
}

const AuthLinks = ({ user, isLoading }: AuthLinksProps) => {
  const location = useLocation();
  
  // Hide auth buttons on simulation pages
  const hideAuthButtons = [
    '/resultados-busca',
    '/infos-festa'
  ].includes(location.pathname);

  if (hideAuthButtons && !user) {
    return null;
  }

  return (
    <div className="hidden md:flex items-center space-x-4">
      {isLoading ? (
        <div className="h-10 w-10 rounded-full bg-accent animate-pulse"></div>
      ) : user ? (
        <ProfileMenu />
      ) : (
        <>
          <Link to="/login?from=home" className="text-foreground hover:text-primary transition-colors font-ubuntu">Entrar</Link>
          <Link to="/cadastro-fornecedor">
            <Button variant="outline" className="bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full px-6 transition-all font-ubuntu border-gray-300">
              Quero ser fornecedor
            </Button>
          </Link>
        </>
      )}
    </div>
  );
};

export default AuthLinks;
