"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

// Lazy-load the full chat widget so it doesn't bloat the initial bundle
const ChatWidget = dynamic(() => import("./ChatWidget"), { ssr: false });

export default function ChatWidgetConditional() {
  const pathname = usePathname();
  // Hide on all /admin/* routes
  if (pathname.startsWith("/admin")) return null;
  return <ChatWidget />;
}
