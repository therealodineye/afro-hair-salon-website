import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";
import { rateLimit, getIP } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

const handler = NextAuth(authOptions);

// Apply rate limiting only to POST (sign-in attempts): 5 attempts per 15 minutes per IP
export async function POST(req: NextRequest, context: { params: { nextauth: string[] } }) {
  const { allowed } = rateLimit(`login:${getIP(req)}`, 5, 15 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "For mange forsøk. Prøv igjen om 15 minutter." },
      { status: 429 }
    );
  }
  return handler(req as unknown as Request, context);
}

export async function GET(req: NextRequest, context: { params: { nextauth: string[] } }) {
  return handler(req as unknown as Request, context);
}
