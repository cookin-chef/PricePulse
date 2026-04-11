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
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

// Public client (for client-side safe operations)
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Admin client with service role (server-side only — never expose to client)
export const supabaseAdmin = createClient<Database>(
  supabaseUrl,
  supabaseServiceKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
