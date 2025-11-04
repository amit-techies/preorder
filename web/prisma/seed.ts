import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')
  
  // Example: Create default settings for a test shop
  const testShop = 'test-shop.myshopify.com'
  
  // Create default preorder settings
  await prisma.preorderSettings.upsert({
    where: { shop: testShop },
    update: {},
    create: {
      shop: testShop,
      enabled: true,
      buttonText: 'Pre-order Now',
      buttonColor: '#007cba',
      buttonTextColor: '#ffffff',
      showEstimatedDate: true,
      estimatedDateText: 'Estimated delivery:',
      allowPartialPayment: false,
      partialPaymentPercent: 50,
      emailNotifications: true,
      inventoryThreshold: 5,
      maxPreorderQuantity: 100,
    },
  })

  // Create default back-in-stock settings
  await prisma.backInStockSettings.upsert({
    where: { shop: testShop },
    update: {},
    create: {
      shop: testShop,
      enabled: true,
      buttonText: 'Notify When Available',
      buttonColor: '#28a745',
      buttonTextColor: '#ffffff',
      showWaitlistCount: true,
      waitlistCountText: 'people waiting',
      emailTemplate: null,
      autoNotifyEnabled: true,
      notificationDelay: 0,
      maxWaitlistSize: 1000,
      collectPhoneNumbers: false,
      smsNotifications: false,
    },
  })

  console.log('✅ Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })