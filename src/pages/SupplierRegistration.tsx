
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupplierForm from "@/components/SupplierForm";
import SupplierBenefits from "@/components/SupplierBenefits";
import RegistrationHeader from "@/components/supplier-registration/RegistrationHeader";

const SupplierRegistration = () => {
  const [showForm, setShowForm] = useState(false);

  const handleShowForm = () => {
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow py-16 bg-gray-50">
        <div className="container-custom">
          <RegistrationHeader />
          <SupplierBenefits onCadastrarClick={handleShowForm} />
        </div>
      </main>
      
      <Footer />
      
      <SupplierForm isOpen={showForm} onClose={handleCloseForm} />
    </div>
  );
};

export default SupplierRegistration;
