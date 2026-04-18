import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaLibSql({ url: process.env.DATABASE_URL as string });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Clear existing data
  await prisma.service.deleteMany();
  await prisma.admin.deleteMany();

  // Seed services
  const services = [
    // Box Braids
    {
      category: "Box Braids",
      name: "Jumbo Box Braids",
      priceMin: 1500,
      priceMax: 1900,
      duration: 180,
      description: "Store, dristige box braids. Flott beskyttelsesstil som er rask å sette inn og gjør et sterkt inntrykk.",
    },
    {
      category: "Box Braids",
      name: "Regular Box Braids",
      priceMin: 2000,
      priceMax: 2300,
      duration: 300,
      description: "Klassiske medium box braids. Allsidig, tidløs og passer til alle anledninger.",
    },
    {
      category: "Box Braids",
      name: "Small Box Braids",
      priceMin: 2200,
      priceMax: 2600,
      duration: 390,
      description: "Detaljerte små box braids for et raffinert og gjennomarbeidet utseende.",
    },
    {
      category: "Box Braids",
      name: "Ekstra lengde tillegg",
      priceMin: 500,
      priceMax: null,
      duration: 30,
      description: "Legg til ekstra hårlengde på hvilken som helst flettestil.",
    },
    // Knotless Braids
    {
      category: "Knotless Braids",
      name: "Medium Knotless Braids",
      priceMin: 2100,
      priceMax: 2400,
      duration: 360,
      description: "Skånsom knutefri teknikk — mindre strekk, mer komfort.",
    },
    {
      category: "Knotless Braids",
      name: "Small Knotless Braids",
      priceMin: 2300,
      priceMax: 2800,
      duration: 390,
      description: "Detaljerte små knutefrie fletter for en elegant og polert finish.",
    },
    {
      category: "Knotless Braids",
      name: "Bohemian / Goddess Braids",
      priceMin: 2500,
      priceMax: 3500,
      duration: 390,
      description: "Fritt flytende krøllede ender gir et romantisk og teksturert bohemsk gudinneutseende.",
    },
    // Cornrows
    {
      category: "Cornrows",
      name: "Enkle Cornrows",
      priceMin: 400,
      priceMax: 600,
      duration: 120,
      description: "Rene, rette cornrows. Raske, elegante og praktiske.",
    },
    {
      category: "Cornrows",
      name: "Cornrows for menn",
      priceMin: 400,
      priceMax: 600,
      duration: 60,
      description: "Stilige cornrows skreddersydd for menn.",
    },
    {
      category: "Cornrows",
      name: "Medium Cornrows med extensions",
      priceMin: 1200,
      priceMax: 1500,
      duration: 180,
      description: "Medium cornrows med hårextensions for ekstra lengde og fylde.",
    },
    // Twists
    {
      category: "Twists",
      name: "Passion / Spring Twists",
      priceMin: 2200,
      priceMax: 2600,
      duration: 300,
      description: "Lette og spenstige passion twists — den perfekte avslappede looken med naturlig tekstur.",
    },
    {
      category: "Twists",
      name: "Senegalske Twists",
      priceMin: 1800,
      priceMax: 2100,
      duration: 270,
      description: "Silkemyke, repdannede senegalske twists for et sofistikert og elegant utseende.",
    },
    // Barn
    {
      category: "Barn (12 år og under)",
      name: "Cornrows for barn",
      priceMin: 400,
      priceMax: 600,
      duration: 60,
      description: "Skånsomme cornrows for barn 12 år og under.",
    },
    {
      category: "Barn (12 år og under)",
      name: "Box Braids for barn",
      priceMin: 1000,
      priceMax: 1500,
      duration: 180,
      description: "Beskyttende box braids for barn, utført forsiktig og komfortabelt.",
    },
    // Vedlikehold
    {
      category: "Vedlikehold",
      name: "Fjerning av cornrows",
      priceMin: 300,
      priceMax: null,
      duration: 60,
      description: "Forsiktig og skånsom fjerning av gamle cornrows.",
    },
    {
      category: "Vedlikehold",
      name: "Fjerning av fletter",
      priceMin: 450,
      priceMax: 600,
      duration: 90,
      description: "Skånsom fjerning av box braids eller twists for å beskytte håret ditt.",
    },
  ];

  for (const service of services) {
    await prisma.service.create({ data: service });
  }

  // Seed admin user
  const hashedPassword = await bcrypt.hash("constance2024", 12);
  await prisma.admin.create({
    data: {
      username: "constance",
      password: hashedPassword,
    },
  });

  console.log(`Seeded ${services.length} services and 1 admin user.`);
  console.log("Admin login: username=constance, password=constance2024");
  console.log("IMPORTANT: Change the admin password after first login!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
