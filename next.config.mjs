/** @type {import('next').NextConfig} */

// Content-Security-Policy
// next.js needs 'unsafe-inline' for its inline hydration scripts.
// A stricter nonce-based CSP can be added later via middleware.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  // Images: own origin + Unsplash (gallery/hero) + Instagram CDN + data URIs
  "img-src 'self' data: blob: https://images.unsplash.com https://*.cdninstagram.com https://scontent.cdninstagram.com",
  // Google Maps embed + Facebook Page Plugin
  "frame-src https://www.google.com https://maps.google.com https://www.facebook.com",
  // API calls: own origin + Google APIs (Calendar)
  "connect-src 'self' https://oauth2.googleapis.com https://www.googleapis.com https://accounts.google.com",
  // Block all plugins and object embeds
  "object-src 'none'",
  // Prevent <base> hijacking
  "base-uri 'self'",
  // Only allow forms to submit to self
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  // Prevent clickjacking
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Prevent MIME sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Leak only origin on cross-origin requests
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Disable unused browser APIs
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Speed up DNS resolution for external assets
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // HSTS — enforce HTTPS (only meaningful when served over TLS)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Content Security Policy
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.cdninstagram.com",
      },
    ],
  },
};

export default nextConfig;
