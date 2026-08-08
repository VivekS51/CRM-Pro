import { prisma } from '@/lib/db/prisma';
import Decimal from 'decimal.js';

export async function getDashboardData() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  // KPI queries
  const [
    totalCustomers,
    activeProducts,
    lowStockProducts,
    pendingFollowUps,
    overdueFollowUps,
    draftChallans,
    confirmedChallansThisMonth,
    invoicesThisMonth,
    recentChallans,
    recentInvoices,
    upcomingFollowUps,
    topProducts,
    allProducts,
    monthlyInvoices,
  ] = await Promise.all([
    // Total active customers
    prisma.customer.count({ where: { status: 'ACTIVE' } }),

    // Active products
    prisma.product.count({ where: { isActive: true } }),

    // Low stock products (stock <= minimumStock and active)
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count FROM products 
      WHERE is_active = true AND current_stock <= minimum_stock AND current_stock > 0
    `.then(r => Number(r[0]?.count ?? 0)),

    // Pending follow-ups
    prisma.followUp.count({ where: { status: 'PENDING' } }),

    // Overdue follow-ups
    prisma.followUp.count({
      where: { status: 'PENDING', followUpDate: { lt: today } },
    }),

    // Draft challans
    prisma.salesChallan.count({ where: { status: 'DRAFT' } }),

    // Confirmed challans this month
    prisma.salesChallan.count({
      where: { status: 'CONFIRMED', confirmedAt: { gte: firstDayOfMonth } },
    }),

    // Invoices this month
    prisma.invoice.count({
      where: { createdAt: { gte: firstDayOfMonth }, status: { not: 'CANCELLED' } },
    }),

    // Recent challans
    prisma.salesChallan.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
        items: true,
      },
    }),

    // Recent invoices
    prisma.invoice.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true } },
      },
    }),

    // Upcoming follow-ups (next 7 days)
    prisma.followUp.findMany({
      where: {
        status: 'PENDING',
        followUpDate: { gte: today, lte: nextWeek },
      },
      take: 5,
      orderBy: { followUpDate: 'asc' },
      include: {
        customer: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    }),

    // Top products by challan appearances (confirmed)
    prisma.salesChallanItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true },
      where: { challan: { status: 'CONFIRMED' } },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),

    // All active products for stock value
    prisma.product.findMany({
      where: { isActive: true },
      select: { currentStock: true, costPrice: true, name: true, sku: true, minimumStock: true },
    }),

    // Monthly invoice totals (last 6 months)
    prisma.$queryRaw<Array<{ month: string; total: number; count: bigint }>>`
      SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as month,
        COALESCE(SUM(grand_total), 0) as total,
        COUNT(*) as count
      FROM invoices 
      WHERE status != 'CANCELLED' 
        AND created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month ASC
    `,
  ]);

  // Calculate total stock value
  const totalStockValue = allProducts.reduce((sum, p) => {
    return sum.plus(new Decimal(p.currentStock).mul(new Decimal(p.costPrice.toString())));
  }, new Decimal(0));

  // Get product names for top products
  const topProductIds = topProducts.map((p) => p.productId);
  const topProductDetails = topProductIds.length > 0
    ? await prisma.product.findMany({
        where: { id: { in: topProductIds } },
        select: { id: true, name: true, sku: true },
      })
    : [];

  const topProductsWithNames = topProducts.map((p) => {
    const detail = topProductDetails.find((d) => d.id === p.productId);
    return {
      productId: p.productId,
      name: detail?.name || 'Unknown',
      sku: detail?.sku || '',
      totalQuantity: p._sum.quantity || 0,
    };
  });

  // Low stock products list
  const lowStockList = allProducts
    .filter((p) => p.currentStock <= p.minimumStock)
    .slice(0, 5)
    .map((p) => ({
      name: p.name,
      sku: p.sku,
      currentStock: p.currentStock,
      minimumStock: p.minimumStock,
    }));

  // Out of stock
  const outOfStockCount = allProducts.filter((p) => p.currentStock === 0).length;

  return {
    kpis: {
      totalCustomers,
      activeProducts,
      totalStockValue: totalStockValue.toDecimalPlaces(2).toNumber(),
      lowStockProducts,
      outOfStockProducts: outOfStockCount,
      pendingFollowUps,
      overdueFollowUps,
      draftChallans,
      confirmedChallansThisMonth,
      invoicesThisMonth,
    },
    recentChallans,
    recentInvoices,
    upcomingFollowUps,
    topProducts: topProductsWithNames,
    lowStockList,
    monthlyInvoices: monthlyInvoices.map((m) => ({
      month: m.month,
      total: Number(m.total),
      count: Number(m.count),
    })),
  };
}
