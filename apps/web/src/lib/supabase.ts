import { createClient } from "@supabase/supabase-js";
import type { Subscriber, PTRaise, DigestLog } from "@pricepulse/shared";

export type Database = {
  public: {
    Tables: {
      subscribers: {
        Row: Subscriber;
        Insert: Omit<Subscriber, "id" | "created_at">;
        Update: Partial<Omit<Subscriber, "id" | "created_at">>;
      };
      pt_raises: {
        Row: PTRaise;
        Insert: Omit<PTRaise, "id" | "created_at">;
        Update: Partial<Omit<PTRaise, "id" | "created_at">>;
      };
      digest_log: {
        Row: DigestLog;
        Insert: Omit<DigestLog, "id" | "created_at">;
        Update: Partial<Omit<DigestLog, "id" | "created_at">>;
      };
    };
  };
};

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

// Single server-side client using the service role key.
// All API routes run server-side (Next.js), so there is no need for
// a separate anon/public client — the service key handles everything
// and RLS still protects direct browser access via the Supabase dashboard.
export const supabase = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Alias — kept so existing imports of `supabaseAdmin` still work
export const supabaseAdmin = supabase;
