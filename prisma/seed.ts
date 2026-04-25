import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({ url: "file:prisma/dev.db" });
const prisma = new PrismaClient({ adapter });

const CAMPAIGNS = [
  { id: 1, name: "Facebook Q1 2026", source: "facebook" },
  { id: 2, name: "Google Search Ads", source: "google" },
  { id: 3, name: "Driver Referral Program", source: "referral" },
] as const;

const FIRST_NAMES = [
  "James","Robert","John","Michael","David","William","Richard","Joseph","Thomas","Charles",
  "Mary","Patricia","Jennifer","Linda","Barbara","Elizabeth","Susan","Jessica","Sarah","Karen",
  "Daniel","Matthew","Anthony","Mark","Donald","Steven","Paul","Andrew","Joshua","Kenneth",
  "Nancy","Betty","Margaret","Sandra","Ashley","Dorothy","Kimberly","Emily","Donna","Michelle",
];

const LAST_NAMES = [
  "Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Rodriguez","Martinez",
  "Hernandez","Lopez","Gonzalez","Wilson","Anderson","Thomas","Taylor","Moore","Jackson","Martin",
  "Lee","Perez","Thompson","White","Harris","Sanchez","Clark","Ramirez","Lewis","Robinson",
  "Walker","Young","Allen","King","Wright","Scott","Torres","Nguyen","Hill","Flores",
];

const STATES = [
  "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware",
  "Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas",
  "Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi",
  "Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York",
  "North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island",
  "South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington",
  "West Virginia","Wisconsin","Wyoming",
];

const MAKES_MODELS: Record<string, string[]> = {
  "Toyota": ["Camry","Corolla","RAV4","Tacoma","Tundra"],
  "Ford": ["F-150","Explorer","Mustang","Escape","Ranger"],
  "Chevrolet": ["Silverado","Equinox","Tahoe","Malibu","Colorado"],
  "Honda": ["Civic","Accord","CR-V","Pilot","HR-V"],
  "Tesla": ["Model 3","Model Y","Model S","Model X"],
  "Hyundai": ["Tucson","Elantra","Sonata","Santa Fe","Kona"],
  "Jeep": ["Wrangler","Grand Cherokee","Cherokee","Compass"],
  "Ram": ["1500","2500","3500"],
  "Nissan": ["Frontier","Altima","Rogue","Sentra"],
  "Subaru": ["Outback","Forester","Impreza","Crosstrek"],
  "BMW": ["X3","X5","3 Series","5 Series"],
  "Mercedes": ["Sprinter","C-Class","E-Class","GLC"],
  "Kia": ["Telluride","Sorento","Sportage","Forte"],
  "Volkswagen": ["Jetta","Tiguan","Atlas","ID.4"],
};

const futureExpiry = new Date("2027-06-01");

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

async function main() {
  for (const c of CAMPAIGNS) {
    await prisma.campaign.upsert({
      where: { id: c.id },
      update: { name: c.name, source: c.source },
      create: c,
    });
  }

  await prisma.vehicle.deleteMany();
  await prisma.driver.deleteMany();

  const rand = seededRandom(42);
  const makeKeys = Object.keys(MAKES_MODELS);
  const BATCH = 200;

  // Phase 1: create all drivers
  let driverCount = 0;
  const campaignStats = [0, 0, 0, 0, 0, 0];

  const driverBatch: { fullName: string; email: string; phone: string; licenseNumber: string; licenseState: string; campaignId: number; createdAt: Date }[] = [];
  const vehicleRecords: { driverIdx: number; make: string; model: string; year: number; insurancePolicy: string; insuranceExpiry: Date }[] = [];

  for (let day = 1; day <= 25; day++) {
    const dailyCount = Math.floor(rand() * 11) + 25;
    const dailyCompleted = Math.round(dailyCount * 0.7);

    for (const campaignId of [1, 2, 3]) {
      for (let i = 0; i < dailyCount; i++) {
        const isCompleted = i < dailyCompleted;
        const firstName = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
        const lastName = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
        const state = STATES[Math.floor(rand() * STATES.length)];
        const make = makeKeys[Math.floor(rand() * makeKeys.length)];
        const models = MAKES_MODELS[make];
        const model = models[Math.floor(rand() * models.length)];
        const year = 2018 + Math.floor(rand() * 8);
        const id = driverCount + 1;
        const hour = Math.floor(rand() * 14) + 6;

        driverBatch.push({
          fullName: `${firstName} ${lastName}`,
          email: `driver${id}@seed.example.com`,
          phone: `+1${String(55500000000 + id).slice(-10)}`,
          licenseNumber: `DL-${String(id).padStart(5, "0")}`,
          licenseState: state,
          campaignId,
          createdAt: new Date(2026, 3, day, hour, Math.floor(rand() * 60), 0),
        });

        if (isCompleted) {
          vehicleRecords.push({
            driverIdx: driverCount,
            make, model, year,
            insurancePolicy: `INS-${String(id).padStart(5, "0")}`,
            insuranceExpiry: futureExpiry,
          });
        }

        campaignStats[(campaignId - 1) * 2]++;
        if (isCompleted) campaignStats[(campaignId - 1) * 2 + 1]++;
        driverCount++;

        if (driverBatch.length >= BATCH) {
          await prisma.driver.createMany({ data: driverBatch });
          driverBatch.length = 0;
        }
      }
    }
  }

  if (driverBatch.length > 0) {
    await prisma.driver.createMany({ data: driverBatch });
  }

  console.log(`Created ${driverCount} drivers.`);

  // Phase 2: fetch all drivers with their DB ids to link vehicles
  const allDrivers = await prisma.driver.findMany({
    select: { id: true, email: true },
    orderBy: { id: "asc" },
  });

  // Build email -> id map
  const emailToId = new Map<string, number>();
  for (const d of allDrivers) {
    emailToId.set(d.email, d.id);
  }

  // Phase 3: create vehicles in batches
  const vehicleBatch: { driverId: number; make: string; model: string; year: number; insurancePolicy: string; insuranceExpiry: Date }[] = [];

  for (const vr of vehicleRecords) {
    const driverEmail = `driver${vr.driverIdx + 1}@seed.example.com`;
    const driverId = emailToId.get(driverEmail);
    if (!driverId) continue;

    vehicleBatch.push({
      driverId,
      make: vr.make,
      model: vr.model,
      year: vr.year,
      insurancePolicy: vr.insurancePolicy,
      insuranceExpiry: vr.insuranceExpiry,
    });

    if (vehicleBatch.length >= BATCH) {
      await prisma.vehicle.createMany({ data: vehicleBatch });
      vehicleBatch.length = 0;
    }
  }

  if (vehicleBatch.length > 0) {
    await prisma.vehicle.createMany({ data: vehicleBatch });
  }

  console.log(`Created ${vehicleRecords.length} vehicles.`);
  console.log(`\nSeeded ${CAMPAIGNS.length} campaigns, ${driverCount} drivers.`);
  for (let i = 0; i < 3; i++) {
    const total = campaignStats[i * 2];
    const completed = campaignStats[i * 2 + 1];
    console.log(`  ${CAMPAIGNS[i].name}: ${total} drivers (${completed} completed, ${Math.round(completed / total * 100)}%)`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
