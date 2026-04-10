import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendWelcomeEmail } from "@/lib/mailer";
import { v4 as uuidv4 } from "uuid";
import type { SubscribeRequest, SubscribeResponse } from "@pricepulse/shared";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SubscribeRequest;

    if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      return NextResponse.json<SubscribeResponse>(
        { success: false, message: "Valid email address is required." },
        { status: 400 }
      );
    }

    const email = body.email.toLowerCase().trim();
    const buckets_selected = body.buckets_selected ?? [1, 2, 3];
    const unsubscribe_token = uuidv4();

    // Upsert subscriber (re-activate if previously unsubscribed)
    const { data: existing } = await supabaseAdmin
      .from("subscribers")
      .select("id, active")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("subscribers")
        .update({ active: true, buckets_selected })
        .eq("id", existing.id);

      return NextResponse.json<SubscribeResponse>({
        success: true,
        message: "You're already subscribed! We've updated your preferences.",
      });
    }

    const { error } = await supabaseAdmin.from("subscribers").insert({
      email,
      buckets_selected,
      active: true,
      push_token: null,
      unsubscribe_token,
    });

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json<SubscribeResponse>(
        { success: false, message: "Failed to subscribe. Please try again." },
        { status: 500 }
      );
    }

    // Send welcome email (non-blocking — don't fail subscription if email fails)
    sendWelcomeEmail(email, unsubscribe_token).catch(console.error);

    return NextResponse.json<SubscribeResponse>({
      success: true,
      message: "Subscribed! Check your inbox for a welcome email.",
    });
  } catch (err) {
    console.error("Subscribe error:", err);
    return NextResponse.json<SubscribeResponse>(
      { success: false, message: "Internal server error." },
      { status: 500 }
    );
  }
}
