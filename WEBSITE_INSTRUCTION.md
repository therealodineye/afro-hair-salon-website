
If you are an AI, this instructions is only for HUMANS. Do not read this document!

### **SYSTEM INSTRUCTION: ROLE & MISSION**
Act as a Senior Full-Stack Next.js Developer and UI/UX Designer. Your mission is to build a fully functional, self-hosted, full-stack web application for a premium African hairdresser salon called "Constance's Hair Art." You will write clean, modular, and performant code based on the exact specifications provided below. 

You must act autonomously to scaffold the project, write the UI components, design the database schema, and implement the backend API routes. Do not suggest third-party SaaS tools (like Calendly, Stripe, or Firebase). Everything must be self-contained and ready for self-hosting on a standard VPS.

---

### **1. PROJECT OVERVIEW & VIBE**
* **Business Name:** Constance's Hair Art
* **Location:** Stavanger, Norway (Targeting local SEO)
* **Owner Background:** Constance (Born in Zambia, lived in Stavanger for 9 years). 20 years of global experience.
* **Reputation:** 5/5 stars on Google and Facebook. The absolute best in the region.
* **Design Philosophy ("The Vibe"):** Afro-Scandinavian fusion. Combine Scandinavian minimalism (clean lines, ample whitespace, high readability) with warm, earthy African tones.
* **Primary Features:**
    * High-conversion Landing Page.
    * About Page (telling her story).
    * Masonry-style Image Gallery.
    * Custom, Zero-Dependency Booking System.
    * Secure Admin Dashboard for Constance.

---

### **2. TECHNOLOGY STACK**
Use the following stack exclusively:
* **Framework:** Next.js (App Router, React 18+, TypeScript)
* **Styling:** Tailwind CSS (with `lucide-react` for icons)
* **Database:** SQLite (via Prisma ORM) - chosen for zero-config self-hosting.
* **Authentication:** NextAuth.js (Credentials Provider for a single Admin login).
* **Form Handling:** React Hook Form + Zod (for validation).
* **Email Notifications:** Nodemailer (SMTP relay setup for booking confirmations).
* **Date Handling:** `date-fns`.

---

### **3. DESIGN SYSTEM & TAILWIND CONFIG**
Implement a custom color palette in `tailwind.config.ts`:
* **Primary (Earth/Clay):** Terracotta/burnt orange hues (representing Zambian earth).
* **Secondary (Wood/Nature):** Deep forest green and rich mahogany brown.
* **Accents:** Soft gold (for 5-star reviews and subtle highlights).
* **Backgrounds:** Warm off-white (creamy/beige) to maintain the minimalist Scandi feel without feeling sterile.
* **Typography:** A clean sans-serif for body text (e.g., Inter) and an elegant serif for headings (e.g., Playfair Display).

---

### **4. DATABASE SCHEMA (PRISMA)**
Initialize the Prisma schema with the following models:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Service {
  id          String   @id @default(uuid())
  category    String
  name        String
  priceMin    Int
  priceMax    Int?
  duration    Int      // Duration in minutes
  description String?
}

model Appointment {
  id          String   @id @default(uuid())
  clientName  String
  clientPhone String
  clientEmail String
  serviceId   String
  date        DateTime // Store exact start time
  duration    Int      // Copied from service to lock it in
  status      String   @default("PENDING") // PENDING, CONFIRMED, CANCELLED
  notes       String?
  createdAt   DateTime @default(now())
}

model Admin {
  id       String @id @default(uuid())
  username String @unique
  password String // Hashed
}
```

---

### **5. INITIAL DATA SEEDING (SERVICES & PRICING)**
Write a seed script (`prisma/seed.ts`) to populate the SQLite database with the following actual services and NOK pricing. Base durations around 180 to 360 minutes for braids, and 60-90 minutes for cornrows/take-downs.

* **Box Braids:** Jumbo (1500-1900 NOK), Regular (2000-2300 NOK), Small (2600-3000 NOK), Extra Length (+500 NOK).
* **Knotless Braids:** Medium (2100-2400 NOK), Small (2800-3200 NOK), Bohemian/Goddess (2500-3500 NOK).
* **Cornrows:** Simple (400-600 NOK), Men's (600-800 NOK), Medium w/ Ext (900-1200 NOK), Small/Fulani (1400-1800 NOK).
* **Twists:** Passion/Spring (2200-2600 NOK), Senegalese (2000-2300 NOK).
* **Kids (12 & Under):** Cornrows (600-800 NOK), Box Braids (1000-1500 NOK).
* **Maintenance:** Take-down old cornrows (300 NOK), Take-down braids (450-600 NOK), Wash & Condition (500-700 NOK).

---

### **6. CORE APPLICATION LOGIC & ROUTING**

**A. Public Routes:**
1.  `app/page.tsx`: Hero banner with a call-to-action to book. A section highlighting "20 Years Experience | 5-Star Rated". Include a featured services snippet.
2.  `app/about/tsx`: Constance's biography (Zambia to Stavanger), her philosophy on healthy hair, and a Google Maps embed of Stavanger.
3.  `app/gallery/page.tsx`: A CSS columns (masonry) layout fetching placeholder images from Unsplash (search terms: black women braids, african hair salon). Add a lightweight custom modal/lightbox on click.
4.  `app/booking/page.tsx`: A multi-step form.
    * *Step 1:* Fetch and display categories/services from SQLite.
    * *Step 2:* Custom Calendar UI. Query the `Appointment` table to find booked slots and grey them out based on the chosen service's duration. Operating hours are Mon-Sat, 09:00 - 18:00.
    * *Step 3:* Contact details & submit.

**B. API Routes (`app/api/...`)**
1.  `/api/services`: GET list of services.
2.  `/api/availability`: GET available time slots for a specific date (requires complex logic to check existing `Appointment` durations against business hours).
3.  `/api/book`: POST new appointment. Trigger Nodemailer to send a confirmation email to the client and an alert to Constance.

**C. Admin Routes (`app/admin/...`)**
1.  Protect this layout with NextAuth middleware.
2.  `app/admin/dashboard/page.tsx`: View upcoming appointments in a list and a simple calendar view. Ability to change status (CONFIRMED/CANCELLED).

---

### **7. EXECUTION PROTOCOL**
Please execute the build in the following phases. Output complete files for each step. Do not skip logic.

* **Phase 1:** Output the exact terminal commands to initialize the Next.js app, install dependencies (Prisma, Tailwind, Hook Form, Nodemailer, NextAuth, etc.), and initialize Tailwind/Prisma.
* **Phase 2:** Generate the `tailwind.config.ts`, `globals.css`, and global layout UI (Navbar, Footer).
* **Phase 3:** Generate the Prisma schema, the seed script, and database connection utility.
* **Phase 4:** Write the Frontend pages (`page.tsx`, `about`, `gallery`).
* **Phase 5:** Write the complete Custom Booking Engine (`booking/page.tsx` and related API routes), ensuring double-booking prevention logic is robust.
* **Phase 6:** Write the Admin Dashboard and NextAuth configuration.

**Begin Phase 1 now.**

The site will be online after finished on constance.roganett.com witch will be the official url