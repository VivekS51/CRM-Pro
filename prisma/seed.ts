import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from '../src/lib/auth/password';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  // 1. Create Company Settings
  await prisma.companySettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      companyName: 'CRM Pro Inc.',
      address: '123 Business Avenue, Suite 100\nMetropolis, NY 10001',
      gstNumber: 'US-987654321',
      invoiceFooter: 'Thank you for your business. Please make payments within 15 days.',
    },
  });
  console.log('Company Settings seeded.');

  // 2. Create Admin User
  const adminEmail = 'admin@example.com';
  const hashedPassword = await hashPassword('Admin@123456');

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'System Admin',
      email: adminEmail,
      passwordHash: hashedPassword,
      role: 'ADMIN',
      isActive: true,
    },
  });
  console.log(`Admin user created: ${admin.email}`);

  // 3. Create Sample Categories & Products
  const productsData = [
    { name: 'Industrial Widget A', sku: 'WID-A-100', category: 'Hardware', price: 25.50, unit: 'pcs', minStock: 50 },
    { name: 'Premium Copper Wire', sku: 'WIR-C-2MM', category: 'Raw Materials', price: 12.00, unit: 'm', minStock: 200 },
    { name: 'Circuit Board v2', sku: 'PCB-V2-01', category: 'Electronics', price: 150.00, unit: 'pcs', minStock: 20 },
  ];

  for (const p of productsData) {
    const existing = await prisma.product.findUnique({ where: { sku: p.sku } });
    if (!existing) {
      await prisma.product.create({
        data: {
          name: p.name,
          sku: p.sku,
          category: p.category,
          sellingPrice: p.price,
          unit: 'PCS',
          minimumStock: p.minStock,
          isActive: true,
        },
      });
    }
  }
  console.log('Products seeded.');

  // 4. Create Sample Customers
  const customersData = [
    { companyName: 'Acme Corp', contactPerson: 'John Doe', email: 'john@acme.com', phone: '555-0100', gstNumber: 'GST-ACME-01' },
    { companyName: 'Stark Industries', contactPerson: 'Tony Stark', email: 'tony@stark.com', phone: '555-0200', gstNumber: 'GST-STARK-02' },
    { companyName: 'Wayne Enterprises', contactPerson: 'Bruce Wayne', email: 'bruce@wayne.com', phone: '555-0300', gstNumber: 'GST-WAYNE-03' },
  ];

  for (let i = 0; i < customersData.length; i++) {
    const c = customersData[i];
    const existing = await prisma.customer.findFirst({ where: { email: c.email } });
    if (!existing) {
      await prisma.customer.create({
        data: {
          customerCode: `CUST-00${i + 1}`,
          name: c.companyName,
          companyName: c.companyName,
          email: c.email,
          phone: c.phone,
          gstNumber: c.gstNumber,
          billingAddress: '123 Main St, City, Country',
          status: 'ACTIVE',
        },
      });
    }
  }
  console.log('Customers seeded.');

  console.log('Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
