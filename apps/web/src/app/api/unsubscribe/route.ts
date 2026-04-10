import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendUnsubscribeConfirmEmail } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token is required." }, { status: 400 });
  }

  const { data: subscriber, error } = await supabaseAdmin
    .from("subscribers")
    .select("id, email, active")
    .eq("unsubscribe_token", token)
    .maybeSingle();

  if (error || !subscriber) {
    return NextResponse.json(
      { error: "Invalid or expired unsubscribe token." },
      { status: 404 }
    );
  }

  if (!subscriber.active) {
    return NextResponse.json({
      success: true,
      message: "Already unsubscribed.",
    });
  }

  const { error: updateError } = await supabaseAdmin
    .from("subscribers")
    .update({ active: false })
    .eq("id", subscriber.id);

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to unsubscribe. Please try again." },
      { status: 500 }
    );
  }

  // Send confirmation email (non-blocking)
  sendUnsubscribeConfirmEmail(subscriber.email).catch(console.error);

  // Redirect to unsubscribe confirmation page
  return NextResponse.redirect(
    new URL(`/unsubscribe?status=success`, req.url)
  );
}
