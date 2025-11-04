import { PrismaClient } from "@prisma/client";
import type { PreorderSettings, PreorderProduct, PreorderOrder } from "@prisma/client";

const prisma = global.prisma || new PrismaClient();

// Preorder Settings
export async function getPreorderSettings(shop: string): Promise<PreorderSettings | null> {
  return prisma.preorderSettings.findUnique({
    where: { shop },
  });
}

export async function createOrUpdatePreorderSettings(
  shop: string,
  data: Partial<PreorderSettings>
): Promise<PreorderSettings> {
  return prisma.preorderSettings.upsert({
    where: { shop },
    update: data,
    create: {
      shop,
      ...data,
    },
  });
}

// Preorder Products
export async function getPreorderProducts(shop: string): Promise<PreorderProduct[]> {
  return prisma.preorderProduct.findMany({
    where: { shop },
    include: {
      preorders: {
        where: {
          status: {
            in: ["PENDING", "CONFIRMED", "PARTIALLY_PAID"],
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPreorderProduct(
  shop: string,
  productId: string,
  variantId?: string
): Promise<PreorderProduct | null> {
  return prisma.preorderProduct.findUnique({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId: variantId || null,
      },
    },
    include: {
      preorders: true,
    },
  });
}

export async function createPreorderProduct(
  data: Omit<PreorderProduct, "id" | "createdAt" | "updatedAt">
): Promise<PreorderProduct> {
  return prisma.preorderProduct.create({
    data,
  });
}

export async function updatePreorderProduct(
  shop: string,
  productId: string,
  variantId: string | null,
  data: Partial<PreorderProduct>
): Promise<PreorderProduct> {
  return prisma.preorderProduct.update({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId,
      },
    },
    data,
  });
}

export async function deletePreorderProduct(
  shop: string,
  productId: string,
  variantId?: string
): Promise<void> {
  await prisma.preorderProduct.delete({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId: variantId || null,
      },
    },
  });
}

// Preorder Orders
export async function getPreorderOrders(
  shop: string,
  filters?: {
    status?: string;
    productId?: string;
    customerId?: string;
    limit?: number;
    offset?: number;
  }
): Promise<PreorderOrder[]> {
  const where: any = { shop };
  
  if (filters?.status) {
    where.status = filters.status;
  }
  if (filters?.productId) {
    where.productId = filters.productId;
  }
  if (filters?.customerId) {
    where.customerId = filters.customerId;
  }

  return prisma.preorderOrder.findMany({
    where,
    include: {
      product: true,
    },
    orderBy: { createdAt: "desc" },
    take: filters?.limit || 50,
    skip: filters?.offset || 0,
  });
}

export async function getRecentPreorders(shop: string, limit = 10): Promise<PreorderOrder[]> {
  return prisma.preorderOrder.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      product: true,
    },
  });
}

export async function createPreorderOrder(
  data: Omit<PreorderOrder, "id" | "createdAt" | "updatedAt">
): Promise<PreorderOrder> {
  return prisma.preorderOrder.create({
    data,
    include: {
      product: true,
    },
  });
}

export async function updatePreorderOrder(
  shop: string,
  orderId: string,
  data: Partial<PreorderOrder>
): Promise<PreorderOrder> {
  return prisma.preorderOrder.update({
    where: {
      shop_orderId: {
        shop,
        orderId,
      },
    },
    data,
    include: {
      product: true,
    },
  });
}

// Analytics
export async function getPreorderAnalytics(shop: string) {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalPreorders, totalRevenue, recentOrders] = await Promise.all([
    prisma.preorderOrder.count({
      where: {
        shop,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
    }),
    prisma.preorderOrder.aggregate({
      where: {
        shop,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
      _sum: {
        totalAmount: true,
      },
    }),
    prisma.preorderOrder.findMany({
      where: {
        shop,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
      select: {
        totalAmount: true,
      },
    }),
  ]);

  const averageOrderValue = recentOrders.length > 0 
    ? recentOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0) / recentOrders.length
    : 0;

  return {
    totalPreorders,
    totalRevenue: Number(totalRevenue._sum.totalAmount || 0),
    conversionRate: 0.15, // This would be calculated based on actual traffic data
    averageOrderValue,
  };
}

// Notifications
export async function createPreorderNotification(data: {
  shop: string;
  type: string;
  recipientId: string;
  email: string;
  subject: string;
  message: string;
}) {
  return prisma.preorderNotification.create({
    data: {
      ...data,
      type: data.type as any,
    },
  });
}

export async function getPendingNotifications(shop: string) {
  return prisma.preorderNotification.findMany({
    where: {
      shop,
      status: "PENDING",
    },
    orderBy: { createdAt: "asc" },
  });
}

// Back In Stock Functions
export async function getBackInStockSettings(shop: string) {
  return prisma.backInStockSettings.findUnique({
    where: { shop },
  });
}

export async function createOrUpdateBackInStockSettings(
  shop: string,
  data: Partial<any>
) {
  return prisma.backInStockSettings.upsert({
    where: { shop },
    update: data,
    create: {
      shop,
      ...data,
    },
  });
}

export async function getBackInStockProducts(shop: string) {
  return prisma.backInStockProduct.findMany({
    where: { shop },
    include: {
      waitlistEntries: {
        where: {
          status: "ACTIVE",
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getBackInStockProduct(
  shop: string,
  productId: string,
  variantId?: string
) {
  return prisma.backInStockProduct.findUnique({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId: variantId || null,
      },
    },
    include: {
      waitlistEntries: {
        where: {
          status: "ACTIVE",
        },
      },
    },
  });
}

export async function createBackInStockProduct(data: any) {
  return prisma.backInStockProduct.create({
    data,
  });
}

export async function updateBackInStockProduct(
  shop: string,
  productId: string,
  variantId: string | null,
  data: any
) {
  return prisma.backInStockProduct.update({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId,
      },
    },
    data,
  });
}

export async function deleteBackInStockProduct(
  shop: string,
  productId: string,
  variantId?: string
) {
  await prisma.backInStockProduct.delete({
    where: {
      shop_productId_variantId: {
        shop,
        productId,
        variantId: variantId || null,
      },
    },
  });
}

export async function addToWaitlist(data: {
  shop: string;
  productId: string;
  variantId?: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  customerId?: string;
  source?: string;
}) {
  return prisma.backInStockWaitlist.upsert({
    where: {
      shop_productId_variantId_customerEmail: {
        shop: data.shop,
        productId: data.productId,
        variantId: data.variantId || null,
        customerEmail: data.customerEmail,
      },
    },
    update: {
      status: "ACTIVE",
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerId: data.customerId,
      source: data.source,
    },
    create: {
      shop: data.shop,
      productId: data.productId,
      variantId: data.variantId || null,
      customerEmail: data.customerEmail,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerId: data.customerId,
      source: data.source,
    },
  });
}

export async function getWaitlistEntries(
  shop: string,
  filters?: {
    productId?: string;
    variantId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }
) {
  const where: any = { shop };
  
  if (filters?.productId) {
    where.productId = filters.productId;
  }
  if (filters?.variantId) {
    where.variantId = filters.variantId;
  }
  if (filters?.status) {
    where.status = filters.status;
  }

  return prisma.backInStockWaitlist.findMany({
    where,
    include: {
      product: true,
    },
    orderBy: { joinedAt: "desc" },
    take: filters?.limit || 50,
    skip: filters?.offset || 0,
  });
}

export async function notifyWaitlist(
  shop: string,
  productId: string,
  variantId?: string
) {
  const waitlistEntries = await prisma.backInStockWaitlist.findMany({
    where: {
      shop,
      productId,
      variantId: variantId || null,
      status: "ACTIVE",
      notificationSent: false,
    },
    include: {
      product: true,
    },
  });

  const batchId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  for (const entry of waitlistEntries) {
    // Create notification record
    await prisma.backInStockNotification.create({
      data: {
        shop,
        productId,
        variantId: variantId || null,
        batchId,
        recipientId: entry.customerId || "guest",
        email: entry.customerEmail,
        phone: entry.customerPhone,
        subject: "Back in Stock - Item You Were Waiting For!",
        message: `Great news! The item you were waiting for is now back in stock.`,
      },
    });

    // Update waitlist entry
    await prisma.backInStockWaitlist.update({
      where: { id: entry.id },
      data: {
        status: "NOTIFIED",
        notificationSent: true,
        notifiedAt: new Date(),
      },
    });
  }

  return waitlistEntries.length;
}

export async function getBackInStockAnalytics(shop: string) {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalSignups, totalNotifications, recentEntries] = await Promise.all([
    prisma.backInStockWaitlist.count({
      where: {
        shop,
        joinedAt: {
          gte: thirtyDaysAgo,
        },
      },
    }),
    prisma.backInStockNotification.count({
      where: {
        shop,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
    }),
    prisma.backInStockWaitlist.findMany({
      where: {
        shop,
        joinedAt: {
          gte: thirtyDaysAgo,
        },
      },
    }),
  ]);

  const conversionRate = totalNotifications > 0 ? 0.25 : 0; // Placeholder conversion rate
  const averageWaitTime = 72; // Placeholder average wait time in hours

  return {
    totalSignups,
    totalNotifications,
    conversionRate,
    averageWaitTime,
  };
}