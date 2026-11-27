import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getAuthCallbackRedirectUrl } from "@/lib/auth/callback-redirect";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const appUrl = getAppUrl();

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(
        getAuthCallbackRedirectUrl(appUrl, "success"),
      );
    }
  }

  return NextResponse.redirect(
    getAuthCallbackRedirectUrl(appUrl, "failure"),
  );
}
