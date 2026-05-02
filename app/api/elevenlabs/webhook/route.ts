import { NextRequest, NextResponse } from 'next/server';
import { conversationStore } from '../conversation/route';
import { ObserverAgent } from '@/services/observer';

// Fix for undefined wsConnections
const wsConnections = new Map<string, any[]>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('📨 Webhook body received:', body);
    
    const { conversation_id, transcript, status, user_input, agent_response } = body;

    console.log('Webhook received:', { conversation_id, status, transcript });

    // Store conversation data
    const conversationData = conversationStore.get(conversation_id) || {
      id: conversation_id,
      messages: [],
      extractedData: {},
      status: 'active'
    };

    // Add new message to conversation
    if (user_input || agent_response) {
      conversationData.messages.push({
        timestamp: new Date().toISOString(),
        user_input,
        agent_response,
        transcript
      });
    }

    // Analyze conversation for booking details
    const extractedData = analyzeConversation(conversationData.messages);
    conversationData.extractedData = extractedData;

    // Update status
    if (status) {
      conversationData.status = status;
    }

    // Store updated conversation
    conversationStore.set(conversation_id, conversationData);

    // Broadcast updates to connected clients
    broadcastUpdate(conversation_id, conversationData);

    // 🔴 OBSERVER TRIGGER: Evaluate transcript asynchronously if present
    if (transcript) {
      console.log('🔍 Calling ObserverAgent for transcript analysis...');
      try {
        ObserverAgent.evaluateLog(
          transcript,
          "TRANSCRIPT",
          `Call_${conversation_id.slice(-4)}`
        ).catch(err => console.error("❌ Observer Agent failed:", err));
      } catch (obsErr) {
        console.error('❌ Observer Agent error:', obsErr);
      }
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('❌ Webhook error:', error);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return NextResponse.json({ error: 'Webhook processing failed', details: String(error) }, { status: 500 });
  }
}

// Analyze conversation messages to extract booking details
function analyzeConversation(messages: any[]): any {
  const extracted: any = {};

  // Combine all user inputs for analysis
  const userInputs = messages
    .filter(msg => msg.user_input)
    .map(msg => msg.user_input)
    .join(' ')
    .toLowerCase();

  // Extract destination
  const destinations = ['new york', 'paris', 'tokyo', 'dubai', 'bali', 'london'];
  for (const dest of destinations) {
    if (userInputs.includes(dest)) {
      extracted.destination = dest.charAt(0).toUpperCase() + dest.slice(1);
      break;
    }
  }

  // Extract number of travelers
  const travelerPatterns = [
    /(\d+)\s*(?:person|people|traveler|travellers)/i,
    /(?:for|with)\s*(\d+)/i,
    /(\d+)\s*(?:of us|adults?|kids?|children)/i
  ];

  for (const pattern of travelerPatterns) {
    const match = userInputs.match(pattern);
    if (match) {
      const num = parseInt(match[1]);
      if (num > 0 && num <= 10) {
        extracted.travelers = num === 1 ? '1' : num === 2 ? '2' : num === 3 ? '3' : num === 4 ? '4' : '5+';
        break;
      }
    }
  }

  // Extract budget/trip type
  if (userInputs.includes('luxury') || userInputs.includes('premium') || userInputs.includes('expensive')) {
    extracted.budget = 'luxury';
  } else if (userInputs.includes('budget') || userInputs.includes('cheap') || userInputs.includes('affordable')) {
    extracted.budget = 'budget';
  } else if (userInputs.includes('mid') || userInputs.includes('moderate')) {
    extracted.budget = 'mid';
  }

  // Extract dates (basic pattern matching)
  const datePatterns = [
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/g, // DD/MM/YYYY or MM/DD/YYYY
    /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/g  // YYYY/MM/DD
  ];

  const dates: string[] = [];
  for (const pattern of datePatterns) {
    let match;
    while ((match = pattern.exec(userInputs)) !== null) {
      dates.push(match[0]);
    }
  }

  if (dates.length >= 1) {
    extracted.departure = dates[0];
  }
  if (dates.length >= 2) {
    extracted.return_date = dates[1];
  }

  return extracted;
}

// Broadcast updates to WebSocket clients
function broadcastUpdate(conversationId: string, data: any) {
  // Placeholder for future WebSocket implementation
  // For now, just log that update would be broadcasted
  console.log('Update broadcast:', { conversationId, data });
}

// WebSocket handler for real-time updates
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversation_id');

  if (!conversationId) {
    return NextResponse.json({ error: 'conversation_id required' }, { status: 400 });
  }

  // Return current conversation data for polling fallback
  const data = conversationStore.get(conversationId);
  return NextResponse.json(data || { messages: [], extractedData: {} });
}
