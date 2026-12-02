import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "@/lib/validation";

// GET /api/availability?photographer=<uuid>
// Returns dates a photographer cannot take (booked or blocked) for the next ~13 months.
// Only dates are exposed, never booking details.
export async function GET(request) {
  const id = uuid(new URL(request.url).searchParams.get("photographer"));
  if (!id) return NextResponse.json({ error: "A valid photographer id is required." }, { status: 400 });
  try {
    const supabase = await createClient();
    const from = new Date().toISOString().slice(0, 10);
    const to = new Date(Date.now() + 400 * 86400000).toISOString().slice(0, 10);
    const { data, error } = await supabase.rpc("photographer_busy_dates", { p_photographer: id, p_from: from, p_to: to });
    if (error) throw error;
    return NextResponse.json({ busy: (data ?? []).map((r) => r.day) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load availability. Please try again." }, { status: 503 });
  }
}
