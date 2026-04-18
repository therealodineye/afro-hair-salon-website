import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Prevent Next.js from statically pre-rendering this route at build time
export const dynamic = "force-dynamic";

export async function GET() {
  const services = await prisma.service.findMany({
    orderBy: [{ category: "asc" }, { priceMin: "asc" }],
  });

  // Group by category
  const grouped = services.reduce(
    (acc, service) => {
      if (!acc[service.category]) acc[service.category] = [];
      acc[service.category].push(service);
      return acc;
    },
    {} as Record<string, typeof services>
  );

  return NextResponse.json({ services, grouped });
}
