
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import FeaturedSuppliers from "@/components/FeaturedSuppliers";
import CTA from "@/components/CTA";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BenefitsSection from "@/components/BenefitsSection";
import { Toaster } from "sonner";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AwaitingApprovalModal from "@/components/AwaitingApprovalModal";

const Index = () => {
  const [searchParams] = useSearchParams();
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  useEffect(() => {
    const message = searchParams.get('message');
    if (message === 'awaiting-approval') {
      setShowApprovalModal(true);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow">
        <HeroSection />
        <HowItWorks />
        <BenefitsSection />
        <FeaturedSuppliers />
        <CTA />
      </main>
      
      <Footer />
      <Toaster position="top-center" />
      
      <AwaitingApprovalModal 
        isOpen={showApprovalModal} 
        onClose={() => setShowApprovalModal(false)} 
      />
    </div>
  );
};

export default Index;
