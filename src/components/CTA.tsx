
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const CTA = () => {
  return (
    <section className="py-10 sm:py-16 md:py-24 bg-gradient-to-br from-primary to-primary/80">
      <div className="container-custom">
        <div className="max-w-3xl mx-auto text-center px-4 sm:px-0">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 sm:mb-6 text-white">
            Sua plataforma para organizar festas de maneira simples
          </h2>
          <p className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 text-white/90">
            Conectamos você aos melhores fornecedores de salgados, doces, bolos, decoração e descartáveis para festas. Planeje tudo em um só lugar
          </p>
        </div>
      </div>
    </section>
  );
};

export default CTA;
