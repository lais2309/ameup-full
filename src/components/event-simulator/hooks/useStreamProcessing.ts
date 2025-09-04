
import { toast } from "sonner";

interface StreamProcessingOptions {
  setIsStreaming: (value: boolean) => void;
  setStreamingText: (value: string) => void;
  onComplete?: (fullResponse: string) => void;
}

/**
 * Hook for processing event streams from server responses
 */
export const useStreamProcessing = (options: StreamProcessingOptions) => {
  const { setIsStreaming, setStreamingText, onComplete } = options;
  
  const processEventStream = async (reader: ReadableStreamDefaultReader<Uint8Array>, controller: AbortController) => {
    try {
      setIsStreaming(true);
      setStreamingText("");
      let fullResponse = "";

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        // Convert the chunk to text
        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        // Process each line
        for (const line of lines) {
          if (line.includes('[DONE]')) {
            if (onComplete) onComplete(fullResponse);
            return fullResponse;
          }
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullResponse += data.content;
                setStreamingText(fullResponse);
              } else if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              if (e instanceof SyntaxError) {
                // Skip parsing errors on incomplete JSON
                continue;
              }
              throw e;
            }
          }
        }
      }

      if (onComplete) onComplete(fullResponse);
      return fullResponse;
    } catch (error: any) {
      console.error("Error in streaming:", error);
      toast.error(`Erro: ${error.message}`);
      return null;
    } finally {
      setIsStreaming(false);
    }
  };

  return { processEventStream };
};
