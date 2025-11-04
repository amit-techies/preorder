import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Button,
  Text,
  BlockStack,
  InlineGrid,
  Badge,
  DataTable,
  EmptyState,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { getPreorderAnalytics, getRecentPreorders, getBackInStockAnalytics } from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const analytics = await getPreorderAnalytics(session.shop);
  const recentOrders = await getRecentPreorders(session.shop, 10);
  const backInStockAnalytics = await getBackInStockAnalytics(session.shop);
  
  return json({
    analytics,
    recentOrders,
    backInStockAnalytics,
    shop: session.shop,
  });
};

export default function Index() {
  const { analytics, recentOrders, backInStockAnalytics, shop } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const analyticsCards = [
    {
      title: "Total Preorders",
      value: analytics.totalPreorders.toString(),
      trend: "+12%",
    },
    {
      title: "Revenue",
      value: `$${analytics.totalRevenue.toFixed(2)}`,
      trend: "+8%",
    },
    {
      title: "Conversion Rate",
      value: `${(analytics.conversionRate * 100).toFixed(1)}%`,
      trend: "+2.3%",
    },
    {
      title: "Avg Order Value",
      value: `$${analytics.averageOrderValue.toFixed(2)}`,
      trend: "+5%",
    },
    {
      title: "Waitlist Signups",
      value: backInStockAnalytics.totalSignups.toString(),
      trend: "+15%",
    },
    {
      title: "Stock Notifications",
      value: backInStockAnalytics.totalNotifications.toString(),
      trend: "+8%",
    },
  ];

  const tableRows = recentOrders.map((order) => [
    order.id.slice(-8),
    order.customerName || "Guest",
    order.productId,
    `$${order.totalAmount.toFixed(2)}`,
    <Badge key={order.id} tone={order.status === "FULFILLED" ? "success" : "attention"}>
      {order.status}
    </Badge>,
    new Date(order.createdAt).toLocaleDateString(),
  ]);

  return (
    <Page
      title="Preorder Master Dashboard"
      subtitle={`Managing preorders for ${shop}`}
      primaryAction={{
        content: "Settings",
        onAction: () => navigate("/settings"),
      }}
      secondaryActions={[
        {
          content: "Products",
          onAction: () => navigate("/products"),
        },
        {
          content: "Orders",
          onAction: () => navigate("/orders"),
        },
        {
          content: "Back in Stock",
          onAction: () => navigate("/back-in-stock"),
        },
      ]}
    >
      <Layout>
        <Layout.Section>
          <InlineGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="400">
            {analyticsCards.map((card, index) => (
              <Card key={index}>
                <BlockStack gap="200">
                  <Text as="h3" variant="headingMd">
                    {card.title}
                  </Text>
                  <Text as="p" variant="headingLg">
                    {card.value}
                  </Text>
                  <Badge tone="success">{card.trend}</Badge>
                </BlockStack>
              </Card>
            ))}
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Recent Preorders
              </Text>
              {recentOrders.length > 0 ? (
                <DataTable
                  columnContentTypes={["text", "text", "text", "text", "text", "text"]}
                  headings={["Order ID", "Customer", "Product", "Amount", "Status", "Date"]}
                  rows={tableRows}
                />
              ) : (
                <EmptyState
                  heading="No preorders yet"
                  action={{
                    content: "Set up preorders",
                    onAction: () => navigate("/products"),
                  }}
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>Start by enabling preorders on your products.</p>
                </EmptyState>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Quick Actions
              </Text>
              <InlineGrid columns={4} gap="400">
                <Button
                  variant="primary"
                  onClick={() => navigate("/products")}
                >
                  Manage Products
                </Button>
                <Button onClick={() => navigate("/orders")}>
                  View All Orders
                </Button>
                <Button onClick={() => navigate("/back-in-stock")}>
                  Back in Stock
                </Button>
                <Button onClick={() => navigate("/analytics")}>
                  View Analytics
                </Button>
              </InlineGrid>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}