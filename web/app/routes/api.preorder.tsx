
import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { 
  getPreorderProduct, 
  createPreorderOrder,
  getPreorderSettings,
  updatePreorderProduct
} from "../models/preorder.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    // For storefront API calls, we need to handle authentication differently
    const body = await request.json();
    const { product_id, variant_id, quantity, shop, customer_id, customer_email } = body;
    
    if (!product_id || !quantity || !shop) {
      return json({ 
        success: false, 
        message: "Missing required fields" 
      }, { status: 400 });
    }
    
    // Get preorder settings for the shop
    const settings = await getPreorderSettings(shop);
    if (!settings || !settings.enabled) {
      return json({ 
        success: false, 
        message: "Preorders are not enabled" 
      }, { status: 400 });
    }
    
    // Get preorder product configuration
    const preorderProduct = await getPreorderProduct(shop, product_id, variant_id);
    if (!preorderProduct || !preorderProduct.enabled) {
      return json({ 
        success: false, 
        message: "This product is not available for preorder" 
      }, { status: 400 });
    }
    
    // Validate quantity
    if (quantity > preorderProduct.maxQuantity) {
      return json({ 
        success: false, 
        message: `Maximum preorder quantity is ${preorderProduct.maxQuantity}` 
      }, { status: 400 });
    }
    
    // Check if we've reached the preorder limit
    if (preorderProduct.currentPreorders + quantity > preorderProduct.maxQuantity) {
      return json({ 
        success: false, 
        message: "Preorder limit reached for this product" 
      }, { status: 400 });
    }
    
    // Create a unique order ID for the preorder
    const orderId = `preorder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Calculate pricing (this would typically come from Shopify product data)
    const basePrice = 50.00; // This should be fetched from Shopify
    const totalAmount = basePrice * quantity;
    const paidAmount = settings.allowPartialPayment 
      ? (totalAmount * settings.partialPaymentPercent) / 100
      : totalAmount;
    
    // Create the preorder
    const preorder = await createPreorderOrder({
      shop,
      orderId,
      customerId: customer_id || null,
      productId: product_id,
      variantId: variant_id || null,
      quantity,
      totalAmount,
      paidAmount: 0, // Will be updated when payment is processed
      status: "PENDING",
      estimatedDate: preorderProduct.estimatedDate,
      customerEmail: customer_email || null,
      customerName: null, // Would be populated from customer data
      paymentMethod: null,
      notes: null,
    });
    
    // Update current preorder count
    await updatePreorderProduct(
      shop,
      product_id,
      variant_id || null,
      {
        currentPreorders: preorderProduct.currentPreorders + quantity,
      }
    );
    
    // In a real implementation, you would:
    // 1. Create a draft order in Shopify
    // 2. Generate a checkout URL
    // 3. Send confirmation email
    
    return json({
      success: true,
      preorder_id: preorder.id,
      order_id: orderId,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      estimated_date: preorderProduct.estimatedDate,
      message: "Preorder created successfully!",
      // redirect_url: checkoutUrl, // Would redirect to Shopify checkout
    });
    
  } catch (error) {
    console.error("Preorder API error:", error);
    return json({ 
      success: false, 
      message: "Internal server error" 
    }, { status: 500 });
  }
};

// Handle GET requests for preorder status
export const loader = async ({ request }: ActionFunctionArgs) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");
  const productId = url.searchParams.get("product_id");
  const variantId = url.searchParams.get("variant_id");
  
  if (!shop || !productId) {
    return json({ error: "Missing required parameters" }, { status: 400 });
  }
  
  try {
    const preorderProduct = await getPreorderProduct(shop, productId, variantId || undefined);
    const settings = await getPreorderSettings(shop);
    
    return json({
      enabled: preorderProduct?.enabled || false,
      available: preorderProduct ? preorderProduct.maxQuantity - preorderProduct.currentPreorders : 0,
      estimated_date: preorderProduct?.estimatedDate,
      custom_message: preorderProduct?.customMessage,
      button_text: preorderProduct?.customButtonText || settings?.buttonText || "Pre-order Now",
      settings: {
        button_color: settings?.buttonColor || "#007cba",
        button_text_color: settings?.buttonTextColor || "#ffffff",
        show_estimated_date: settings?.showEstimatedDate || true,
        estimated_date_text: settings?.estimatedDateText || "Estimated delivery:",
      },
    });
  } catch (error) {
    console.error("Preorder status error:", error);
    return json({ error: "Internal server error" }, { status: 500 });
  }
};