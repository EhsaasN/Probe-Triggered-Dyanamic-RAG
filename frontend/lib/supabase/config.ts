import {
  validateAppUrl,
  validatePublishableKey,
  validateSupabaseProjectUrl,
} from "@/lib/supabase/security";

export function getSupabaseConfig() {
  const url = validateSupabaseProjectUrl(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NODE_ENV,
  );
  const key = validatePublishableKey(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );

  return { url, key };
}

export function getAppUrl(): string {
  return validateAppUrl(
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NODE_ENV,
  );
}
