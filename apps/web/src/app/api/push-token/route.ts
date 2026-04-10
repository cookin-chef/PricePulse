import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { email, push_token } = (await req.json()) as {
    email: string;
    push_token: string;
  };

  if (!email || !push_token) {
    return NextResponse.json(
      { error: "email and push_token are required" },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("subscribers")
    .update({ push_token })
    .eq("email", email.toLowerCase().trim());

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
