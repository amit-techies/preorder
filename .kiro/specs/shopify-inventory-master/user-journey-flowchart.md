# Shopify Inventory Master App - Complete User Journey Flowchart

## Overview
This document provides a comprehensive visual representation of all possible customer interactions with the Shopify Inventory Master App, covering the three main functionalities: Preorder, Notify Me, and Waitlist Management.

## Complete Customer User Journey

```mermaid
flowchart TD
    %% Entry Points
    Start([Customer starts shopping]) --> Browse[Browse store products]
    Browse --> ProductPage[Visit product page]
    
    %% Initial Stock Check
    ProductPage --> CheckStock{Check inventory status}
    
    %% Path 1: Normal Stock Available
    CheckStock -->|Stock > threshold| NormalStock[Show regular Add to Cart button]
    NormalStock --> RegularPurchase[Complete normal purchase]
    RegularPurchase --> OrderComplete[Order completed successfully]
    
    %% Path 2: Low Stock - Preorder Available
    CheckStock -->|Stock ≤ threshold & > 0| LowStock[Show preorder option with messaging]
    LowStock --> PreorderDecision{Customer interested in preorder?}
    
    PreorderDecision -->|Yes| PreorderForm[Display preorder form]
    PreorderDecision -->|No| ContinueBrowsing[Continue browsing other products]
    
    %% Preorder Process Flow
    PreorderForm --> FillPreorderForm[Customer fills preorder form:<br/>• Select quantity<br/>• Enter contact information<br/>• Choose payment preference<br/>• Review estimated delivery date]
    
    FillPreorderForm --> ValidatePreorder{Validate preorder request}
    
    ValidatePreorder -->|Invalid: Quantity exceeds limit| PreorderError[Show error: Quantity limit exceeded]
    ValidatePreorder -->|Invalid: Product unavailable| PreorderError2[Show error: Product no longer available]
    ValidatePreorder -->|Valid| PaymentOptions{Select payment type}
    
    PaymentOptions -->|Full payment upfront| FullPayment[Process full payment]
    PaymentOptions -->|Partial payment option| PartialPayment[Process partial payment<br/>Pay X% now, rest later]
    
    FullPayment --> PaymentProcessing1[Processing payment...]
    PartialPayment --> PaymentProcessing2[Processing partial payment...]
    
    PaymentProcessing1 --> PaymentSuccess1{Payment successful?}
    PaymentProcessing2 --> PaymentSuccess2{Payment successful?}
    
    PaymentSuccess1 -->|Success| CreatePreorder[Create preorder record in system]
    PaymentSuccess1 -->|Failed| PaymentError1[Show payment error<br/>Try different payment method]
    PaymentSuccess2 -->|Success| CreatePreorder
    PaymentSuccess2 -->|Failed| PaymentError2[Show payment error<br/>Try different payment method]
    
    CreatePreorder --> PreorderConfirmation[Send confirmation email with:<br/>• Order details<br/>• Estimated delivery<br/>• Payment information<br/>• Tracking instructions]
    
    PreorderConfirmation --> PreorderComplete[Preorder completed successfully]
    PreorderComplete --> UpdatePreorderAnalytics[Update preorder analytics<br/>and merchant dashboard]
    
    %% Path 3: Out of Stock - Notify Me/Waitlist
    CheckStock -->|Stock = 0| OutOfStock[Show notify me option with messaging]
    OutOfStock --> NotifyDecision{Customer wants back-in-stock notifications?}
    
    NotifyDecision -->|Yes| WaitlistForm[Display waitlist signup form]
    NotifyDecision -->|No| ContinueBrowsing
    
    %% Waitlist Process Flow
    WaitlistForm --> FillWaitlistForm[Customer fills waitlist form:<br/>• Email address required<br/>• Name optional<br/>• Phone number optional<br/>• Notification preferences]
    
    FillWaitlistForm --> ValidateWaitlist{Validate waitlist signup}
    
    ValidateWaitlist -->|Invalid: Bad email format| WaitlistError[Show error: Invalid email address]
    ValidateWaitlist -->|Invalid: Waitlist full| WaitlistError2[Show error: Waitlist is currently full]
    ValidateWaitlist -->|Invalid: Already subscribed| WaitlistError3[Show message: Already on waitlist]
    ValidateWaitlist -->|Valid| AddToWaitlist[Add customer to waitlist]
    
    AddToWaitlist --> WaitlistConfirmation[Send confirmation email with:<br/>• Waitlist position<br/>• Expected notification timing<br/>• Unsubscribe options<br/>• Privacy information]
    
    WaitlistConfirmation --> WaitlistComplete[Waitlist signup completed]
    WaitlistComplete --> UpdateWaitlistAnalytics[Update waitlist analytics<br/>and merchant dashboard]
    
    %% Error Recovery Flows
    PreorderError --> PreorderForm
    PreorderError2 --> PreorderForm
    PaymentError1 --> PaymentForm[Return to payment form<br/>with error message]
    PaymentError2 --> PaymentForm
    PaymentForm --> PaymentOptions
    
    WaitlistError --> WaitlistForm
    WaitlistError2 --> WaitlistForm
    WaitlistError3 --> WaitlistComplete
    
    %% Continue Shopping Decision Point
    ContinueBrowsing --> Browse
    OrderComplete --> ContinueOrExit{Continue shopping or leave?}
    PreorderComplete --> ContinueOrExit
    WaitlistComplete --> ContinueOrExit
    UpdatePreorderAnalytics --> ContinueOrExit
    UpdateWaitlistAnalytics --> ContinueOrExit
    
    ContinueOrExit -->|Continue shopping| Browse
    ContinueOrExit -->|Leave store| ExitStore([Customer exits store])
    
    %% Post-Purchase Customer Journey - Preorders
    PreorderComplete --> PreorderWaitPeriod[Customer waits for stock arrival]
    PreorderWaitPeriod --> StockArrival{Stock becomes available?}
    
    StockArrival -->|Yes| StockNotificationPreorder[Customer receives:<br/>• Stock arrival notification<br/>• Fulfillment timeline<br/>• Shipping information]
    StockArrival -->|No| ContinueWaitingStock[Continue waiting<br/>Periodic status updates]
    
    ContinueWaitingStock --> StockArrival
    
    StockNotificationPreorder --> FulfillmentReady{Order ready for fulfillment?}
    FulfillmentReady -->|Yes| ProcessShipping[Process and ship order]
    FulfillmentReady -->|No| WaitForFulfillment[Wait for fulfillment processing]
    
    WaitForFulfillment --> FulfillmentReady
    ProcessShipping --> ShippingNotification[Send shipping notification with tracking]
    ShippingNotification --> DeliveryInProgress[Order in transit]
    DeliveryInProgress --> DeliveryComplete[Order delivered successfully]
    
    %% Post-Signup Customer Journey - Waitlist
    WaitlistComplete --> WaitlistWaitPeriod[Customer waits for restock]
    WaitlistWaitPeriod --> RestockEvent{Product gets restocked?}
    
    RestockEvent -->|Yes| BackInStockNotification[Customer receives:<br/>• Back-in-stock notification<br/>• Direct purchase link<br/>• Limited time offer<br/>• Current availability]
    RestockEvent -->|No| ContinueWaitingRestock[Continue waiting<br/>Periodic updates on restock status]
    
    ContinueWaitingRestock --> RestockEvent
    
    BackInStockNotification --> CustomerResponse{Customer response to notification}
    
    CustomerResponse -->|Purchase immediately| QuickPurchase[Complete immediate purchase<br/>Priority access to stock]
    CustomerResponse -->|Save for later| SaveForLater[Add to saved items<br/>Remove from active waitlist]
    CustomerResponse -->|Not interested anymore| NotificationIgnored[Ignore notification<br/>Remain on waitlist]
    CustomerResponse -->|Unsubscribe| UnsubscribeProcess[Unsubscribe from notifications<br/>Remove from waitlist]
    
    QuickPurchase --> OrderComplete
    SaveForLater --> ContinueOrExit
    NotificationIgnored --> WaitlistWaitPeriod
    
    %% Customer Account Integration
    OrderComplete --> AccountIntegration[Update customer account with:<br/>• Purchase history<br/>• Preferences<br/>• Loyalty points<br/>• Recommendations]
    PreorderComplete --> AccountIntegration
    DeliveryComplete --> AccountIntegration
    
    AccountIntegration --> CustomerProfile[Enhanced customer profile<br/>for future personalization]
    
    %% Customer Support Integration
    PreorderError --> SupportNeeded{Customer needs help?}
    PaymentError1 --> SupportNeeded
    PaymentError2 --> SupportNeeded
    WaitlistError --> SupportNeeded
    WaitlistError2 --> SupportNeeded
    
    SupportNeeded -->|Yes| ContactSupport[Contact customer support via:<br/>• Live chat<br/>• Email<br/>• Phone<br/>• Help center]
    SupportNeeded -->|No| RetryProcess[Retry the process]
    
    ContactSupport --> SupportResolution[Support team resolves:<br/>• Technical issues<br/>• Payment problems<br/>• Account questions<br/>• Process guidance]
    
    SupportResolution --> RetryProcess
    RetryProcess --> PreorderForm
    
    %% Device-Specific Experience
    ProductPage --> DeviceOptimization{Optimize for device}
    DeviceOptimization -->|Mobile device| MobileExperience[Mobile-optimized interface:<br/>• Touch-friendly buttons<br/>• Simplified forms<br/>• Swipe navigation<br/>• Mobile payments]
    DeviceOptimization -->|Desktop/Tablet| DesktopExperience[Desktop interface:<br/>• Detailed product info<br/>• Advanced filtering<br/>• Multiple payment options<br/>• Enhanced visuals]
    
    MobileExperience --> CheckStock
    DesktopExperience --> CheckStock
    
    %% Accessibility Features
    CheckStock --> AccessibilityCheck{Accessibility needs?}
    AccessibilityCheck -->|Screen reader| ScreenReaderOptimized[Screen reader optimized:<br/>• Alt text for images<br/>• Keyboard navigation<br/>• ARIA labels<br/>• Voice announcements]
    AccessibilityCheck -->|High contrast| HighContrastMode[High contrast mode:<br/>• Enhanced visibility<br/>• Clear color distinctions<br/>• Larger text options<br/>• Focus indicators]
    AccessibilityCheck -->|Standard| StandardInterface[Standard interface]
    
    ScreenReaderOptimized --> NormalStock
    HighContrastMode --> NormalStock
    StandardInterface --> NormalStock
    
    %% Analytics and Tracking Points
    ProductPage --> TrackPageView[Track: Product page view]
    PreorderForm --> TrackPreorderStart[Track: Preorder process started]
    CreatePreorder --> TrackPreorderComplete[Track: Preorder completed]
    WaitlistForm --> TrackWaitlistStart[Track: Waitlist signup started]
    AddToWaitlist --> TrackWaitlistComplete[Track: Waitlist signup completed]
    BackInStockNotification --> TrackNotificationSent[Track: Notification sent]
    QuickPurchase --> TrackConversion[Track: Waitlist to purchase conversion]
    
    %% Styling for different flow types
    style Start fill:#e1f5fe,stroke:#01579b,stroke-width:3px
    style ExitStore fill:#ffebee,stroke:#c62828,stroke-width:3px
    style OrderComplete fill:#e8f5e8,stroke:#2e7d32,stroke-width:3px
    style PreorderComplete fill:#fff3e0,stroke:#ef6c00,stroke-width:3px
    style WaitlistComplete fill:#f3e5f5,stroke:#7b1fa2,stroke-width:3px
    style DeliveryComplete fill:#e8f5e8,stroke:#2e7d32,stroke-width:3px
    
    style PreorderError fill:#ffebee,stroke:#c62828,stroke-width:2px
    style PreorderError2 fill:#ffebee,stroke:#c62828,stroke-width:2px
    style PaymentError1 fill:#ffebee,stroke:#c62828,stroke-width:2px
    style PaymentError2 fill:#ffebee,stroke:#c62828,stroke-width:2px
    style WaitlistError fill:#ffebee,stroke:#c62828,stroke-width:2px
    style WaitlistError2 fill:#ffebee,stroke:#c62828,stroke-width:2px
    style WaitlistError3 fill:#fff3e0,stroke:#ef6c00,stroke-width:2px
    
    style NormalStock fill:#e8f5e8,stroke:#2e7d32,stroke-width:2px
    style LowStock fill:#fff3e0,stroke:#ef6c00,stroke-width:2px
    style OutOfStock fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
```

## Key User Journey Insights

### 1. **Three Primary Paths**
- **Normal Purchase**: Direct checkout when stock is available
- **Preorder Journey**: Advanced purchase with payment options when stock is low
- **Waitlist Journey**: Notification signup when out of stock

### 2. **Decision Points**
- **Inventory Status**: Determines which option is presented
- **Customer Interest**: Whether they engage with preorder/waitlist options
- **Payment Preference**: Full vs partial payment for preorders
- **Device Type**: Mobile vs desktop experience optimization

### 3. **Error Recovery**
- Multiple error handling paths with clear recovery options
- Customer support integration at critical failure points
- Retry mechanisms for technical issues

### 4. **Post-Action Journeys**
- **Preorder**: Stock arrival → fulfillment → delivery
- **Waitlist**: Restock → notification → purchase opportunity
- **Account Integration**: All actions update customer profiles

### 5. **Accessibility & Device Optimization**
- Mobile-first responsive design
- Screen reader and high contrast support
- Touch-friendly interfaces for mobile users

### 6. **Analytics Integration**
- Comprehensive tracking at each decision point
- Conversion funnel analysis capabilities
- Customer behavior insights for optimization

This comprehensive user journey ensures that every possible customer interaction is accounted for, providing a seamless experience regardless of inventory status or customer preferences.