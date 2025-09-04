
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Heart, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const JuntosSomosMelhores = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <div className="relative h-[50vh] bg-cover bg-center flex items-center justify-center" 
          style={{ 
            backgroundImage: "url(https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/juntossomosmelhores//view-hands-tiny-lights.jpg)", 
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}>
          <div className="absolute inset-0 bg-black/50"></div>
          <div className="relative z-10 text-center px-4">
            <h1 className="text-4xl md:text-5xl font-bold mb-3 text-white font-ubuntu">Juntos Somos Melhores</h1>
            <p className="text-xl text-white/90 max-w-2xl mx-auto">
              Celebrando com propósito, empatia e responsabilidade social
            </p>
          </div>
        </div>
        
        <div className="py-16 bg-white">
          <div className="container-custom max-w-4xl mx-auto">
            <div className="grid md:grid-cols-1 gap-8">
              <Card className="border-0 shadow-lg overflow-hidden">
                <CardContent className="p-0">
                  <div className="grid md:grid-cols-2 gap-0">
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-8 md:p-10 flex flex-col justify-center">
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <Badge className="bg-gray-900 text-white hover:bg-gray-800">Você sabia?</Badge>
                          <h2 className="text-2xl font-bold flex items-start gap-3">
                            <span className="text-3xl">🖤</span>
                            <span>28% dos lares brasileiros enfrentam algum nível de insegurança alimentar</span>
                          </h2>
                          <p className="text-gray-600 text-lg ml-12">
                            Desses, 32% lidam com insegurança grave ou moderada, enquanto 64% vivem com insegurança leve.
                          </p>
                        </div>
                        
                        <div className="border-t border-gray-200 pt-8 space-y-4">
                          <h2 className="text-2xl font-bold flex items-start gap-3 text-primary">
                            <span className="text-3xl">🧡</span>
                            <span>10% do lucro da AmeUp é destinado ao combate à fome no Brasil.</span>
                          </h2>
                        </div>
                        
                        <div className="italic text-xl text-center font-medium pt-6 border-t border-gray-200">
                          <p className="mb-0">
                            "Porque uma festa só é completa quando ela inclui propósito, empatia e cuidado com todos."
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="relative h-full min-h-[400px]">
                      <img 
                        src="https://dfhnhgcouieevvnewott.supabase.co/storage/v1/object/public/juntossomosmelhores//view-hands-tiny-lights.jpg" 
                        alt="Mãos unidas com luzes" 
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <div className="mt-12 text-center">
                <p className="text-lg max-w-2xl mx-auto mb-6">
                  Acreditamos que celebrar é um ato de compartilhar. Em cada evento realizado através da AmeUp, 
                  você contribui diretamente para transformar a realidade de famílias em situação de insegurança alimentar.
                </p>
                
                <Link to="/">
                  <Button className="bg-primary hover:bg-primary/90 text-white px-8 py-6 rounded-full flex items-center gap-2 mx-auto">
                    Experimente Agora
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default JuntosSomosMelhores;
