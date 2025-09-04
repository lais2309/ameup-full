
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import NavLinks from "@/components/NavLinks";
import AuthLinks from "@/components/AuthLinks";
import MobileMenu from "@/components/MobileMenu";

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const { user, isLoading } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <nav className={`py-4 sticky top-0 z-50 transition-all duration-300 ${
      isScrolled ? "bg-white shadow-sm" : "bg-white"
    }`}>
      <div className="container-custom flex items-center justify-between">
        <Link to="/" className="flex items-center">
          <img 
            src="/lovable-uploads/25c75a65-4e9a-4eef-ae72-a5d662ccdb02.png" 
            alt="AmeUp Logo" 
            className="h-10"
          />
        </Link>

        {/* Desktop navigation */}
        <NavLinks />
        <AuthLinks user={user} isLoading={isLoading} />

        {/* Mobile menu button (removido e substituído pelo MobileMenu) */}
        <div className="md:hidden">
          <MobileMenu />
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
