import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { featureFlags } from "@/lib/env";

const isProtectedRoute = createRouteMatcher(["/history(.*)", "/api/jobs(.*)", "/api/uploads(.*)"]);

const protectedProxy = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) await auth.protect();
});

const publicProxy = () => NextResponse.next();

const selectedProxy = featureFlags.clerk ? protectedProxy : publicProxy;

export default function proxy(...args: Parameters<typeof protectedProxy>) {
  const request = args[0];
  if (process.env.PAPERCLEAN_LOCAL_VAULT === "1" && (
    /^\/api\/(stripe|webhooks|internal\/jobs)(\/|$)/.test(request.nextUrl.pathname)
    || (request.method === "POST" && /^\/api\/jobs(?:\/[^/]+\/confirm)?\/?$/.test(request.nextUrl.pathname))
  )) {
    return NextResponse.json({ error: "Conversion, payments and webhooks are disabled in local Vault development" }, { status: 503 });
  }
  return selectedProxy(...args);
}

export const config = {
  matcher: [
    "/((?!_next|assets/ambient-blue-backdrop-screen\\.avif$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
