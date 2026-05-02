const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const conversationId = url.searchParams.get("conversation_id");
  if (!conversationId) {
    return NextResponse.json({ error: "conversation_id is required" }, { status: 400 });
  }

  const env = (globalThis as any).process?.env as Record<string, string | undefined> | undefined;
  const apiKey = env?.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing ELEVENLABS_API_KEY" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const response = await fetch(`${ELEVENLABS_BASE}/convai/conversations/${conversationId}`, {
    headers: {
      "xi-api-key": apiKey,
    },
  });

  const data = await response.json();
  if (!response.ok) {
    return new Response(JSON.stringify({ error: data?.message || "Failed to fetch conversation status", details: data }), {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(
    JSON.stringify({
      status: data.status || "unknown",
      conversation_id: conversationId,
      call_sid: data.callSid ?? data.call_sid ?? null,
      raw: data,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}
