
import { toast } from "sonner";
import { EventData } from "../types";
import { saveEventSimulation } from "./apiService";

/**
 * Saves the event data and generates a simulation
 * @param eventData The event data to save
 * @param userId User ID for the simulation
 * @param setEventSimulationId Function to set the event simulation ID
 * @param setStep Function to update the current step
 * @param setLoading Function to update loading state
 * @param setChatVisible Function to show/hide the chat interface
 * @returns The simulation ID if successful
 */
export const generateResults = async (
  eventData: EventData, 
  userId: string | undefined,
  setEventSimulationId: (value: string | null) => void,
  setStep: (value: number) => void,
  setLoading: (value: boolean) => void,
  setChatVisible: (value: boolean) => void
): Promise<string | null> => {
  setLoading(true);
  
  try {
    console.log("Saving event simulation data:", eventData);
    
    // Make sure we have data for required fields
    if (!eventData.guests || Number(eventData.guests) <= 0) {
      throw new Error("Número de convidados é obrigatório");
    }
    
    // Validate selected suppliers data
    if (eventData.selectedSuppliers && Object.keys(eventData.selectedSuppliers).length > 0) {
      console.log("Selected suppliers found:", Object.keys(eventData.selectedSuppliers).length);
    }
    
    const simulationId = await saveEventSimulation(eventData, userId);
    
    if (!simulationId) {
      throw new Error("Erro ao salvar os dados do evento");
    }
    
    console.log("Event simulation saved with ID:", simulationId);
    setEventSimulationId(simulationId);
    setStep(7); // Go directly to results step (step 7, which is TOTAL_STEPS + 1)
    setLoading(false);
    
    // Auto-show the AI chat after showing results
    setTimeout(() => {
      setChatVisible(true);
    }, 1000);

    return simulationId;
  } catch (error) {
    console.error("Error generating results:", error);
    setLoading(false);
    toast.error("Ocorreu um erro ao gerar os resultados. Tente novamente.");
    return null;
  }
};
