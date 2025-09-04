import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CalendarInviteRequest {
  eventId: string;
  supplierId: string;
}

interface EventData {
  id: string;
  event_date: string;
  party_time?: string;
  party_name?: string;
  address_location?: string;
  address_number?: string;
  address_complement?: string;
  guest_count: number;
  party_details?: string;
  type_of_event: string;
  user_id: string;
}

interface SupplierData {
  contact_email: string;
  name: string;
}

interface ClientData {
  full_name: string;
  phone?: string;
}

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { eventId, supplierId }: CalendarInviteRequest = await req.json();

    console.log('Processing calendar invite for event:', eventId, 'supplier:', supplierId);

    // Get event data
    const { data: eventData, error: eventError } = await supabase
      .from('events')
      .select(`
        id,
        event_date,
        party_time,
        party_name,
        address_location,
        address_number,
        address_complement,
        guest_count,
        party_details,
        type_of_event,
        user_id
      `)
      .eq('id', eventId)
      .single() as { data: EventData | null; error: any };

    if (eventError || !eventData) {
      throw new Error(`Event not found: ${eventError?.message}`);
    }

    // Get supplier data
    const { data: supplierData, error: supplierError } = await supabase
      .from('suppliers')
      .select('contact_email, name')
      .eq('id', supplierId)
      .single() as { data: SupplierData | null; error: any };

    if (supplierError || !supplierData || !supplierData.contact_email) {
      throw new Error(`Supplier not found or no email: ${supplierError?.message}`);
    }

    // Get client data
    const { data: clientData, error: clientError } = await supabase
      .from('profiles')
      .select('full_name, phone')
      .eq('id', eventData.user_id)
      .single() as { data: ClientData | null; error: any };

    if (clientError || !clientData) {
      console.warn('Client data not found:', clientError?.message);
    }

    // Parse Google Service Account Key
    const serviceAccountKey = Deno.env.get('GOOGLE_SERVICE_ACCOUNT_KEY');
    if (!serviceAccountKey) {
      throw new Error('Google Service Account Key not configured');
    }

    let serviceAccount;
    try {
      serviceAccount = JSON.parse(serviceAccountKey);
    } catch (e) {
      throw new Error('Invalid Google Service Account Key format');
    }

    // Get OAuth2 access token using JWT
    const now = Math.floor(Date.now() / 1000);
    const payload = {
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/calendar',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    };

    // Create JWT header and payload
    const header = { alg: 'RS256', typ: 'JWT' };
    const encoder = new TextEncoder();

    // Base64url encode function
    const base64UrlEncode = (data: Uint8Array): string => {
      return btoa(String.fromCharCode(...data))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
    };

    const headerEncoded = base64UrlEncode(encoder.encode(JSON.stringify(header)));
    const payloadEncoded = base64UrlEncode(encoder.encode(JSON.stringify(payload)));

    // Import private key for signing
    const privateKeyPem = serviceAccount.private_key;
    const privateKey = await crypto.subtle.importKey(
      'pkcs8',
      encoder.encode(privateKeyPem.replace(/\\n/g, '\n')),
      {
        name: 'RSASSA-PKCS1-v1_5',
        hash: 'SHA-256',
      },
      false,
      ['sign']
    );

    // Sign the JWT
    const signatureData = encoder.encode(`${headerEncoded}.${payloadEncoded}`);
    const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signatureData);
    const signatureEncoded = base64UrlEncode(new Uint8Array(signature));

    const jwt = `${headerEncoded}.${payloadEncoded}.${signatureEncoded}`;

    // Get access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    });

    if (!tokenResponse.ok) {
      const tokenError = await tokenResponse.text();
      throw new Error(`Failed to get access token: ${tokenError}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Create calendar event
    const eventDateTime = eventData.event_date;
    const eventTime = eventData.party_time || '19:00';
    
    // Combine date and time
    const startDateTime = `${eventDateTime}T${eventTime}:00`;
    const endDateTime = new Date(new Date(startDateTime).getTime() + 4 * 60 * 60 * 1000).toISOString(); // 4 hours duration

    const address = [
      eventData.address_location,
      eventData.address_number,
      eventData.address_complement
    ].filter(Boolean).join(', ');

    const calendarEvent = {
      summary: `${eventData.type_of_event}: ${eventData.party_name || 'Evento'} - ${clientData?.full_name || 'Cliente'}`,
      description: `
Evento: ${eventData.party_name || 'Sem nome'}
Tipo: ${eventData.type_of_event}
Cliente: ${clientData?.full_name || 'N/A'}
Telefone: ${clientData?.phone || 'N/A'}
Convidados: ${eventData.guest_count}
Observações: ${eventData.party_details || 'Nenhuma'}

Este evento foi criado automaticamente pelo sistema AmeUp.
      `.trim(),
      location: address,
      start: {
        dateTime: startDateTime,
        timeZone: 'America/Sao_Paulo',
      },
      end: {
        dateTime: endDateTime,
        timeZone: 'America/Sao_Paulo',
      },
      attendees: [
        {
          email: supplierData.contact_email,
          responseStatus: 'accepted'
        }
      ],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 }, // 1 day before
          { method: 'popup', minutes: 60 }, // 1 hour before
        ],
      },
    };

    // Create event in Google Calendar
    const calendarResponse = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(calendarEvent),
    });

    if (!calendarResponse.ok) {
      const calendarError = await calendarResponse.text();
      console.error('Calendar API error:', calendarError);
      throw new Error(`Failed to create calendar event: ${calendarError}`);
    }

    const calendarResult = await calendarResponse.json();

    // Log success
    console.log('Calendar invite sent successfully:', {
      eventId,
      supplierId,
      supplierEmail: supplierData.contact_email,
      calendarEventId: calendarResult.id
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        calendarEventId: calendarResult.id,
        message: 'Convite enviado para o Google Calendar com sucesso'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: any) {
    console.error('Error in send-calendar-invite function:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});