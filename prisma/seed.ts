import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";

const prisma = new PrismaClient();

async function main() {
  const platformEmail = (process.env.PLATFORM_ADMIN_EMAIL || "owner@mesafacil.local").toLowerCase();
  const platformPassword = process.env.PLATFORM_ADMIN_PASSWORD;
  if (platformPassword) {
    const platformSalt = randomBytes(16).toString("hex");
    const platformHash = `${platformSalt}:${scryptSync(platformPassword, platformSalt, 64).toString("hex")}`;
    await prisma.platformAdmin.upsert({
      where: { email: platformEmail },
      update: { passwordHash: platformHash, active: true },
      create: { email: platformEmail, passwordHash: platformHash },
    });
  }

  const tenant = await prisma.tenant.upsert({
    where: { slug: "mesa-facil" },
    update: { name: "Mesa Fácil Demo", active: true },
    create: { name: "Mesa Fácil Demo", slug: "mesa-facil" },
  });

  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!password) throw new Error("DEMO_ADMIN_PASSWORD es obligatorio para ejecutar el seed.");
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  await prisma.tenantUser.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: "admin@mesafacil.local" } },
    update: { passwordHash, active: true },
    create: {
      tenantId: tenant.id,
      email: "admin@mesafacil.local",
      passwordHash,
      role: "ADMIN",
    },
  });

  const demoUsers = [
    { email: "cocina@mesafacil.local", password: process.env.DEMO_KITCHEN_PASSWORD, role: "KITCHEN" as const },
    { email: "mozo@mesafacil.local", password: process.env.DEMO_WAITER_PASSWORD, role: "WAITER" as const },
  ];
  for (const account of demoUsers) {
    if (!account.password) throw new Error(`La contraseña demo de ${account.role} es obligatoria.`);
    const accountSalt = randomBytes(16).toString("hex");
    const accountHash = `${accountSalt}:${scryptSync(account.password, accountSalt, 64).toString("hex")}`;
    await prisma.tenantUser.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email: account.email } },
      update: { passwordHash: accountHash, role: account.role, active: true },
      create: {
        tenantId: tenant.id,
        email: account.email,
        passwordHash: accountHash,
        role: account.role,
      },
    });
  }

  const categories = [
    { name: "Entradas", sortOrder: 1 },
    { name: "Fondos", sortOrder: 2 },
    { name: "Bebidas", sortOrder: 3 },
    { name: "Postres", sortOrder: 4 },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: category.name } },
      update: { sortOrder: category.sortOrder },
      create: { ...category, tenantId: tenant.id },
    });
  }

  const catalog = [
    ["Bruschetta de la casa", "Pan tostado, tomate y albahaca", 7.5, "Entradas"],
    ["Empanadas criollas", "Tres empanadas de carne cortada a cuchillo", 9, "Entradas"],
    ["Provoleta", "Queso provolone a la plancha con orégano", 11.5, "Entradas"],
    ["Milanesa napolitana", "Con papas rústicas y salsa de tomate", 19.9, "Fondos"],
    ["Risotto de hongos", "Arroz cremoso, hongos de estación y parmesano", 18.5, "Fondos"],
    ["Hamburguesa Bravium", "Carne, cheddar, cebolla y papas fritas", 17, "Fondos"],
    ["Limonada", "Limón fresco y menta", 5.5, "Bebidas"],
    ["Agua mineral", "Con o sin gas, 500 ml", 3.5, "Bebidas"],
    ["Flan casero", "Dulce de leche y crema", 6.5, "Postres"],
    ["Brownie tibio", "Con helado de vainilla", 8, "Postres"],
  ] as const;

  for (const [name, description, price, categoryName] of catalog) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { tenantId_name: { tenantId: tenant.id, name: categoryName } },
    });
    const existing = await prisma.menuItem.findFirst({ where: { tenantId: tenant.id, name, categoryId: category.id } });
    if (existing) {
      await prisma.menuItem.update({
        where: { id: existing.id },
        data: { description, price, available: true },
      });
    } else {
      await prisma.menuItem.create({
        data: { name, description, price, categoryId: category.id, tenantId: tenant.id },
      });
    }
  }

  for (let number = 1; number <= 6; number += 1) {
    await prisma.table.upsert({
      where: { tenantId_number: { tenantId: tenant.id, number } },
      update: { label: `Mesa ${number}`, active: true },
      create: { tenantId: tenant.id, number, label: `Mesa ${number}` },
    });
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
