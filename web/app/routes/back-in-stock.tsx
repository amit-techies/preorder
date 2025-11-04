import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  DataTable,
  Button,
  Badge,
  Modal,
  FormLayout,
  TextField,
  Checkbox,
  Select,
  BlockStack,
  InlineStack,
  Text,
  EmptyState,
  Tabs,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate } from "../shopify.server";
import { 
  getBackInStockProducts, 
  createBackInStockProduct, 
  updateBackInStockProduct,
  deleteBackInStockProduct,
  getWaitlistEntries,
  notifyWaitlist
} from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const url = new URL(request.url);
  const tab = url.searchParams.get("tab") || "products";
  
  // Get back in stock products from database
  const backInStockProducts = await getBackInStockProducts(session.shop);
  
  // Get waitlist entries
  const waitlistEntries = await getWaitlistEntries(session.shop, {
    limit: 100,
  });
  
  // Get all products from Shopify
  const productsResponse = await admin.rest.resources.Product.all({
    session,
    limit: 250,
  });
  
  return json({
    backInStockProducts,
    waitlistEntries,
    shopifyProducts: productsResponse.data,
    shop: session.shop,
    currentTab: tab,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action");
  
  switch (action) {
    case "create":
      await createBackInStockProduct({
        shop: session.shop,
        productId: formData.get("productId") as string,
        variantId: formData.get("variantId") as string || null,
        enabled: formData.get("enabled") === "true",
        maxWaitlistSize: parseInt(formData.get("maxWaitlistSize") as string) || 1000,
        notifyThreshold: parseInt(formData.get("notifyThreshold") as string) || 1,
        customButtonText: formData.get("customButtonText") as string || null,
        customMessage: formData.get("customMessage") as string || null,
        currentWaitlist: 0,
      });
      break;
      
    case "update":
      await updateBackInStockProduct(
        session.shop,
        formData.get("productId") as string,
        formData.get("variantId") as string || null,
        {
          enabled: formData.get("enabled") === "true",
          maxWaitlistSize: parseInt(formData.get("maxWaitlistSize") as string) || 1000,
          notifyThreshold: parseInt(formData.get("notifyThreshold") as string) || 1,
          customButtonText: formData.get("customButtonText") as string || null,
          customMessage: formData.get("customMessage") as string || null,
        }
      );
      break;
      
    case "delete":
      await deleteBackInStockProduct(
        session.shop,
        formData.get("productId") as string,
        formData.get("variantId") as string || undefined
      );
      break;
      
    case "notify":
      const notifiedCount = await notifyWaitlist(
        session.shop,
        formData.get("productId") as string,
        formData.get("variantId") as string || undefined
      );
      return json({ success: true, notifiedCount });
  }
  
  return json({ success: true });
};

export default function BackInStock() {
  const { 
    backInStockProducts, 
    waitlistEntries, 
    shopifyProducts, 
    currentTab 
  } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  
  const [modalActive, setModalActive] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedTab, setSelectedTab] = useState(currentTab === "waitlist" ? 1 : 0);
  const [formData, setFormData] = useState({
    productId: "",
    variantId: "",
    enabled: true,
    maxWaitlistSize: "1000",
    notifyThreshold: "1",
    customButtonText: "",
    customMessage: "",
  });

  const tabs = [
    {
      id: "products",
      content: "Products",
      accessibilityLabel: "Back in stock products",
    },
    {
      id: "waitlist",
      content: "Waitlist",
      accessibilityLabel: "Customer waitlist",
    },
  ];

  const handleModalClose = useCallback(() => {
    setModalActive(false);
    setEditingProduct(null);
    setFormData({
      productId: "",
      variantId: "",
      enabled: true,
      maxWaitlistSize: "1000",
      notifyThreshold: "1",
      customButtonText: "",
      customMessage: "",
    });
  }, []);

  const handleSubmit = useCallback(() => {
    const data = new FormData();
    data.append("action", editingProduct ? "update" : "create");
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value.toString());
    });
    
    submit(data, { method: "post" });
    handleModalClose();
  }, [formData, editingProduct, submit, handleModalClose]);

  const handleEdit = useCallback((product: any) => {
    setEditingProduct(product);
    setFormData({
      productId: product.productId,
      variantId: product.variantId || "",
      enabled: product.enabled,
      maxWaitlistSize: product.maxWaitlistSize.toString(),
      notifyThreshold: product.notifyThreshold.toString(),
      customButtonText: product.customButtonText || "",
      customMessage: product.customMessage || "",
    });
    setModalActive(true);
  }, []);

  const handleDelete = useCallback((product: any) => {
    const data = new FormData();
    data.append("action", "delete");
    data.append("productId", product.productId);
    if (product.variantId) {
      data.append("variantId", product.variantId);
    }
    submit(data, { method: "post" });
  }, [submit]);

  const handleNotify = useCallback((product: any) => {
    const data = new FormData();
    data.append("action", "notify");
    data.append("productId", product.productId);
    if (product.variantId) {
      data.append("variantId", product.variantId);
    }
    submit(data, { method: "post" });
  }, [submit]);

  const productOptions = shopifyProducts.map((product: any) => ({
    label: product.title,
    value: product.id.toString(),
  }));

  const productsTableRows = backInStockProducts.map((product) => {
    const shopifyProduct = shopifyProducts.find(
      (p: any) => p.id.toString() === product.productId
    );
    
    return [
      shopifyProduct?.title || "Unknown Product",
      product.variantId || "All Variants",
      <Badge key={product.id} tone={product.enabled ? "success" : "critical"}>
        {product.enabled ? "Enabled" : "Disabled"}
      </Badge>,
      product.currentWaitlist.toString(),
      product.maxWaitlistSize.toString(),
      product.notifyThreshold.toString(),
      <InlineStack key={product.id} gap="200">
        <Button size="micro" onClick={() => handleEdit(product)}>
          Edit
        </Button>
        <Button 
          size="micro" 
          tone="success"
          onClick={() => handleNotify(product)}
          disabled={product.currentWaitlist === 0}
        >
          Notify ({product.currentWaitlist})
        </Button>
        <Button 
          size="micro" 
          tone="critical" 
          onClick={() => handleDelete(product)}
        >
          Delete
        </Button>
      </InlineStack>,
    ];
  });

  const waitlistTableRows = waitlistEntries.map((entry) => {
    const shopifyProduct = shopifyProducts.find(
      (p: any) => p.id.toString() === entry.productId
    );
    
    return [
      entry.customerEmail,
      entry.customerName || "Not provided",
      shopifyProduct?.title || "Unknown Product",
      entry.variantId || "All Variants",
      <Badge key={entry.id} tone={
        entry.status === "ACTIVE" ? "info" : 
        entry.status === "NOTIFIED" ? "success" : 
        entry.status === "CONVERTED" ? "success" : "attention"
      }>
        {entry.status}
      </Badge>,
      new Date(entry.joinedAt).toLocaleDateString(),
      entry.notifiedAt ? new Date(entry.notifiedAt).toLocaleDateString() : "Not notified",
    ];
  });

  return (
    <Page
      title="Back in Stock Notifications"
      subtitle="Manage customer waitlists and notifications"
      primaryAction={{
        content: "Add Product",
        onAction: () => setModalActive(true),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <Tabs tabs={tabs} selected={selectedTab} onSelect={setSelectedTab}>
              {selectedTab === 0 && (
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Back in Stock Products
                  </Text>
                  {backInStockProducts.length > 0 ? (
                    <DataTable
                      columnContentTypes={["text", "text", "text", "numeric", "numeric", "numeric", "text"]}
                      headings={[
                        "Product",
                        "Variant",
                        "Status",
                        "Waitlist Count",
                        "Max Waitlist",
                        "Notify Threshold",
                        "Actions",
                      ]}
                      rows={productsTableRows}
                    />
                  ) : (
                    <EmptyState
                      heading="No back in stock products configured"
                      action={{
                        content: "Add your first product",
                        onAction: () => setModalActive(true),
                      }}
                      image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                    >
                      <p>Start by adding products for back in stock notifications.</p>
                    </EmptyState>
                  )}
                </BlockStack>
              )}
              
              {selectedTab === 1 && (
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Customer Waitlist ({waitlistEntries.length})
                  </Text>
                  {waitlistEntries.length > 0 ? (
                    <DataTable
                      columnContentTypes={["text", "text", "text", "text", "text", "text", "text"]}
                      headings={[
                        "Email",
                        "Name",
                        "Product",
                        "Variant",
                        "Status",
                        "Joined",
                        "Notified",
                      ]}
                      rows={waitlistTableRows}
                    />
                  ) : (
                    <EmptyState
                      heading="No customers on waitlist"
                      image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                    >
                      <p>Customers will appear here when they sign up for back in stock notifications.</p>
                    </EmptyState>
                  )}
                </BlockStack>
              )}
            </Tabs>
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={modalActive}
        onClose={handleModalClose}
        title={editingProduct ? "Edit Back in Stock Product" : "Add Back in Stock Product"}
        primaryAction={{
          content: editingProduct ? "Update" : "Add",
          onAction: handleSubmit,
          loading: navigation.state === "submitting",
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: handleModalClose,
          },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <Select
              label="Product"
              options={[{ label: "Select a product", value: "" }, ...productOptions]}
              value={formData.productId}
              onChange={(value) => setFormData({ ...formData, productId: value })}
              disabled={!!editingProduct}
            />
            
            <TextField
              label="Variant ID (optional)"
              value={formData.variantId}
              onChange={(value) => setFormData({ ...formData, variantId: value })}
              helpText="Leave empty to apply to all variants"
              disabled={!!editingProduct}
            />
            
            <Checkbox
              label="Enable back in stock notifications for this product"
              checked={formData.enabled}
              onChange={(checked) => setFormData({ ...formData, enabled: checked })}
            />
            
            <TextField
              label="Maximum waitlist size"
              type="number"
              value={formData.maxWaitlistSize}
              onChange={(value) => setFormData({ ...formData, maxWaitlistSize: value })}
              helpText="Maximum number of customers that can join the waitlist"
            />
            
            <TextField
              label="Notification threshold"
              type="number"
              value={formData.notifyThreshold}
              onChange={(value) => setFormData({ ...formData, notifyThreshold: value })}
              helpText="Minimum stock level to trigger notifications"
            />
            
            <TextField
              label="Custom button text (optional)"
              value={formData.customButtonText}
              onChange={(value) => setFormData({ ...formData, customButtonText: value })}
              placeholder="Notify When Available"
            />
            
            <TextField
              label="Custom message (optional)"
              value={formData.customMessage}
              onChange={(value) => setFormData({ ...formData, customMessage: value })}
              multiline={3}
              placeholder="Get notified when this item is back in stock..."
            />
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Page>
  );
}