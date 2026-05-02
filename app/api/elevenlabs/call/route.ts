const ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";

const normalizePhone = (rawPhone: string): string => {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "+91";
  const local = digits.slice(-10);
  return `+91${local}`;
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      patient_id,
      patient_name,
      doctor_id,
      doctor_name,
      patient_phone,
      report_id,
      report_title,
      report_date,
      lab_result_summary,
      call_reason,
      facility_name,
      facility_phone_number,
      available_slots,
    } = body;

    const env = (globalThis as any).process?.env as Record<string, string | undefined> | undefined;
    const apiKey = env?.ELEVENLABS_API_KEY;
    const agentId = env?.ELEVENLABS_AGENT_ID;
    const phoneNumberId = env?.ELEVENLABS_PHONE_NUMBER_ID;

    if (!apiKey || !agentId || !phoneNumberId) {
      return new Response(
        JSON.stringify({
          error:
            "Missing ElevenLabs configuration. Set ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID, and ELEVENLABS_PHONE_NUMBER_ID.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    if (!patient_phone) {
      return new Response(JSON.stringify({ error: "patient_phone is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const payload = {
      agent_id: agentId,
      agent_phone_number_id: phoneNumberId,
      to_number: normalizePhone(patient_phone),
      conversation_initiation_client_data: {
        dynamic_variables: {
          patient_id,
          patient_name,
          doctor_id,
          doctor_name,
          report_id,
          report_title,
          report_date,
          lab_result_summary,
          call_reason,
          facility_name,
          facility_phone_number,
          available_slots,
        },
      },
    };

    const response = await fetch(`${ELEVENLABS_BASE}/convai/twilio/outbound-call`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok || data.success === false) {
      return new Response(
        JSON.stringify({
          error: data?.message || "ElevenLabs call request failed",
          details: data,
        }),
        {
          status: response.status >= 400 ? response.status : 500,
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
