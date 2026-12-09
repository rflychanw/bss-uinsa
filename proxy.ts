import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv } from "./lib/supabase/client";

/**
 * Next.js 16 Proxy untuk menyegarkan token sesi Supabase Auth secara otomatis
 * ketika .env.local sudah dikonfigurasi. Jika belum dikonfigurasi, request diteruskan normal.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (
    request.nextUrl.pathname.startsWith("/api/") &&
    request.headers.get("authorization")
  ) {
    return response;
  }

  if (!hasSupabaseEnv()) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
