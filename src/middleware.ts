import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Middleware to refresh Supabase Auth session on each request.
 * This ensures the auth token stays fresh and cookies are updated.
 */
export async function middleware(request: NextRequest) {
  // Redirect root domain (polydraft.fun) to landing page
  const hostname = request.headers.get('host') || '';
  const isRootDomain = hostname === 'polydraft.fun' || hostname === 'www.polydraft.fun';
  const pathname = request.nextUrl.pathname;

  if (isRootDomain && pathname === '/') {
    return NextResponse.rewrite(new URL('/landing', request.url));
  }

  // Worldcoin Mini App mode: root path goes straight to Play, skipping
  // the desktop ModeSelector. Why: World App opens the Mini App at "/" and
  // the ModeSelector + landing surfaces aren't part of the MVP.
  if (process.env.NEXT_PUBLIC_WORLD_MINIAPP_MODE === '1' && pathname === '/') {
    return NextResponse.redirect(new URL('/game', request.url));
  }

  let supabaseResponse = NextResponse.next({ request });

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
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session (important for keeping auth cookies alive)
  await supabase.auth.getUser();

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images|sounds|sprites|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|ogg)$).*)',
  ],
};
