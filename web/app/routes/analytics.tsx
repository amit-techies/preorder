import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineGrid,
  Badge,
  DataTable,
  Select,
  DatePicker,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate } from "../shopify.server";
import { getPreorderAnalytics, getPreorderOrders } from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);
  
  const dateRange = url.searchParams.get("range") || "30";
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - parseInt(dateRange) * 24 * 60 * 60 * 1000);
  
  const analytics = await getPreorderAnalytics(session.shop);
  const orders = await getPreorderOrders(session.shop, {
    limit: 1000, // Get all orders for analytics
  });
  
  // Calculate additional metrics
  const statusCounts = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const productCounts = orders.reduce((acc, order) => {
    acc[order.productId] = (acc[order.productId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topProducts = Object.entries(productCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([productId, count]) => ({ productId, count }));
  
  // Daily revenue for the last 30 days
  const dailyRevenue = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date(endDate.getTime() - i * 24 * 60 * 60 * 1000);
    const dayStart = new Date(date.setHours(0, 0, 0, 0));
    const dayEnd = new Date(date.setHours(23, 59, 59, 999));
    
    const dayOrders = orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= dayStart && orderDate <= dayEnd;
    });
    
    const revenue = dayOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
    dailyRevenue.push({
      date: dayStart.toISOString().split('T')[0],
      revenue,
      orders: dayOrders.length,
    });
  }
  
  return json({
    analytics,
    statusCounts,
    topProducts,
    dailyRevenue,
    totalOrders: orders.length,
    shop: session.shop,
  });
};

export default function Analytics() {
  const { 
    analytics, 
    statusCounts, 
    topProducts, 
    dailyRevenue, 
    totalOrders 
  } = useLoaderData<typeof loader>();
  
  const [dateRange, setDateRange] = useState("30");

  const dateRangeOptions = [
    { label: "Last 7 days", value: "7" },
    { label: "Last 30 days", value: "30" },
    { label: "Last 90 days", value: "90" },
    { label: "Last 365 days", value: "365" },
  ];

  const kpiCards = [
    {
      title: "Total Preorders",
      value: analytics.totalPreorders.toString(),
      subtitle: "Last 30 days",
    },
    {
      title: "Total Revenue",
      value: `$${analytics.totalRevenue.toFixed(2)}`,
      subtitle: "Last 30 days",
    },
    {
      title: "Conversion Rate",
      value: `${(analytics.conversionRate * 100).toFixed(1)}%`,
      subtitle: "Visitors to preorders",
    },
    {
      title: "Average Order Value",
      value: `$${analytics.averageOrderValue.toFixed(2)}`,
      subtitle: "Per preorder",
    },
  ];

  const statusRows = Object.entries(statusCounts).map(([status, count]) => [
    status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase()),
    count.toString(),
    `${((count / totalOrders) * 100).toFixed(1)}%`,
  ]);

  const productRows = topProducts.map((product, index) => [
    `#${index + 1}`,
    product.productId,
    product.count.toString(),
    `${((product.count / totalOrders) * 100).toFixed(1)}%`,
  ]);

  const revenueRows = dailyRevenue.slice(-7).map((day) => [
    new Date(day.date).toLocaleDateString(),
    day.orders.toString(),
    `$${day.revenue.toFixed(2)}`,
  ]);

  return (
    <Page
      title="Preorder Analytics"
      subtitle="Track your preorder performance and insights"
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Text as="h2" variant="headingLg">
                  Key Performance Indicators
                </Text>
                <Select
                  label="Date range"
                  labelHidden
                  options={dateRangeOptions}
                  value={dateRange}
                  onChange={setDateRange}
                />
              </div>
              
              <InlineGrid columns={{ xs: 1, sm: 2, lg: 4 }} gap="400">
                {kpiCards.map((card, index) => (
                  <Card key={index}>
                    <BlockStack gap="200">
                      <Text as="h3" variant="headingMd">
                        {card.title}
                      </Text>
                      <Text as="p" variant="headingLg">
                        {card.value}
                      </Text>
                      <Text as="p" variant="bodySm" tone="subdued">
                        {card.subtitle}
                      </Text>
                    </BlockStack>
                  </Card>
                ))}
              </InlineGrid>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, lg: 2 }} gap="400">
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Order Status Breakdown
                </Text>
                <DataTable
                  columnContentTypes={["text", "numeric", "text"]}
                  headings={["Status", "Count", "Percentage"]}
                  rows={statusRows}
                />
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Top Preorder Products
                </Text>
                <DataTable
                  columnContentTypes={["text", "text", "numeric", "text"]}
                  headings={["Rank", "Product ID", "Orders", "Share"]}
                  rows={productRows}
                />
              </BlockStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Daily Revenue (Last 7 Days)
              </Text>
              <DataTable
                columnContentTypes={["text", "numeric", "text"]}
                headings={["Date", "Orders", "Revenue"]}
                rows={revenueRows}
              />
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Insights & Recommendations
              </Text>
              <BlockStack gap="300">
                {analytics.conversionRate < 0.1 && (
                  <Badge tone="attention">
                    Low conversion rate - consider improving preorder messaging
                  </Badge>
                )}
                {analytics.averageOrderValue < 50 && (
                  <Badge tone="info">
                    Consider bundling products to increase average order value
                  </Badge>
                )}
                {statusCounts.PENDING > statusCounts.FULFILLED && (
                  <Badge tone="warning">
                    High number of pending orders - review fulfillment process
                  </Badge>
                )}
                <Text as="p" variant="bodyMd" tone="subdued">
                  Based on your preorder data, we recommend focusing on converting 
                  pending orders and optimizing your most popular products for better performance.
                </Text>
              </BlockStack>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}