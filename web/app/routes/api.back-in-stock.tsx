import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { 
  getBackInStockProduct, 
  addToWaitlist,
  getBackInStockSettings,
  updateBackInStockProduct
} from "../models/preorder.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const body = await request.json();
    const { product_id, variant_id, customer_email, customer_name, customer_phone, shop, customer_id } = body;
    
    if (!product_id || !customer_email || !shop) {
      return json({ 
        success: false, 
        message: "Missing required fields" 
      }, { status: 400 });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customer_email)) {
      return json({ 
        success: false, 
        message: "Invalid email address" 
      }, { status: 400 });
    }
    
    // Get back in stock settings for the shop
    const settings = await getBackInStockSettings(shop);
    if (!settings || !settings.enabled) {
      return json({ 
        success: false, 
        message: "Back in stock notifications are not enabled" 
      }, { status: 400 });
    }
    
    // Get back in stock product configuration
    const backInStockProduct = await getBackInStockProduct(shop, product_id, variant_id);
    if (!backInStockProduct || !backInStockProduct.enabled) {
      return json({ 
        success: false, 
        message: "This product is not available for back in stock notifications" 
      }, { status: 400 });
    }
    
    // Check if waitlist is full
    if (backInStockProduct.currentWaitlist >= backInStockProduct.maxWaitlistSize) {
      return json({ 
        success: false, 
        message: "Waitlist is currently full" 
      }, { status: 400 });
    }
    
    // Add customer to waitlist
    const waitlistEntry = await addToWaitlist({
      shop,
      productId: product_id,
      variantId: variant_id,
      customerEmail: customer_email,
      customerName: customer_name,
      customerPhone: customer_phone,
      customerId: customer_id,
      source: "product_page",
    });
    
    // Update waitlist count
    await updateBackInStockProduct(
      shop,
      product_id,
      variant_id || null,
      {
        currentWaitlist: backInStockProduct.currentWaitlist + 1,
      }
    );
    
    return json({
      success: true,
      waitlist_id: waitlistEntry.id,
      message: "You've been added to the waitlist! We'll notify you when this item is back in stock.",
      waitlist_count: backInStockProduct.currentWaitlist + 1,
    });
    
  } catch (error) {
    console.error("Back in stock API error:", error);
    return json({ 
      success: false, 
      message: "Internal server error" 
    }, { status: 500 });
  }
};

// Handle GET requests for back in stock status
export const loader = async ({ request }: ActionFunctionArgs) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");
  const productId = url.searchParams.get("product_id");
  const variantId = url.searchParams.get("variant_id");
  
  if (!shop || !productId) {
    return json({ error: "Missing required parameters" }, { status: 400 });
  }
  
  try {
    const backInStockProduct = await getBackInStockProduct(shop, productId, variantId || undefined);
    const settings = await getBackInStockSettings(shop);
    
    return json({
      enabled: backInStockProduct?.enabled || false,
      waitlist_count: backInStockProduct?.currentWaitlist || 0,
      max_waitlist_size: backInStockProduct?.maxWaitlistSize || 1000,
      is_full: backInStockProduct ? backInStockProduct.currentWaitlist >= backInStockProduct.maxWaitlistSize : false,
      custom_message: backInStockProduct?.customMessage,
      button_text: backInStockProduct?.customButtonText || settings?.buttonText || "Notify When Available",
      settings: {
        button_color: settings?.buttonColor || "#28a745",
        button_text_color: settings?.buttonTextColor || "#ffffff",
        show_waitlist_count: settings?.showWaitlistCount || true,
        waitlist_count_text: settings?.waitlistCountText || "people waiting",
        collect_phone_numbers: settings?.collectPhoneNumbers || false,
      },
    });
  } catch (error) {
    console.error("Back in stock status error:", error);
    return json({ error: "Internal server error" }, { status: 500 });
  }
};