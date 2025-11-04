# Shopify Inventory Master App - Design Document

## Overview

The Shopify Inventory Master App is designed as a comprehensive inventory management solution with three core modules: Preorder Management, Back-in-Stock Notifications, and Waitlist Management. The system follows a modular architecture with clear separation of concerns, enabling scalable and maintainable code.

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Shopify Ecosystem"
        Store[Shopify Store]
        Admin[Shopify Admin API]
        Webhooks[Shopify Webhooks]
        Theme[Shopify Theme]
    end
    
    subgraph "Inventory Master App"
        subgraph "Frontend Layer"
            Dashboard[Merchant Dashboard]
            ThemeExt[Theme Extensions]
        end
        
        subgraph "API Layer"
            PreorderAPI[Preorder API]
            NotifyAPI[Notify Me API]
            WaitlistAPI[Waitlist API]
            WebhookHandler[Webhook Handler]
        end
        
        subgraph "Business Logic Layer"
            PreorderService[Preorder Service]
            NotificationService[Notification Service]
            WaitlistService[Waitlist Service]
            AnalyticsService[Analytics Service]
        end
        
        subgraph "Data Layer"
            Database[(Database)]
            Cache[(Redis Cache)]
        end
    end
    
    subgraph "External Services"
        EmailService[Email Service]
        SMSService[SMS Service]
        Analytics[Analytics Platform]
    end
    
    Store --> ThemeExt
    Admin --> Dashboard
    Webhooks --> WebhookHandler
    
    Dashboard --> PreorderAPI
    Dashboard --> NotifyAPI
    Dashboard --> WaitlistAPI
    
    ThemeExt --> PreorderAPI
    ThemeExt --> NotifyAPI
    
    PreorderAPI --> PreorderService
    NotifyAPI --> NotificationService
    WaitlistAPI --> WaitlistService
    
    PreorderService --> Database
    NotificationService --> Database
    WaitlistService --> Database
    AnalyticsService --> Database
    
    NotificationService --> EmailService
    NotificationService --> SMSService
    AnalyticsService --> Analytics
    
    Database --> Cache
```

### Component Architecture

```mermaid
graph LR
    subgraph "Core Modules"
        A[Preorder Module]
        B[Notify Me Module]
        C[Waitlist Module]
    end
    
    subgraph "Shared Services"
        D[Authentication Service]
        E[Notification Service]
        F[Analytics Service]
        G[Settings Service]
    end
    
    subgraph "Data Models"
        H[Product Models]
        I[Customer Models]
        J[Order Models]
        K[Notification Models]
    end
    
    A --> D
    A --> E
    A --> F
    A --> H
    A --> J
    
    B --> D
    B --> E
    B --> F
    B --> H
    B --> I
    
    C --> D
    C --> E
    C --> F
    C --> H
    C --> I
    
    D --> G
    E --> K
    F --> K
```

## Components and Interfaces

### 1. Preorder Module

**Purpose**: Manages advance product purchases when inventory is low

**Key Components**:
- `PreorderController`: Handles HTTP requests for preorder operations
- `PreorderService`: Business logic for preorder management
- `PreorderRepository`: Data access layer for preorder entities
- `PreorderValidator`: Input validation and business rules

**Interfaces**:
```typescript
interface PreorderService {
  createPreorder(data: CreatePreorderRequest): Promise<PreorderResponse>
  updatePreorderStatus(id: string, status: PreorderStatus): Promise<void>
  getPreordersByProduct(productId: string): Promise<Preorder[]>
  calculatePreorderMetrics(shop: string): Promise<PreorderMetrics>
}

interface PreorderRepository {
  save(preorder: Preorder): Promise<Preorder>
  findById(id: string): Promise<Preorder | null>
  findByShop(shop: string, filters?: PreorderFilters): Promise<Preorder[]>
  updateStatus(id: string, status: PreorderStatus): Promise<void>
}
```

### 2. Notify Me Module

**Purpose**: Manages customer notifications for stock availability

**Key Components**:
- `NotificationController`: Handles notification signup and management
- `NotificationService`: Orchestrates notification workflows
- `EmailService`: Email delivery and templating
- `SMSService`: SMS notification delivery

**Interfaces**:
```typescript
interface NotificationService {
  addToWaitlist(data: WaitlistSignupRequest): Promise<WaitlistEntry>
  sendStockNotifications(productId: string, variantId?: string): Promise<NotificationBatch>
  getNotificationHistory(shop: string): Promise<NotificationHistory[]>
  unsubscribeCustomer(email: string, productId: string): Promise<void>
}

interface EmailService {
  sendStockAvailableEmail(recipient: string, product: Product): Promise<EmailResult>
  sendPreorderConfirmation(recipient: string, order: PreorderOrder): Promise<EmailResult>
  sendBulkNotifications(batch: NotificationBatch): Promise<EmailBatchResult>
}
```

### 3. Waitlist Module

**Purpose**: Manages customer queues and waitlist analytics

**Key Components**:
- `WaitlistController`: HTTP interface for waitlist operations
- `WaitlistService`: Business logic for waitlist management
- `WaitlistAnalytics`: Analytics and reporting for waitlists
- `WaitlistRepository`: Data persistence for waitlist entities

**Interfaces**:
```typescript
interface WaitlistService {
  addCustomerToWaitlist(data: WaitlistEntry): Promise<WaitlistEntry>
  getWaitlistByProduct(productId: string): Promise<WaitlistEntry[]>
  processWaitlistNotifications(productId: string): Promise<NotificationResult>
  getWaitlistMetrics(shop: string): Promise<WaitlistMetrics>
}

interface WaitlistAnalytics {
  calculateConversionRates(shop: string, dateRange: DateRange): Promise<ConversionMetrics>
  getTopWaitlistedProducts(shop: string): Promise<ProductMetrics[]>
  generateWaitlistReport(shop: string, filters: ReportFilters): Promise<WaitlistReport>
}
```

### 4. Merchant Dashboard

**Purpose**: Unified interface for merchants to manage all app functionality

**Key Components**:
- `DashboardController`: Main dashboard interface
- `AnalyticsController`: Analytics and reporting endpoints
- `SettingsController`: Configuration management
- `ProductController`: Product-specific settings

**Dashboard Features**:
- Real-time metrics and KPIs
- Unified order and waitlist management
- Bulk operations for product configuration
- Advanced filtering and search
- Data export capabilities

## Data Models

### Core Entities

```typescript
// Preorder Models
interface PreorderSettings {
  id: string
  shop: string
  enabled: boolean
  buttonText: string
  buttonColor: string
  inventoryThreshold: number
  maxPreorderQuantity: number
  allowPartialPayment: boolean
  partialPaymentPercent: number
}

interface PreorderProduct {
  id: string
  shop: string
  productId: string
  variantId?: string
  enabled: boolean
  estimatedDate?: Date
  maxQuantity: number
  currentPreorders: number
}

interface PreorderOrder {
  id: string
  shop: string
  orderId: string
  customerId?: string
  productId: string
  variantId?: string
  quantity: number
  totalAmount: number
  paidAmount: number
  status: PreorderStatus
  estimatedDate?: Date
}

// Notification Models
interface BackInStockSettings {
  id: string
  shop: string
  enabled: boolean
  buttonText: string
  buttonColor: string
  showWaitlistCount: boolean
  maxWaitlistSize: number
  collectPhoneNumbers: boolean
}

interface WaitlistEntry {
  id: string
  shop: string
  productId: string
  variantId?: string
  customerEmail: string
  customerName?: string
  customerPhone?: string
  status: WaitlistStatus
  joinedAt: Date
  notifiedAt?: Date
}

interface NotificationBatch {
  id: string
  shop: string
  productId: string
  variantId?: string
  batchId: string
  recipientCount: number
  sentAt: Date
  deliveryRate: number
}

// Analytics Models
interface AnalyticsMetrics {
  totalPreorders: number
  totalRevenue: number
  conversionRate: number
  averageOrderValue: number
  waitlistSignups: number
  notificationsSent: number
  waitlistConversionRate: number
}
```

## Error Handling

### Error Classification

1. **Validation Errors**: Input validation failures
2. **Business Logic Errors**: Rule violations (e.g., exceeding limits)
3. **Integration Errors**: Shopify API failures
4. **System Errors**: Database, network, or service failures

### Error Response Format

```typescript
interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: any
    timestamp: string
  }
}

// Example Error Codes
enum ErrorCodes {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  PREORDER_LIMIT_EXCEEDED = 'PREORDER_LIMIT_EXCEEDED',
  WAITLIST_FULL = 'WAITLIST_FULL',
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  SHOPIFY_API_ERROR = 'SHOPIFY_API_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR'
}
```

### Error Handling Strategy

1. **Graceful Degradation**: App continues to function with reduced features
2. **Retry Logic**: Automatic retry for transient failures
3. **Circuit Breaker**: Prevent cascade failures
4. **Logging**: Comprehensive error logging for debugging
5. **User Feedback**: Clear error messages for merchants and customers

## Testing Strategy

### Testing Pyramid

```mermaid
graph TB
    A[Unit Tests - 70%]
    B[Integration Tests - 20%]
    C[E2E Tests - 10%]
    
    A --> B
    B --> C
```

### Test Categories

1. **Unit Tests**
   - Service layer business logic
   - Data validation and transformation
   - Utility functions
   - Error handling scenarios

2. **Integration Tests**
   - API endpoint functionality
   - Database operations
   - External service integrations
   - Webhook processing

3. **End-to-End Tests**
   - Complete user workflows
   - Theme extension functionality
   - Cross-browser compatibility
   - Mobile responsiveness

### Test Data Management

- **Test Fixtures**: Predefined test data for consistent testing
- **Factory Pattern**: Dynamic test data generation
- **Database Seeding**: Automated test database setup
- **Mock Services**: External service simulation

## Performance Considerations

### Scalability Requirements

1. **Concurrent Users**: Support 1000+ concurrent merchant sessions
2. **Webhook Processing**: Handle 10,000+ webhooks per hour
3. **Database Performance**: Sub-100ms query response times
4. **API Response Times**: 95th percentile under 500ms

### Optimization Strategies

1. **Database Indexing**: Strategic indexes for common queries
2. **Caching Layer**: Redis for frequently accessed data
3. **Connection Pooling**: Efficient database connection management
4. **Async Processing**: Background jobs for heavy operations
5. **CDN Integration**: Static asset delivery optimization

### Monitoring and Alerting

1. **Application Metrics**: Response times, error rates, throughput
2. **Business Metrics**: Conversion rates, revenue, user engagement
3. **Infrastructure Metrics**: CPU, memory, disk, network usage
4. **Alert Thresholds**: Proactive issue detection and notification

## Security Considerations

### Authentication and Authorization

1. **Shopify OAuth**: Secure app installation and authentication
2. **Session Management**: Secure session handling and validation
3. **API Security**: Rate limiting and request validation
4. **Data Encryption**: Sensitive data encryption at rest and in transit

### Data Privacy

1. **GDPR Compliance**: Data protection and user rights
2. **Data Minimization**: Collect only necessary customer data
3. **Consent Management**: Clear consent mechanisms and opt-out options
4. **Data Retention**: Automated data cleanup and archival

### Security Best Practices

1. **Input Validation**: Comprehensive input sanitization
2. **SQL Injection Prevention**: Parameterized queries and ORM usage
3. **XSS Protection**: Output encoding and CSP headers
4. **CSRF Protection**: Token-based request validation
5. **Dependency Management**: Regular security updates and vulnerability scanning

## Deployment Architecture

### Environment Strategy

```mermaid
graph LR
    A[Development] --> B[Staging]
    B --> C[Production]
    
    subgraph "Development"
        D[Local DB]
        E[Mock Services]
    end
    
    subgraph "Staging"
        F[Staging DB]
        G[Test Integrations]
    end
    
    subgraph "Production"
        H[Production DB]
        I[Live Services]
        J[CDN]
        K[Load Balancer]
    end
```

### Infrastructure Components

1. **Application Servers**: Containerized Node.js applications
2. **Database**: PostgreSQL with read replicas for scalability
3. **Cache Layer**: Redis cluster for session and data caching
4. **Message Queue**: Background job processing
5. **Monitoring**: Application and infrastructure monitoring
6. **Logging**: Centralized log aggregation and analysis

### Deployment Pipeline

1. **Code Commit**: Automated testing and validation
2. **Build Process**: Docker image creation and testing
3. **Staging Deployment**: Automated deployment to staging environment
4. **Integration Testing**: Automated test suite execution
5. **Production Deployment**: Blue-green deployment strategy
6. **Health Checks**: Post-deployment validation and monitoring

## Application Flow Chart

### Comprehensive Customer User Journey Flow

```mermaid
flowchart TD
    Start([Customer starts shopping]) --> Browse[Browse store products]
    Browse --> ProductPage[Visit product page]
    
    ProductPage --> CheckStock{Check inventory status}
    
    %% Normal Stock Flow
    CheckStock -->|Stock > threshold| NormalStock[Show regular Add to Cart]
    NormalStock --> RegularPurchase[Complete normal purchase]
    RegularPurchase --> OrderComplete[Order completed]
    
    %% Low Stock - Preorder Flow
    CheckStock -->|Stock ≤ threshold & > 0| LowStock[Show preorder option]
    LowStock --> PreorderDecision{Customer interested in preorder?}
    
    PreorderDecision -->|Yes| PreorderForm[Display preorder form]
    PreorderDecision -->|No| ContinueBrowsing[Continue browsing other products]
    
    PreorderForm --> FillPreorderForm[Customer fills form:<br/>- Quantity<br/>- Contact info<br/>- Payment preference]
    FillPreorderForm --> ValidatePreorder{Validate preorder request}
    
    ValidatePreorder -->|Invalid quantity/limit exceeded| PreorderError[Show error message]
    ValidatePreorder -->|Valid| PaymentOptions{Payment type?}
    
    PaymentOptions -->|Full payment| FullPayment[Process full payment]
    PaymentOptions -->|Partial payment| PartialPayment[Process partial payment]
    
    FullPayment --> PaymentSuccess1{Payment successful?}
    PartialPayment --> PaymentSuccess2{Payment successful?}
    
    PaymentSuccess1 -->|Yes| CreatePreorder[Create preorder record]
    PaymentSuccess1 -->|No| PaymentError1[Show payment error]
    PaymentSuccess2 -->|Yes| CreatePreorder
    PaymentSuccess2 -->|No| PaymentError2[Show payment error]
    
    CreatePreorder --> PreorderConfirmation[Send confirmation email]
    PreorderConfirmation --> PreorderComplete[Preorder completed]
    PreorderComplete --> UpdatePreorderAnalytics[Update preorder analytics]
    
    %% Out of Stock - Notify Me Flow
    CheckStock -->|Stock = 0| OutOfStock[Show notify me option]
    OutOfStock --> NotifyDecision{Customer wants notifications?}
    
    NotifyDecision -->|Yes| WaitlistForm[Display waitlist signup form]
    NotifyDecision -->|No| ContinueBrowsing
    
    WaitlistForm --> FillWaitlistForm[Customer fills form:<br/>- Email address<br/>- Name optional<br/>- Phone optional]
    FillWaitlistForm --> ValidateWaitlist{Validate signup}
    
    ValidateWaitlist -->|Invalid email/waitlist full| WaitlistError[Show validation error]
    ValidateWaitlist -->|Valid| AddToWaitlist[Add to waitlist]
    
    AddToWaitlist --> WaitlistConfirmation[Send confirmation email]
    WaitlistConfirmation --> WaitlistComplete[Waitlist signup completed]
    WaitlistComplete --> UpdateWaitlistAnalytics[Update waitlist analytics]
    
    %% Error Recovery Flows
    PreorderError --> PreorderForm
    PaymentError1 --> PreorderForm
    PaymentError2 --> PreorderForm
    WaitlistError --> WaitlistForm
    
    %% Continue Shopping Flows
    ContinueBrowsing --> Browse
    OrderComplete --> ContinueOrExit{Continue shopping?}
    PreorderComplete --> ContinueOrExit
    WaitlistComplete --> ContinueOrExit
    UpdatePreorderAnalytics --> ContinueOrExit
    UpdateWaitlistAnalytics --> ContinueOrExit
    
    ContinueOrExit -->|Yes| Browse
    ContinueOrExit -->|No| ExitStore([Exit store])
    
    %% Post-Purchase Customer Journey
    PreorderComplete --> WaitForStock[Wait for stock arrival]
    WaitForStock --> StockArrival{Stock becomes available?}
    StockArrival -->|Yes| StockNotification[Receive stock notification]
    StockArrival -->|No| ContinueWaiting[Continue waiting]
    ContinueWaiting --> WaitForStock
    
    StockNotification --> FulfillmentDecision{Ready for fulfillment?}
    FulfillmentDecision -->|Yes| ShipOrder[Ship preorder]
    FulfillmentDecision -->|No| WaitForFulfillment[Wait for fulfillment]
    WaitForFulfillment --> FulfillmentDecision
    
    ShipOrder --> DeliveryComplete[Order delivered]
    
    %% Waitlist Customer Journey
    WaitlistComplete --> WaitForRestock[Wait for restock]
    WaitForRestock --> RestockHappens{Product restocked?}
    RestockHappens -->|Yes| BackInStockNotification[Receive back-in-stock notification]
    RestockHappens -->|No| ContinueWaitingRestock[Continue waiting]
    ContinueWaitingRestock --> WaitForRestock
    
    BackInStockNotification --> NotificationAction{Customer action}
    NotificationAction -->|Purchase immediately| QuickPurchase[Complete purchase]
    NotificationAction -->|Ignore notification| NotificationIgnored[Notification ignored]
    NotificationAction -->|Unsubscribe| Unsubscribe[Unsubscribe from notifications]
    
    QuickPurchase --> OrderComplete
    
    %% Customer Account Integration
    OrderComplete --> AccountUpdate[Update customer account]
    PreorderComplete --> AccountUpdate
    DeliveryComplete --> AccountUpdate
    AccountUpdate --> CustomerHistory[Add to purchase history]
    
    %% Customer Support Touchpoints
    PreorderError --> SupportOption{Need help?}
    PaymentError1 --> SupportOption
    PaymentError2 --> SupportOption
    WaitlistError --> SupportOption
    
    SupportOption -->|Yes| ContactSupport[Contact customer support]
    SupportOption -->|No| PreorderForm
    ContactSupport --> SupportResolution[Support resolves issue]
    SupportResolution --> PreorderForm
    
    %% Mobile vs Desktop Experience
    ProductPage --> DeviceCheck{Device type}
    DeviceCheck -->|Mobile| MobileOptimized[Mobile-optimized interface]
    DeviceCheck -->|Desktop| DesktopInterface[Desktop interface]
    MobileOptimized --> CheckStock
    DesktopInterface --> CheckStock
    
    %% Styling and Customization
    style Start fill:#e1f5fe
    style ExitStore fill:#ffebee
    style OrderComplete fill:#e8f5e8
    style PreorderComplete fill:#fff3e0
    style WaitlistComplete fill:#f3e5f5
    style DeliveryComplete fill:#e8f5e8
    style PreorderError fill:#ffebee
    style PaymentError1 fill:#ffebee
    style PaymentError2 fill:#ffebee
    style WaitlistError fill:#ffebee
```

### Inventory Update Flow

```mermaid
flowchart TD
    A[Inventory change detected] --> B[Shopify webhook triggered]
    B --> C[Webhook handler processes event]
    
    C --> D{Inventory increased?}
    D -->|Yes| E[Check notification threshold]
    D -->|No| F[Update product status]
    
    E --> G{Above threshold?}
    G -->|Yes| H[Get active waitlist entries]
    G -->|No| F
    
    H --> I{Waitlist entries exist?}
    I -->|Yes| J[Create notification batch]
    I -->|No| F
    
    J --> K[Send notifications to customers]
    K --> L[Update waitlist entry status]
    L --> M[Track notification delivery]
    M --> N[Update analytics]
    
    F --> O[Update preorder availability]
    O --> P[Refresh theme extension display]
```

### Merchant Management Flow

```mermaid
flowchart TD
    A[Merchant logs into dashboard] --> B[Load dashboard analytics]
    B --> C[Display unified metrics]
    
    C --> D{Merchant action}
    D -->|Manage Products| E[Navigate to products page]
    D -->|View Orders| F[Navigate to orders page]
    D -->|Manage Waitlists| G[Navigate to waitlist page]
    D -->|Configure Settings| H[Navigate to settings page]
    D -->|View Analytics| I[Navigate to analytics page]
    
    E --> J[Configure preorder settings]
    J --> K[Enable/disable products]
    K --> L[Set quantity limits]
    L --> M[Save configuration]
    
    F --> N[Filter and search orders]
    N --> O[Update order status]
    O --> P[Send customer notifications]
    
    G --> Q[View waitlist entries]
    Q --> R[Manual notification trigger]
    R --> S[Export waitlist data]
    
    H --> T[Update app settings]
    T --> U[Configure notification templates]
    U --> V[Set global preferences]
    
    I --> W[Generate custom reports]
    W --> X[Export analytics data]
    X --> Y[Set up automated reports]
```

### Notification System Flow

```mermaid
flowchart TD
    A[Notification trigger event] --> B{Trigger type}
    
    B -->|Inventory update| C[Inventory webhook]
    B -->|Manual trigger| D[Merchant action]
    B -->|Scheduled| E[Cron job]
    
    C --> F[Check notification rules]
    D --> G[Validate merchant permissions]
    E --> H[Check scheduled notifications]
    
    F --> I{Rules satisfied?}
    G --> J{Permission granted?}
    H --> K{Notifications pending?}
    
    I -->|Yes| L[Get target customers]
    I -->|No| M[Log skip reason]
    
    J -->|Yes| L
    J -->|No| N[Return error]
    
    K -->|Yes| L
    K -->|No| O[End process]
    
    L --> P[Create notification batch]
    P --> Q[Generate email content]
    Q --> R[Send notifications]
    
    R --> S{Delivery successful?}
    S -->|Yes| T[Update delivery status]
    S -->|No| U[Log delivery failure]
    
    T --> V[Track customer engagement]
    U --> W[Schedule retry if applicable]
    
    V --> X[Update analytics]
    W --> X
```

This design provides a robust, scalable foundation for the Shopify Inventory Master App, ensuring high performance, security, and maintainability while delivering exceptional user experiences for both merchants and customers.