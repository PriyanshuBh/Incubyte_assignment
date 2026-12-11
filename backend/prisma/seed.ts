import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const adminName = process.env.SEED_ADMIN_NAME ?? 'System Admin';
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@eventbook.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123!';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  console.log(`Seeded admin user: ${admin.email} (${admin.role})`);

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Symphony Live',
      venue: 'Royal Albert Hall, Mumbai',
      category: 'concert',
      dateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      ticketPrice: new Prisma.Decimal(1499),
      seatsAvailable: 120,
    },
    {
      eventCode: 'CNF-2027-02',
      name: 'Clean Craftsmanship Summit',
      venue: 'Conrad Convention Center, Pune',
      category: 'conference',
      dateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 21),
      ticketPrice: new Prisma.Decimal(2499),
      seatsAvailable: 80,
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Premier League Exhibition Match',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'sports',
      dateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      ticketPrice: new Prisma.Decimal(999),
      seatsAvailable: 250,
    },
    {
      eventCode: 'THR-2027-04',
      name: 'The Tempest — Contemporary Stage',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: new Date(Date.now() + 1000 * 60 * 60 * 24 * 10),
      ticketPrice: new Prisma.Decimal(750),
      seatsAvailable: 45,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded ${sampleEvents.length} sample upcoming events.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
