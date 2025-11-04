import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useSearchParams } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  DataTable,
  Button,
  Badge,
  Filters,
  TextField,
  Select,
  Modal,
  FormLayout,
  BlockStack,
  InlineStack,
  Text,
  EmptyState,
  Pagination,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate } from "../shopify.server";
import { 
  getPreorderOrders, 
  updatePreorderOrder 
} from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);
  
  const filters = {
    status: url.searchParams.get("status") || undefined,
    productId: url.searchParams.get("productId") || undefined,
    customerId: url.searchParams.get("customerId") || undefined,
    limit: parseInt(url.searchParams.get("limit") || "50"),
    offset: parseInt(url.searchParams.get("offset") || "0"),
  };
  
  const orders = await getPreorderOrders(session.shop, filters);
  
  return json({
    orders,
    filters,
    shop: session.shop,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const action = formData.get("action");
  
  if (action === "updateStatus") {
    await updatePreorderOrder(
      session.shop,
      formData.get("orderId") as string,
      {
        status: formData.get("status") as any,
        notes: formData.get("notes") as string || undefined,
      }
    );
  }
  
  return json({ success: true });
};

export default function Orders() {
  const { orders, filters } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [modalActive, setModalActive] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [statusUpdate, setStatusUpdate] = useState({
    status: "",
    notes: "",
  });

  const statusOptions = [
    { label: "All Statuses", value: "" },
    { label: "Pending", value: "PENDING" },
    { label: "Confirmed", value: "CONFIRMED" },
    { label: "Partially Paid", value: "PARTIALLY_PAID" },
    { label: "Fully Paid", value: "FULLY_PAID" },
    { label: "Fulfilled", value: "FULFILLED" },
    { label: "Cancelled", value: "CANCELLED" },
    { label: "Refunded", value: "REFUNDED" },
  ];

  const handleFilterChange = useCallback((key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set("offset", "0"); // Reset pagination
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const handleStatusUpdate = useCallback((order: any) => {
    setSelectedOrder(order);
    setStatusUpdate({
      status: order.status,
      notes: order.notes || "",
    });
    setModalActive(true);
  }, []);

  const handleSubmitStatusUpdate = useCallback(() => {
    if (!selectedOrder) return;
    
    const data = new FormData();
    data.append("action", "updateStatus");
    data.append("orderId", selectedOrder.orderId);
    data.append("status", statusUpdate.status);
    data.append("notes", statusUpdate.notes);
    
    submit(data, { method: "post" });
    setModalActive(false);
    setSelectedOrder(null);
  }, [selectedOrder, statusUpdate, submit]);

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { tone: any; text: string }> = {
      PENDING: { tone: "attention", text: "Pending" },
      CONFIRMED: { tone: "info", text: "Confirmed" },
      PARTIALLY_PAID: { tone: "warning", text: "Partially Paid" },
      FULLY_PAID: { tone: "success", text: "Fully Paid" },
      FULFILLED: { tone: "success", text: "Fulfilled" },
      CANCELLED: { tone: "critical", text: "Cancelled" },
      REFUNDED: { tone: "critical", text: "Refunded" },
    };
    
    const config = statusMap[status] || { tone: "info", text: status };
    return <Badge tone={config.tone}>{config.text}</Badge>;
  };

  const tableRows = orders.map((order) => [
    order.orderId.slice(-8),
    order.customerName || order.customerEmail || "Guest",
    order.product?.productId || "Unknown",
    order.quantity.toString(),
    `$${order.totalAmount.toFixed(2)}`,
    `$${order.paidAmount.toFixed(2)}`,
    getStatusBadge(order.status),
    order.estimatedDate 
      ? new Date(order.estimatedDate).toLocaleDateString()
      : "Not set",
    new Date(order.createdAt).toLocaleDateString(),
    <Button
      key={order.id}
      size="micro"
      onClick={() => handleStatusUpdate(order)}
    >
      Update
    </Button>,
  ]);

  const appliedFilters = [];
  if (filters.status) {
    appliedFilters.push({
      key: "status",
      label: `Status: ${filters.status}`,
      onRemove: () => handleFilterChange("status", ""),
    });
  }

  return (
    <Page
      title="Preorder Orders"
      subtitle={`${orders.length} orders found`}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Filters
                queryValue=""
                filters={[
                  {
                    key: "status",
                    label: "Status",
                    filter: (
                      <Select
                        label="Status"
                        labelHidden
                        options={statusOptions}
                        value={filters.status || ""}
                        onChange={(value) => handleFilterChange("status", value)}
                      />
                    ),
                  },
                ]}
                appliedFilters={appliedFilters}
                onQueryChange={() => {}}
                onQueryClear={() => {}}
                onClearAll={() => {
                  setSearchParams(new URLSearchParams());
                }}
              />
              
              {orders.length > 0 ? (
                <DataTable
                  columnContentTypes={[
                    "text", "text", "text", "numeric", "text", 
                    "text", "text", "text", "text", "text"
                  ]}
                  headings={[
                    "Order ID",
                    "Customer",
                    "Product",
                    "Quantity",
                    "Total",
                    "Paid",
                    "Status",
                    "Est. Date",
                    "Created",
                    "Actions",
                  ]}
                  rows={tableRows}
                />
              ) : (
                <EmptyState
                  heading="No preorders found"
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>No preorders match your current filters.</p>
                </EmptyState>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={modalActive}
        onClose={() => setModalActive(false)}
        title="Update Order Status"
        primaryAction={{
          content: "Update",
          onAction: handleSubmitStatusUpdate,
        }}
        secondaryActions={[
          {
            content: "Cancel",
            onAction: () => setModalActive(false),
          },
        ]}
      >
        <Modal.Section>
          {selectedOrder && (
            <FormLayout>
              <Text as="h3" variant="headingMd">
                Order #{selectedOrder.orderId.slice(-8)}
              </Text>
              
              <Select
                label="Status"
                options={statusOptions.slice(1)} // Remove "All Statuses" option
                value={statusUpdate.status}
                onChange={(value) => setStatusUpdate({ ...statusUpdate, status: value })}
              />
              
              <TextField
                label="Notes"
                value={statusUpdate.notes}
                onChange={(value) => setStatusUpdate({ ...statusUpdate, notes: value })}
                multiline={3}
                placeholder="Add any notes about this status update..."
              />
              
              <BlockStack gap="200">
                <Text as="p" variant="bodyMd">
                  <strong>Customer:</strong> {selectedOrder.customerName || selectedOrder.customerEmail || "Guest"}
                </Text>
                <Text as="p" variant="bodyMd">
                  <strong>Total Amount:</strong> ${selectedOrder.totalAmount.toFixed(2)}
                </Text>
                <Text as="p" variant="bodyMd">
                  <strong>Paid Amount:</strong> ${selectedOrder.paidAmount.toFixed(2)}
                </Text>
              </BlockStack>
            </FormLayout>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
}