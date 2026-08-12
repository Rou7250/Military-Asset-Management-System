require('dotenv').config();
const bcrypt = require('bcrypt');
const prisma = require('./config/db');

async function main() {
  console.log('Seeding database...');

  const [alpha, bravo, charlie] = await Promise.all(
    ['Fort Alpha', 'Fort Bravo', 'Fort Charlie'].map((name, i) =>
      prisma.base.upsert({
        where: { name },
        update: {},
        create: { name, location: `Location ${String.fromCharCode(65 + i)}` },
      })
    )
  );

  const equipmentData = [
    { name: 'M4 Carbine', category: 'WEAPON' },
    { name: 'M9 Beretta Pistol', category: 'WEAPON' },
    { name: 'Humvee', category: 'VEHICLE' },
    { name: 'MRAP', category: 'VEHICLE' },
    { name: '5.56mm Ammo', category: 'AMMUNITION' },
    { name: '9mm Ammo', category: 'AMMUNITION' },
  ];
  const equipment = {};
  for (const e of equipmentData) {
    equipment[e.name] = await prisma.equipmentType.upsert({
      where: { name: e.name },
      update: {},
      create: e,
    });
  }

  const passwordHashes = {
    admin: await bcrypt.hash('AdminPass123!', 10),
    commander: await bcrypt.hash('CommandPass123!', 10),
    logistics: await bcrypt.hash('LogisticsPass123!', 10),
  };

  const admin = await prisma.user.upsert({
    where: { username: 'admin_user' },
    update: {},
    create: { username: 'admin_user', passwordHash: passwordHashes.admin, role: 'ADMIN', baseId: null },
  });

  const commander = await prisma.user.upsert({
    where: { username: 'commander_alpha' },
    update: {},
    create: { username: 'commander_alpha', passwordHash: passwordHashes.commander, role: 'BASE_COMMANDER', baseId: alpha.id },
  });

  const logistics = await prisma.user.upsert({
    where: { username: 'logistics_officer' },
    update: {},
    create: { username: 'logistics_officer', passwordHash: passwordHashes.logistics, role: 'LOGISTICS_OFFICER', baseId: null },
  });


  await prisma.purchase.createMany({
    data: [
      { baseId: alpha.id, equipmentTypeId: equipment['M4 Carbine'].id, quantity: 50, purchasedById: logistics.id },
      { baseId: alpha.id, equipmentTypeId: equipment['5.56mm Ammo'].id, quantity: 2000, purchasedById: logistics.id },
      { baseId: bravo.id, equipmentTypeId: equipment['Humvee'].id, quantity: 5, purchasedById: logistics.id },
      { baseId: charlie.id, equipmentTypeId: equipment['M9 Beretta Pistol'].id, quantity: 30, purchasedById: logistics.id },
    ],
  });

  await prisma.transfer.create({
    data: {
      sourceBaseId: alpha.id,
      destinationBaseId: bravo.id,
      equipmentTypeId: equipment['M4 Carbine'].id,
      quantity: 10,
      status: 'COMPLETED',
      initiatedById: logistics.id,
    },
  });

  await prisma.assignment.create({
    data: {
      baseId: alpha.id,
      equipmentTypeId: equipment['M4 Carbine'].id,
      quantity: 15,
      assignee: 'Sgt. J. Rivera',
      assignedById: commander.id,
    },
  });

  await prisma.expenditure.create({
    data: {
      baseId: alpha.id,
      equipmentTypeId: equipment['5.56mm Ammo'].id,
      quantity: 500,
      reason: 'Live-fire training exercise',
      expendedById: commander.id,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      { userId: logistics.id, action: 'PURCHASE', details: 'Seed data: initial purchases loaded' },
      { userId: logistics.id, action: 'TRANSFER', details: `Transferred 10 x M4 Carbine from ${alpha.name} to ${bravo.name}` },
      { userId: commander.id, action: 'ASSIGNMENT', details: 'Assigned 15 x M4 Carbine to Sgt. J. Rivera' },
      { userId: commander.id, action: 'EXPENDITURE', details: 'Expended 500 x 5.56mm Ammo (Live-fire training exercise)' },
    ],
  });

  console.log('Seed complete.');
  console.log('Sample accounts:');
  console.log('  admin_user / AdminPass123!');
  console.log('  commander_alpha / CommandPass123!  (Fort Alpha)');
  console.log('  logistics_officer / LogisticsPass123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
