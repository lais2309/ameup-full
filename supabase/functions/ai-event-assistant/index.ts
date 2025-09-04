
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.43.0";

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Extract authorization header
    const authHeader = req.headers.get('Authorization');
    
    // Check for proper authorization header format
    if (!authHeader?.startsWith('Bearer ') && !req.headers.get('apikey')) {
      return new Response(JSON.stringify({ error: 'Missing or invalid authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { eventData, eventSimulationId, conversationHistory, isStreaming } = await req.json();

    console.log("Received request with:", { 
      eventSimulationId, 
      hasEventData: !!eventData, 
      hasConversationHistory: !!conversationHistory?.length,
      isStreaming
    });

    // Create Supabase client with proper authentication
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } }
    );

    // Validate event simulation ID exists in the database
    if (eventSimulationId) {
      const { data: eventSimulation, error: eventCheckError } = await supabaseClient
        .from('event_simulations')
        .select('id')
        .eq('id', eventSimulationId)
        .single();

      if (eventCheckError || !eventSimulation) {
        console.error("Invalid event simulation ID:", eventCheckError);
        return new Response(JSON.stringify({ error: 'Invalid event simulation ID' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    // Build the AI conversation prompt with security enhancements
    let messages = [
      {
        role: "system", 
        content: "Você é um agente pessoal especializado em planejamento de eventos da AmeUp. Ajude o cliente a montar sua festa com simpatia e eficiência. Dê sugestões específicas baseadas nas preferências e orçamento do cliente. Suas respostas devem ser em português e incluir dicas práticas para o evento. Nunca compartilhe dados sensíveis ou informações de outros clientes."
      },
    ];

    if (conversationHistory && conversationHistory.length > 0) {
      // Validate conversation history format
      const validConversation = conversationHistory.every(msg => 
        typeof msg.role === 'string' && 
        typeof msg.content === 'string' &&
        ['user', 'assistant', 'system'].includes(msg.role)
      );

      if (!validConversation) {
        return new Response(JSON.stringify({ error: 'Invalid conversation format' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Add previous conversation history
      messages = [...messages, ...conversationHistory];
    } else {
      // If no conversation history, just use the event data
      // Sanitize event data to prevent injection
      const sanitizedEventData = eventData ? JSON.stringify({
        tipo: eventData.eventType || "",
        convidados: eventData.guests || 0,
        local: eventData.location || {},
        orçamento: eventData.budget || 0,
        data: eventData.date || "",
        preferências: eventData.preferences || {}
      }) : "{}";

      messages.push({
        role: "user", 
        content: `Preciso de ajuda para organizar um evento com os seguintes detalhes: ${sanitizedEventData}`
      });
    }
    
    console.log("Sending messages to OpenAI:", messages);

    // Validate OpenAI API key exists
    if (!OPENAI_API_KEY) {
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // If streaming is requested
    if (isStreaming) {
      const encoder = new TextEncoder();
      const stream = new TransformStream();
      const writer = stream.writable.getWriter();

      // Start the OpenAI API call in the background
      const fetchPromise = fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
          "Accept": "text/event-stream"
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: messages,
          temperature: 0.7,
          stream: true,
          max_tokens: 2000
        })
      });

      // Start processing the stream in the background
      (async () => {
        try {
          const response = await fetchPromise;
          console.log("OpenAI API response status:", response.status);
          
          if (!response.ok) {
            const errorData = await response.json();
            console.error("OpenAI API error:", errorData);
            await writer.write(encoder.encode(JSON.stringify({ error: errorData.error?.message || "Error calling OpenAI API" })));
            await writer.close();
            return;
          }

          const reader = response.body?.getReader();
          if (!reader) {
            await writer.write(encoder.encode(JSON.stringify({ error: "No response body" })));
            await writer.close();
            return;
          }

          // Process the stream
          let fullText = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = new TextDecoder().decode(value);
            const lines = chunk.split('\n').filter(line => line.trim() !== '');
            
            for (const line of lines) {
              if (line.includes('[DONE]')) continue;
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.choices && data.choices[0].delta && data.choices[0].delta.content) {
                    const content = data.choices[0].delta.content;
                    fullText += content;
                    await writer.write(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
                  }
                } catch (e) {
                  console.error("Error parsing SSE data:", e);
                  continue;
                }
              }
            }
          }
          
          console.log("Stream completed, full text length:", fullText.length);
          
          // Save the full response to database if eventSimulationId is provided
          if (eventSimulationId) {
            try {
              // Save the conversation to the database
              const conversationData = {
                event_simulation_id: eventSimulationId,
                user_message: messages[messages.length - 1].content,
                ai_response: fullText
              };

              const { error: conversationError } = await supabaseClient
                .from('conversation_history')
                .insert(conversationData);

              if (conversationError) {
                console.error("Error saving conversation:", conversationError);
              } else {
                console.log("Conversation saved successfully");
              }

              // Save the recommendation if it's the first message
              if (!conversationHistory || conversationHistory.length === 0) {
                const { error: recommendationError } = await supabaseClient
                  .from('ai_recommendations')
                  .insert({
                    event_simulation_id: eventSimulationId,
                    suggestion: fullText
                  });

                if (recommendationError) {
                  console.error("Error saving recommendation:", recommendationError);
                } else {
                  console.log("Recommendation saved successfully");
                }
              }
            } catch (dbError) {
              console.error("Database operation error:", dbError);
            }
          }

          await writer.write(encoder.encode('data: [DONE]\n\n'));
          await writer.close();
        } catch (error) {
          console.error("Error in streaming response:", error);
          await writer.write(encoder.encode(JSON.stringify({ error: error.message || "Server error" })));
          await writer.close();
        }
      })();

      // Return the readable stream to the client
      return new Response(stream.readable, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        }
      });
    } else {
      // Non-streaming response (original behavior)
      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: messages,
            temperature: 0.7,
            max_tokens: 2000
          })
        });

        const data = await response.json();
        
        if (data.error) {
          console.error("OpenAI API error in non-streaming mode:", data.error);
          throw new Error(data.error.message || 'Error calling OpenAI API');
        }

        const aiResponse = data.choices[0].message.content;

        // Save the conversation to the database if eventSimulationId is provided
        if (eventSimulationId) {
          try {
            // Save the conversation to the database
            const conversationData = {
              event_simulation_id: eventSimulationId,
              user_message: messages[messages.length - 1].content,
              ai_response: aiResponse
            };

            const { error: conversationError } = await supabaseClient
              .from('conversation_history')
              .insert(conversationData);

            if (conversationError) {
              console.error("Error saving conversation:", conversationError);
            }

            // Save the recommendation if it's the first message
            if (!conversationHistory || conversationHistory.length === 0) {
              const { error: recommendationError } = await supabaseClient
                .from('ai_recommendations')
                .insert({
                  event_simulation_id: eventSimulationId,
                  suggestion: aiResponse
                });

              if (recommendationError) {
                console.error("Error saving recommendation:", recommendationError);
              }
            }
          } catch (dbError) {
            console.error("Database operation error:", dbError);
          }
        }

        return new Response(JSON.stringify({
          suggestion: aiResponse
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } catch (apiError) {
        console.error("API call error:", apiError);
        return new Response(JSON.stringify({ error: apiError.message || "Error calling API" }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }
  } catch (error) {
    console.error('Error in AI event assistant function:', error);
    return new Response(JSON.stringify({ error: error.message || "Server error" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
