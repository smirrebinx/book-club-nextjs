import { NextResponse } from "next/server";

// The full auth config (with the database check in the jwt callback), not
// auth.config.ts alone: a session for a deleted or force-logged-out user is
// then rejected here too, and its cookie is cleared on the response.
// Proxy runs on the Node.js runtime, so the database can be used.
import { auth } from "@/lib/auth";

/**
 * Content Security Policy with a per-request nonce. Next.js reads the nonce
 * from the request's CSP header and adds it to its own scripts, so no
 * 'unsafe-inline' is needed for scripts. Requires dynamic rendering, which
 * the root layout already forces by calling auth().
 */
function buildContentSecurityPolicy(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",
    // 'wasm-unsafe-eval': the Lottie player compiles WebAssembly.
    // 'unsafe-eval' only in development (React uses eval for debugging).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline style attributes are used throughout the app; a nonce can't
    // cover those, so styles keep 'unsafe-inline'.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https://lh3.googleusercontent.com https://books.google.com http://books.google.com data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://www.googleapis.com https://cdn.jsdelivr.net",
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

// Runs after the `authorized` callback in auth.config.ts. Redirects from that
// callback are returned directly and never reach this handler.
export default auth((request) => {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  return response;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|animations|fonts).*)"],
};
