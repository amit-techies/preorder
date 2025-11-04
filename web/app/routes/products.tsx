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
  DatePicker,
  BlockStack,
  InlineStack,
  Text,
  EmptyState,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate } from "../shopify.server";
import { 
  getPreorderProducts, 
  createPreorderProduct, 
  updatePreorderProduct,
  deletePreorderProduct 
} from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  
  // Get preorder products from database
  const preorderProducts = await getPreorderProducts(session.shop);
  
  // Get all products from Shopify
  const productsResponse = await admin.rest.resources.Product.all({
    session,
    limit: 250,
  });
  
  return json({
    preorderProducts,
    shopifyProducts: productsResponse.data,
    shop: session.shop,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action");
  
  switch (action) {
    case "create":
      await createPreorderProduct({
        shop: session.shop,
        productId: formData.get("productId") as string,
        variantId: formData.get("variantId") as string || null,
        enabled: formData.get("enabled") === "true",
        estimatedDate: formData.get("estimatedDate") 
          ? new Date(formData.get("estimatedDate") as string)
          : null,
        maxQuantity: parseInt(formData.get("maxQuantity") as string) || 100,
        customButtonText: formData.get("customButtonText") as string || null,
        customMessage: formData.get("customMessage") as string || null,
        currentPreorders: 0,
        partialPaymentOnly: formData.get("partialPaymentOnly") === "true",
      });
      break;
      
    case "update":
      await updatePreorderProduct(
        session.shop,
        formData.get("productId") as string,
        formData.get("variantId") as string || null,
        {
          enabled: formData.get("enabled") === "true",
          estimatedDate: formData.get("estimatedDate") 
            ? new Date(formData.get("estimatedDate") as string)
            : null,
          maxQuantity: parseInt(formData.get("maxQuantity") as string) || 100,
          customButtonText: formData.get("customButtonText") as string || null,
          customMessage: formData.get("customMessage") as string || null,
          partialPaymentOnly: formData.get("partialPaymentOnly") === "true",
        }
      );
      break;
      
    case "delete":
      await deletePreorderProduct(
        session.shop,
        formData.get("productId") as string,
        formData.get("variantId") as string || undefined
      );
      break;
  }
  
  return json({ success: true });
};

export default function Products() {
  const { preorderProducts, shopifyProducts } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  
  const [modalActive, setModalActive] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [formData, setFormData] = useState({
    productId: "",
    variantId: "",
    enabled: true,
    estimatedDate: "",
    maxQuantity: "100",
    customButtonText: "",
    customMessage: "",
    partialPaymentOnly: false,
  });

  const handleModalClose = useCallback(() => {
    setModalActive(false);
    setEditingProduct(null);
    setFormData({
      productId: "",
      variantId: "",
      enabled: true,
      estimatedDate: "",
      maxQuantity: "100",
      customButtonText: "",
      customMessage: "",
      partialPaymentOnly: false,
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
      estimatedDate: product.estimatedDate 
        ? new Date(product.estimatedDate).toISOString().split('T')[0]
        : "",
      maxQuantity: product.maxQuantity.toString(),
      customButtonText: product.customButtonText || "",
      customMessage: product.customMessage || "",
      partialPaymentOnly: product.partialPaymentOnly,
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

  const productOptions = shopifyProducts.map((product: any) => ({
    label: product.title,
    value: product.id.toString(),
  }));

  const tableRows = preorderProducts.map((product) => {
    const shopifyProduct = shopifyProducts.find(
      (p: any) => p.id.toString() === product.productId
    );
    
    return [
      shopifyProduct?.title || "Unknown Product",
      product.variantId || "All Variants",
      <Badge key={product.id} tone={product.enabled ? "success" : "critical"}>
        {product.enabled ? "Enabled" : "Disabled"}
      </Badge>,
      product.currentPreorders.toString(),
      product.maxQuantity.toString(),
      product.estimatedDate 
        ? new Date(product.estimatedDate).toLocaleDateString()
        : "Not set",
      <InlineStack key={product.id} gap="200">
        <Button size="micro" onClick={() => handleEdit(product)}>
          Edit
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

  return (
    <Page
      title="Preorder Products"
      subtitle="Manage which products are available for preorder"
      primaryAction={{
        content: "Add Product",
        onAction: () => setModalActive(true),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            {preorderProducts.length > 0 ? (
              <DataTable
                columnContentTypes={["text", "text", "text", "numeric", "numeric", "text", "text"]}
                headings={[
                  "Product",
                  "Variant",
                  "Status",
                  "Current Orders",
                  "Max Quantity",
                  "Estimated Date",
                  "Actions",
                ]}
                rows={tableRows}
              />
            ) : (
              <EmptyState
                heading="No preorder products configured"
                action={{
                  content: "Add your first product",
                  onAction: () => setModalActive(true),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Start by adding products that customers can preorder.</p>
              </EmptyState>
            )}
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={modalActive}
        onClose={handleModalClose}
        title={editingProduct ? "Edit Preorder Product" : "Add Preorder Product"}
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
              label="Enable preorders for this product"
              checked={formData.enabled}
              onChange={(checked) => setFormData({ ...formData, enabled: checked })}
            />
            
            <TextField
              label="Estimated delivery date"
              type="date"
              value={formData.estimatedDate}
              onChange={(value) => setFormData({ ...formData, estimatedDate: value })}
            />
            
            <TextField
              label="Maximum preorder quantity"
              type="number"
              value={formData.maxQuantity}
              onChange={(value) => setFormData({ ...formData, maxQuantity: value })}
            />
            
            <TextField
              label="Custom button text (optional)"
              value={formData.customButtonText}
              onChange={(value) => setFormData({ ...formData, customButtonText: value })}
              placeholder="Pre-order Now"
            />
            
            <TextField
              label="Custom message (optional)"
              value={formData.customMessage}
              onChange={(value) => setFormData({ ...formData, customMessage: value })}
              multiline={3}
              placeholder="This item is available for preorder..."
            />
            
            <Checkbox
              label="Require partial payment only"
              checked={formData.partialPaymentOnly}
              onChange={(checked) => setFormData({ ...formData, partialPaymentOnly: checked })}
            />
          </FormLayout>
        </Modal.Section>
      </Modal>
    </Page>
  );
}