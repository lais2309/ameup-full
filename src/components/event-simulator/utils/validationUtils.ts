
import { toast } from "sonner";
import { EventData } from "../types";

/**
 * Validates form input based on the current step
 * @param step Current form step
 * @param eventData Form data
 * @returns Boolean indicating if the step is valid
 */
export const validateStep = (step: number, eventData: EventData): boolean => {
  switch (step) {
    case 1:
      if (!eventData.eventType) {
        toast.error("Selecione um tipo de evento para continuar.");
        return false;
      }
      break;
    case 2:
      if (!eventData.guests || parseInt(eventData.guests.toString()) <= 0) {
        toast.error("Informe o número válido de convidados para continuar.");
        return false;
      }
      
      if (parseInt(eventData.guests.toString()) > 60) {
        toast.error("No momento, atendemos eventos com até 60 convidados.");
        return false;
      }
      break;
    case 3:
      if (!eventData.location.cep) {
        toast.error("Informe o CEP para continuar.");
        return false;
      }
      
      if (!eventData.location.street || !eventData.location.neighborhood) {
        toast.error("CEP deve ser válido e estar dentro de São Paulo.");
        return false;
      }
      
      if (!eventData.location.noNumber && !eventData.location.streetNumber) {
        toast.error("Informe o número do endereço ou marque 'Sem número'.");
        return false;
      }

      if (!eventData.date) {
        toast.error("Informe a data prevista para o evento.");
        return false;
      }
      break;
    case 4:
      if (eventData.selectedCategories.length === 0) {
        toast.error("Selecione pelo menos uma categoria para continuar.");
        return false;
      }
      break;
    case 5:
      if (!eventData.budget) {
        toast.error("Informe um orçamento para continuar.");
        return false;
      }
      break;
  }
  return true;
};

