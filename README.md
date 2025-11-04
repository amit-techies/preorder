# Shopify Preorder Master App

A comprehensive Shopify app for managing preorders with advanced features including partial payments, inventory management, customer notifications, and detailed analytics.

## 🚀 Features

### Core Preorder Functionality
- **Product Preorder Management**: Enable preorders on specific products or variants
- **Inventory Threshold**: Automatically show preorder when inventory falls below threshold
- **Quantity Limits**: Set maximum preorder quantities per product
- **Estimated Delivery Dates**: Display expected delivery dates to customers

### Back in Stock Notifications
- **Waitlist Management**: Customers can join waitlists for out-of-stock products
- **Automatic Notifications**: Send emails when products are back in stock
- **Waitlist Analytics**: Track signup rates and conversion metrics
- **Custom Messaging**: Personalized messages for different products
- **Phone Collection**: Optional phone number collection for SMS notifications

### Payment Options
- **Full Payment**: Traditional preorder with full payment upfront
- **Partial Payment**: Allow customers to pay a percentage upfront
- **Flexible Payment Terms**: Configurable payment percentages

### Customer Experience
- **Custom Button Styling**: Fully customizable preorder and notification buttons
- **Theme Integration**: Seamless integration with any Shopify theme
- **Mobile Responsive**: Optimized for all device sizes
- **Real-time Updates**: Dynamic inventory and availability updates
- **Privacy Focused**: Clear privacy policies and opt-out options

### Merchant Dashboard
- **Unified Analytics**: Combined preorder and back-in-stock performance metrics
- **Order Management**: Track and manage all preorder statuses
- **Waitlist Management**: View and manage customer waitlists
- **Customer Notifications**: Automated email notifications for both features
- **Inventory Tracking**: Monitor preorder vs. regular inventory

### Advanced Features
- **Webhook Integration**: Real-time updates for orders, products, and inventory
- **Multi-variant Support**: Handle complex product variants
- **Bulk Operations**: Manage multiple products simultaneously
- **Export Capabilities**: Export preorder and waitlist data for analysis
- **Automated Stock Monitoring**: Automatic notifications when inventory is replenished

## 📋 Requirements

- Node.js 18.0.0 or higher
- Shopify CLI 3.0 or higher
- Shopify Partner Account
- Development Store (for testing)

## 🛠️ Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd shopify-preorder-app
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Environment Variables
Create a `.env` file in the web directory:
```env
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SCOPES=write_products,read_products,write_orders,read_orders,write_inventory,read_inventory,write_customers,read_customers,write_script_tags,read_script_tags
HOST=https://your-app-url.com
DATABASE_URL=postgresql://username:password@localhost:5432/shopify_inventory_master
```

### 4. Set Up PostgreSQL Database

#### Option A: Local PostgreSQL Installation
```bash
# Install PostgreSQL (macOS with Homebrew)
brew install postgresql
brew services start postgresql

# Create database
createdb shopify_inventory_master_dev

# Or using psql
psql postgres
CREATE DATABASE shopify_inventory_master_dev;
\q
```

#### Option B: Docker PostgreSQL
```bash
# Run PostgreSQL in Docker
docker run --name postgres-shopify-app \
  -e POSTGRES_DB=shopify_inventory_master_dev \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:15

# Update your .env file with:
# DATABASE_URL=postgresql://postgres:password@localhost:5432/shopify_inventory_master_dev
```

#### Setup Prisma and Database
```bash
cd web
npx prisma generate
npx prisma migrate dev --name init
```

### 5. Start Development Server
```bash
npm run dev
```

## 🏗️ Project Structure

```
shopify-preorder-app/
├── web/                          # Backend application
│   ├── app/
│   │   ├── routes/              # Remix routes
│   │   │   ├── _index.tsx       # Dashboard
│   │   │   ├── products.tsx     # Product management
│   │   │   ├── orders.tsx       # Order management
│   │   │   ├── back-in-stock.tsx # Back in stock management
│   │   │   ├── settings.tsx     # App settings
│   │   │   ├── analytics.tsx    # Analytics dashboard
│   │   │   ├── webhooks.tsx     # Webhook handlers
│   │   │   ├── api.preorder.tsx # Preorder API
│   │   │   └── api.back-in-stock.tsx # Back in stock API
│   │   ├── models/              # Database models
│   │   │   └── preorder.server.ts
│   │   ├── shopify.server.ts    # Shopify configuration
│   │   └── root.tsx             # App root component
│   ├── prisma/
│   │   └── schema.prisma        # Database schema
│   └── package.json
├── extensions/                   # Theme app extensions
│   ├── preorder-button/
│   │   ├── blocks/
│   │   │   └── preorder-button.liquid
│   │   └── shopify.extension.toml
│   └── back-in-stock-button/
│       ├── blocks/
│       │   └── back-in-stock-button.liquid
│       └── shopify.extension.toml
├── shopify.app.toml             # App configuration
└── package.json
```

## 🎯 Usage

### Setting Up Preorders & Back in Stock

1. **Install the App**: Install on your development store
2. **Configure Settings**: Go to Settings to customize appearance and behavior for both features
3. **Enable Products**: Navigate to Products and Back in Stock to enable features for specific items
4. **Add Theme Blocks**: Add both preorder and back-in-stock button blocks to your product pages
5. **Test Functionality**: Place test preorders and join waitlists to verify everything works

### Managing Preorders

1. **Dashboard**: Monitor key metrics for both preorders and waitlists
2. **Orders**: View and manage all preorder statuses
3. **Products**: Enable/disable preorders and set limits
4. **Back in Stock**: Manage waitlists and send notifications
5. **Analytics**: Track performance and customer behavior for both features

### Customer Experience

1. **Product Pages**: Customers see preorder buttons when items are low stock, and waitlist signup when out of stock
2. **Checkout Process**: Seamless integration with Shopify checkout for preorders
3. **Notifications**: Automatic email updates on order status and stock availability
4. **Account Integration**: Preorders appear in customer accounts
5. **Waitlist Management**: Customers can join waitlists and receive notifications

## 🔧 Configuration

### App Settings
- **Button Appearance**: Customize colors, text, and styling for both features
- **Payment Options**: Configure partial payment percentages for preorders
- **Inventory Thresholds**: Set when preorders should appear
- **Email Notifications**: Enable/disable automatic emails
- **Waitlist Settings**: Configure back-in-stock notification behavior
- **Privacy Options**: Control data collection and retention

### Product Settings
- **Preorder Enable/Disable**: Per product or variant control
- **Quantity Limits**: Maximum preorder quantities
- **Estimated Dates**: Expected delivery timeframes
- **Custom Messages**: Product-specific preorder text
- **Waitlist Configuration**: Set maximum waitlist sizes and notification thresholds
- **Back-in-Stock Messages**: Custom messaging for waitlist signups

### Theme Integration
The app includes theme app extensions that automatically integrate with your store's theme:

**Preorder Button** appears when:
- Product inventory is at or below the threshold
- Preorders are enabled for the product
- The product is tagged with 'preorder' or has preorder metafields

**Back-in-Stock Button** appears when:
- Product is completely out of stock
- Back-in-stock notifications are enabled for the product
- The product is tagged with 'back-in-stock' or has back-in-stock metafields

## 📊 Analytics & Reporting

### Key Metrics
- Total preorders and revenue
- Waitlist signups and conversions
- Conversion rates for both features
- Average order values
- Product performance
- Customer behavior and engagement

### Reports Available
- Daily/weekly/monthly summaries
- Product-specific analytics for preorders and waitlists
- Customer segmentation and behavior
- Payment status tracking
- Waitlist performance and conversion rates
- Stock notification effectiveness

## 🔗 API Endpoints

### Preorder API
- `POST /api/preorder` - Create new preorder
- `GET /api/preorder` - Get preorder status for product

### Back in Stock API
- `POST /api/back-in-stock` - Add customer to waitlist
- `GET /api/back-in-stock` - Get waitlist status for product

### Webhook Endpoints
- `POST /webhooks` - Handle Shopify webhooks
  - APP_UNINSTALLED
  - ORDERS_PAID
  - PRODUCTS_UPDATE
  - INVENTORY_LEVELS_UPDATE (triggers both preorder and back-in-stock notifications)

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### Integration Testing
1. Set up a development store
2. Install the app
3. Test preorder flows
4. Verify webhook functionality
5. Check email notifications

## 🚀 Deployment

### Production Deployment
1. **Build the App**:
   ```bash
   npm run build
   ```

2. **Deploy to Shopify**:
   ```bash
   shopify app deploy
   ```

3. **Submit for Review**:
   - Complete app store listing
   - Submit for Shopify review
   - Address any feedback

### Environment Setup
- Production database configuration
- Email service integration
- Monitoring and logging
- Performance optimization

## 📝 App Store Submission

### Requirements Checklist
- [ ] App functionality testing complete
- [ ] Performance optimization done
- [ ] Security review passed
- [ ] Documentation complete
- [ ] Privacy policy created
- [ ] Terms of service defined
- [ ] App store assets prepared
- [ ] Pricing strategy defined

### Submission Process
1. Complete Partner Dashboard listing
2. Upload app screenshots and videos
3. Write compelling app description
4. Set pricing and billing
5. Submit for review
6. Respond to reviewer feedback
7. Launch publicly

## 🔒 Security & Privacy

### Data Protection
- Customer data encryption
- Secure API communications
- GDPR compliance
- Regular security audits

### Privacy Considerations
- Minimal data collection
- Clear privacy policies
- Customer consent management
- Data retention policies

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Documentation
- [Shopify App Development](https://shopify.dev/docs/apps)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
- [Theme App Extensions](https://shopify.dev/docs/apps/app-extensions/theme-app-extensions)

### Getting Help
- Check the documentation first
- Search existing issues
- Create a new issue with detailed information
- Contact support for urgent matters

## 🎉 Features Roadmap

### Upcoming Features
- [ ] Advanced inventory forecasting
- [ ] Multi-language support
- [ ] Advanced customer segmentation
- [ ] Integration with third-party logistics
- [ ] Mobile app for merchants
- [ ] Advanced reporting dashboard
- [ ] Automated marketing campaigns
- [ ] Social media integration

---

**Ready to launch your preorder business?** This comprehensive Shopify app provides everything you need to successfully manage preorders and grow your business. From simple setup to advanced analytics, Preorder Master has you covered.

For questions, support, or feature requests, please open an issue or contact our support team.#   p r e o r d e r  
 