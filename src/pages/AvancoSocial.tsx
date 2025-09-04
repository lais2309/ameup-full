
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const AvancoSocial = () => {
  const navigate = useNavigate();
  
  useEffect(() => {
    // Redirect to the new page
    navigate('/juntos-somos-melhores', { replace: true });
  }, [navigate]);

  return null; // No content needed as we're redirecting
};

export default AvancoSocial;
