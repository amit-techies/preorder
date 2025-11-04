import type { LoaderFunctionArgs, ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  Checkbox,
  Button,
  ColorPicker,
  RangeSlider,
  Select,
  BlockStack,
  Text,
  Divider,
  Banner,
} from "@shopify/polaris";
import { useState, useCallback } from "react";
import { authenticate } from "../shopify.server";
import { 
  getPreorderSettings, 
  createOrUpdatePreorderSettings,
  getBackInStockSettings,
  createOrUpdateBackInStockSettings
} from "../models/preorder.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  
  const settings = await getPreorderSettings(session.shop);
  const backInStockSettings = await getBackInStockSettings(session.shop);
  
  return json({
    settings: {
      ...(settings || {
        enabled: true,
        buttonText: "Pre-order Now",
        buttonColor: "#007cba",
        buttonTextColor: "#ffffff",
        showEstimatedDate: true,
        estimatedDateText: "Estimated delivery:",
        allowPartialPayment: false,
        partialPaymentPercent: 50,
        emailNotifications: true,
        inventoryThreshold: 0,
        maxPreorderQuantity: 100,
      }),
      ...(backInStockSettings || {
        backInStockEnabled: false,
        backInStockButtonText: "Notify When Available",
        showWaitlistCount: true,
        collectPhoneNumbers: false,
        maxWaitlistSize: 1000,
      }),
    },
    shop: session.shop,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  
  const preorderSettings = {
    enabled: formData.get("enabled") === "true",
    buttonText: formData.get("buttonText") as string,
    buttonColor: formData.get("buttonColor") as string,
    buttonTextColor: formData.get("buttonTextColor") as string,
    showEstimatedDate: formData.get("showEstimatedDate") === "true",
    estimatedDateText: formData.get("estimatedDateText") as string,
    allowPartialPayment: formData.get("allowPartialPayment") === "true",
    partialPaymentPercent: parseInt(formData.get("partialPaymentPercent") as string),
    emailNotifications: formData.get("emailNotifications") === "true",
    inventoryThreshold: parseInt(formData.get("inventoryThreshold") as string),
    maxPreorderQuantity: parseInt(formData.get("maxPreorderQuantity") as string),
  };
  
  const backInStockSettings = {
    enabled: formData.get("backInStockEnabled") === "true",
    buttonText: formData.get("backInStockButtonText") as string || "Notify When Available",
    showWaitlistCount: formData.get("showWaitlistCount") === "true",
    collectPhoneNumbers: formData.get("collectPhoneNumbers") === "true",
    maxWaitlistSize: parseInt(formData.get("maxWaitlistSize") as string) || 1000,
  };
  
  await Promise.all([
    createOrUpdatePreorderSettings(session.shop, preorderSettings),
    createOrUpdateBackInStockSettings(session.shop, backInStockSettings),
  ]);
  
  return json({ success: true });
};

export default function Settings() {
  const { settings } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  
  const [formData, setFormData] = useState(settings);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showTextColorPicker, setShowTextColorPicker] = useState(false);

  const handleSubmit = useCallback(() => {
    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value.toString());
    });
    submit(data, { method: "post" });
  }, [formData, submit]);

  const handleFieldChange = useCallback((field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  return (
    <Page
      title="Preorder Settings"
      subtitle="Configure your preorder functionality and appearance"
      primaryAction={{
        content: "Save Settings",
        onAction: handleSubmit,
        loading: navigation.state === "submitting",
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                General Settings
              </Text>
              
              <FormLayout>
                <Checkbox
                  label="Enable preorder functionality"
                  checked={formData.enabled}
                  onChange={(checked) => handleFieldChange("enabled", checked)}
                  helpText="Turn on/off preorder functionality across your store"
                />
                
                <TextField
                  label="Default button text"
                  value={formData.buttonText}
                  onChange={(value) => handleFieldChange("buttonText", value)}
                  helpText="Text displayed on preorder buttons"
                />
                
                <RangeSlider
                  label={`Inventory threshold: ${formData.inventoryThreshold}`}
                  value={formData.inventoryThreshold}
                  onChange={(value) => handleFieldChange("inventoryThreshold", value)}
                  min={0}
                  max={50}
                  helpText="Show preorder when inventory falls below this number"
                />
                
                <RangeSlider
                  label={`Max preorder quantity: ${formData.maxPreorderQuantity}`}
                  value={formData.maxPreorderQuantity}
                  onChange={(value) => handleFieldChange("maxPreorderQuantity", value)}
                  min={1}
                  max={1000}
                  helpText="Maximum quantity customers can preorder"
                />
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Appearance Settings
              </Text>
              
              <FormLayout>
                <div>
                  <Text as="p" variant="bodyMd">
                    Button background color
                  </Text>
                  <div style={{ marginTop: "8px" }}>
                    <Button
                      onClick={() => setShowColorPicker(!showColorPicker)}
                      style={{ backgroundColor: formData.buttonColor, color: formData.buttonTextColor }}
                    >
                      {formData.buttonColor}
                    </Button>
                  </div>
                  {showColorPicker && (
                    <div style={{ marginTop: "8px" }}>
                      <ColorPicker
                        color={{ hex: formData.buttonColor }}
                        onChange={(color) => handleFieldChange("buttonColor", color.hex)}
                      />
                    </div>
                  )}
                </div>
                
                <div>
                  <Text as="p" variant="bodyMd">
                    Button text color
                  </Text>
                  <div style={{ marginTop: "8px" }}>
                    <Button
                      onClick={() => setShowTextColorPicker(!showTextColorPicker)}
                      style={{ backgroundColor: formData.buttonTextColor, color: formData.buttonColor }}
                    >
                      {formData.buttonTextColor}
                    </Button>
                  </div>
                  {showTextColorPicker && (
                    <div style={{ marginTop: "8px" }}>
                      <ColorPicker
                        color={{ hex: formData.buttonTextColor }}
                        onChange={(color) => handleFieldChange("buttonTextColor", color.hex)}
                      />
                    </div>
                  )}
                </div>
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Delivery Information
              </Text>
              
              <FormLayout>
                <Checkbox
                  label="Show estimated delivery date"
                  checked={formData.showEstimatedDate}
                  onChange={(checked) => handleFieldChange("showEstimatedDate", checked)}
                />
                
                {formData.showEstimatedDate && (
                  <TextField
                    label="Estimated date label text"
                    value={formData.estimatedDateText}
                    onChange={(value) => handleFieldChange("estimatedDateText", value)}
                    helpText="Text shown before the estimated delivery date"
                  />
                )}
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Payment Settings
              </Text>
              
              <FormLayout>
                <Checkbox
                  label="Allow partial payments"
                  checked={formData.allowPartialPayment}
                  onChange={(checked) => handleFieldChange("allowPartialPayment", checked)}
                  helpText="Let customers pay a percentage upfront and the rest later"
                />
                
                {formData.allowPartialPayment && (
                  <RangeSlider
                    label={`Partial payment percentage: ${formData.partialPaymentPercent}%`}
                    value={formData.partialPaymentPercent}
                    onChange={(value) => handleFieldChange("partialPaymentPercent", value)}
                    min={10}
                    max={90}
                    step={5}
                    helpText="Percentage customers must pay upfront"
                  />
                )}
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Notifications
              </Text>
              
              <FormLayout>
                <Checkbox
                  label="Send email notifications"
                  checked={formData.emailNotifications}
                  onChange={(checked) => handleFieldChange("emailNotifications", checked)}
                  helpText="Automatically send emails for preorder updates"
                />
              </FormLayout>
              
              {formData.emailNotifications && (
                <Banner tone="info">
                  <p>
                    Email notifications will be sent for preorder confirmations, 
                    payment reminders, and delivery updates.
                  </p>
                </Banner>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingLg">
                Back in Stock Settings
              </Text>
              
              <FormLayout>
                <Checkbox
                  label="Enable back in stock notifications"
                  checked={formData.backInStockEnabled || false}
                  onChange={(checked) => handleFieldChange("backInStockEnabled", checked)}
                  helpText="Allow customers to sign up for back in stock notifications"
                />
                
                {formData.backInStockEnabled && (
                  <>
                    <TextField
                      label="Back in stock button text"
                      value={formData.backInStockButtonText || "Notify When Available"}
                      onChange={(value) => handleFieldChange("backInStockButtonText", value)}
                      helpText="Text displayed on back in stock buttons"
                    />
                    
                    <Checkbox
                      label="Show waitlist count"
                      checked={formData.showWaitlistCount || false}
                      onChange={(checked) => handleFieldChange("showWaitlistCount", checked)}
                      helpText="Display how many people are waiting for the product"
                    />
                    
                    <Checkbox
                      label="Collect phone numbers"
                      checked={formData.collectPhoneNumbers || false}
                      onChange={(checked) => handleFieldChange("collectPhoneNumbers", checked)}
                      helpText="Ask customers for phone numbers (for SMS notifications)"
                    />
                    
                    <RangeSlider
                      label={`Max waitlist size: ${formData.maxWaitlistSize || 1000}`}
                      value={formData.maxWaitlistSize || 1000}
                      onChange={(value) => handleFieldChange("maxWaitlistSize", value)}
                      min={10}
                      max={5000}
                      step={10}
                      helpText="Maximum number of customers that can join waitlists"
                    />
                  </>
                )}
              </FormLayout>
              
              {formData.backInStockEnabled && (
                <Banner tone="info">
                  <p>
                    Back in stock notifications will be automatically sent when 
                    inventory becomes available for waitlisted products.
                  </p>
                </Banner>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}