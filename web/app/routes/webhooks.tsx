import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, session, admin, payload } = await authenticate.webhook(request);

  if (!admin && topic !== "APP_UNINSTALLED") {
    // The admin context isn't returned if the webhook fired after a shop was uninstalled.
    throw new Response();
  }

  switch (topic) {
    case "APP_UNINSTALLED":
      if (session) {
        await db.session.deleteMany({ where: { shop } });
        await db.preorderSettings.deleteMany({ where: { shop } });
        await db.preorderProduct.deleteMany({ where: { shop } });
        await db.preorderOrder.deleteMany({ where: { shop } });
        await db.preorderNotification.deleteMany({ where: { shop } });
        await db.preorderAnalytics.deleteMany({ where: { shop } });
        await db.backInStockSettings.deleteMany({ where: { shop } });
        await db.backInStockProduct.deleteMany({ where: { shop } });
        await db.backInStockWaitlist.deleteMany({ where: { shop } });
        await db.backInStockNotification.deleteMany({ where: { shop } });
        await db.backInStockAnalytics.deleteMany({ where: { shop } });
      }
      break;
      
    case "ORDERS_PAID":
      // Handle order payment completion
      await handleOrderPaid(shop, payload);
      break;
      
    case "PRODUCTS_UPDATE":
      // Handle product updates
      await handleProductUpdate(shop, payload);
      break;
      
    case "INVENTORY_LEVELS_UPDATE":
      // Handle inventory changes
      await handleInventoryUpdate(shop, payload);
      break;
      
    default:
      throw new Response("Unhandled webhook topic", { status: 404 });
  }

  throw new Response();
};

async function handleOrderPaid(shop: string, payload: any) {
  try {
    const orderId = payload.id.toString();
    
    // Find preorder for this order
    const preorder = await db.preorderOrder.findUnique({
      where: {
        shop_orderId: {
          shop,
          orderId,
        },
      },
    });
    
    if (preorder) {
      // Update preorder status to fully paid
      await db.preorderOrder.update({
        where: {
          shop_orderId: {
            shop,
            orderId,
          },
        },
        data: {
          status: "FULLY_PAID",
          paidAmount: payload.total_price,
        },
      });
      
      // Send confirmation notification
      await db.preorderNotification.create({
        data: {
          shop,
          type: "PREORDER_CONFIRMATION",
          recipientId: preorder.customerId || "guest",
          email: preorder.customerEmail || payload.email,
          subject: "Preorder Payment Confirmed",
          message: `Your preorder payment of $${payload.total_price} has been confirmed.`,
        },
      });
    }
  } catch (error) {
    console.error("Error handling order paid webhook:", error);
  }
}

async function handleProductUpdate(shop: string, payload: any) {
  try {
    const productId = payload.id.toString();
    
    // Check if this product has preorders enabled
    const preorderProduct = await db.preorderProduct.findFirst({
      where: {
        shop,
        productId,
      },
    });
    
    if (preorderProduct) {
      // Update product information if needed
      // This could include title changes, price updates, etc.
      console.log(`Product ${productId} updated for shop ${shop}`);
    }
  } catch (error) {
    console.error("Error handling product update webhook:", error);
  }
}

async function handleInventoryUpdate(shop: string, payload: any) {
  try {
    const variantId = payload.inventory_item_id?.toString();
    
    if (variantId) {
      // Find preorder products for this variant
      const preorderProducts = await db.preorderProduct.findMany({
        where: {
          shop,
          variantId,
        },
      });
      
      // Find back in stock products for this variant
      const backInStockProducts = await db.backInStockProduct.findMany({
        where: {
          shop,
          variantId,
        },
      });
      
      // Handle preorder notifications
      for (const product of preorderProducts) {
        // Check if inventory is now available
        if (payload.available && payload.available > 0) {
          // Notify customers that their preordered item is now in stock
          const pendingOrders = await db.preorderOrder.findMany({
            where: {
              shop,
              productId: product.productId,
              variantId: product.variantId,
              status: {
                in: ["CONFIRMED", "FULLY_PAID"],
              },
            },
          });
          
          for (const order of pendingOrders) {
            if (order.customerEmail) {
              await db.preorderNotification.create({
                data: {
                  shop,
                  type: "STOCK_ARRIVAL",
                  recipientId: order.customerId || "guest",
                  email: order.customerEmail,
                  subject: "Your Preordered Item is Now Available!",
                  message: `Great news! Your preordered item is now in stock and ready to ship.`,
                },
              });
            }
          }
        }
      }
      
      // Handle back in stock notifications
      for (const product of backInStockProducts) {
        // Check if inventory is now available and above threshold
        if (payload.available && payload.available >= product.notifyThreshold) {
          // Get active waitlist entries
          const waitlistEntries = await db.backInStockWaitlist.findMany({
            where: {
              shop,
              productId: product.productId,
              variantId: product.variantId,
              status: "ACTIVE",
              notificationSent: false,
            },
          });
          
          const batchId = `inventory_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          
          // Send notifications to waitlist customers
          for (const entry of waitlistEntries) {
            await db.backInStockNotification.create({
              data: {
                shop,
                productId: product.productId,
                variantId: product.variantId,
                batchId,
                recipientId: entry.customerId || "guest",
                email: entry.customerEmail,
                phone: entry.customerPhone,
                subject: "Back in Stock - Item You Were Waiting For!",
                message: `Great news! The item you were waiting for is now back in stock and available for purchase.`,
              },
            });
            
            // Update waitlist entry status
            await db.backInStockWaitlist.update({
              where: { id: entry.id },
              data: {
                status: "NOTIFIED",
                notificationSent: true,
                notifiedAt: new Date(),
              },
            });
          }
          
          // Update last notified timestamp
          await db.backInStockProduct.update({
            where: { id: product.id },
            data: {
              lastNotifiedAt: new Date(),
            },
          });
        }
      }
    }
  } catch (error) {
    console.error("Error handling inventory update webhook:", error);
  }
}