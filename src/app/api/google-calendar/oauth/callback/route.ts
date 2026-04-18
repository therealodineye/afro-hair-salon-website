import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForToken } from "@/lib/google-calendar";

// Google redirects here after the user authorises the app.
// No session check: this is called by Google's OAuth redirect, not the admin browser.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(
      new URL(
        `/admin/google-calendar?error=${encodeURIComponent(error)}`,
        process.env.NEXTAUTH_URL
      )
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin/google-calendar?error=no_code", process.env.NEXTAUTH_URL)
    );
  }

  try {
    await exchangeCodeForToken(code);
    return NextResponse.redirect(
      new URL("/admin/google-calendar?connected=true", process.env.NEXTAUTH_URL)
    );
  } catch (err) {
    console.error("[Google Calendar OAuth] Token exchange failed:", err);
    return NextResponse.redirect(
      new URL(
        "/admin/google-calendar?error=token_exchange_failed",
        process.env.NEXTAUTH_URL
      )
    );
  }
}
