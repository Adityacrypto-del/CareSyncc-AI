import { NextRequest, NextResponse } from 'next/server';

// Store conversation data in memory (in production, use a database)
const conversationStore = new Map<string, any>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get('conversation_id');

  if (!conversationId) {
    return NextResponse.json({ error: 'conversation_id required' }, { status: 400 });
  }

  // Return current conversation data
  const data = conversationStore.get(conversationId);
  return NextResponse.json(data || {
    id: conversationId,
    messages: [],
    extractedData: {},
    status: 'not_found'
  });
}

// Export the conversation store for use in webhook
export { conversationStore };