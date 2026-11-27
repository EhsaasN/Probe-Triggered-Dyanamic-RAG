import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import {
  SUPABASE_REQUEST_TIMEOUT_MS,
  supabaseAuthFetch,
  waitForSupabase,
} from "@/lib/supabase/fetch";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const isChatRoute = request.nextUrl.pathname.startsWith("/chat");
  const isAuthRoute = ["/login", "/signup"].includes(
    request.nextUrl.pathname,
  );

  if (isAuthRoute && request.method === "POST") {
    return response;
  }

  const { url, key } = getSupabaseConfig();
  const supabase = createServerClient(url, key, {
    global: { fetch: supabaseAuthFetch },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  if (isAuthRoute) {
    const result = await waitForSupabase(supabase.auth.getSession());
    if (result.status === "timeout") {
      console.error("Supabase session lookup timed out", {
        timeoutMs: SUPABASE_REQUEST_TIMEOUT_MS,
      });
      return response;
    }

    const { data, error } = result.value;
    if (error && error.name !== "AuthSessionMissingError") {
      console.error("Supabase session verification failed", {
        status: error.status,
        code: error.code,
        name: error.name,
      });

      return response;
    }

    if (data.session?.user) {
      const redirectResponse = NextResponse.redirect(
        new URL("/chat", request.url),
      );
      response.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });
      return redirectResponse;
    }

    return response;
  }

  const result = await waitForSupabase(supabase.auth.getUser());
  if (result.status === "timeout") {
    console.error("Supabase user verification timed out", {
      timeoutMs: SUPABASE_REQUEST_TIMEOUT_MS,
    });
    const redirectResponse = NextResponse.redirect(
      new URL("/login", request.url),
    );
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  const { data, error } = result.value;
  if (error && error.name !== "AuthSessionMissingError") {
    console.error("Supabase session verification failed", {
      status: error.status,
      code: error.code,
      name: error.name,
    });

    return response;
  }

  if (isChatRoute && !data.user) {
    const redirectResponse = NextResponse.redirect(
      new URL("/login", request.url),
    );
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/chat/:path*", "/login", "/signup"],
};
