// Seed database with sample data for New Elegance Men's Wear
const db = require('./db');

const sampleInventory = [
  { SKU: 'SUIT-001', Category: 'Suits', ItemName: 'Classic Navy Suit', Count: 15, Location: 'Store', Price: 299.99, SupplierName: 'Elite Tailors' },
  { SKU: 'SUIT-002', Category: 'Suits', ItemName: 'Charcoal Grey Suit', Count: 12, Location: 'Store', Price: 349.99, SupplierName: 'Elite Tailors' },
  { SKU: 'SUIT-003', Category: 'Suits', ItemName: 'Black Tuxedo', Count: 8, Location: 'Store', Price: 499.99, SupplierName: 'Premium Formal' },
  { SKU: 'SHIRT-001', Category: 'Shirts', ItemName: 'White Dress Shirt', Count: 45, Location: 'Store', Price: 49.99, SupplierName: 'Fabric Masters' },
  { SKU: 'SHIRT-002', Category: 'Shirts', ItemName: 'Blue Oxford Shirt', Count: 38, Location: 'Store', Price: 54.99, SupplierName: 'Fabric Masters' },
  { SKU: 'SHIRT-003', Category: 'Shirts', ItemName: 'Black Dress Shirt', Count: 30, Location: 'Store', Price: 52.99, SupplierName: 'Fabric Masters' },
  { SKU: 'TIE-001', Category: 'Accessories', ItemName: 'Silk Tie - Navy', Count: 60, Location: 'Store', Price: 29.99, SupplierName: 'Accessory World' },
  { SKU: 'TIE-002', Category: 'Accessories', ItemName: 'Silk Tie - Burgundy', Count: 55, Location: 'Store', Price: 29.99, SupplierName: 'Accessory World' },
  { SKU: 'TIE-003', Category: 'Accessories', ItemName: 'Bow Tie - Black', Count: 25, Location: 'Store', Price: 24.99, SupplierName: 'Accessory World' },
  { SKU: 'PANT-001', Category: 'Pants', ItemName: 'Grey Dress Pants', Count: 28, Location: 'Store', Price: 79.99, SupplierName: 'Elite Tailors' },
  { SKU: 'PANT-002', Category: 'Pants', ItemName: 'Navy Dress Pants', Count: 32, Location: 'Store', Price: 79.99, SupplierName: 'Elite Tailors' },
  { SKU: 'PANT-003', Category: 'Pants', ItemName: 'Black Dress Pants', Count: 35, Location: 'Store', Price: 79.99, SupplierName: 'Elite Tailors' },
  { SKU: 'SHOE-001', Category: 'Shoes', ItemName: 'Black Oxford Shoes', Count: 20, Location: 'Store', Price: 129.99, SupplierName: 'Footwear Plus' },
  { SKU: 'SHOE-002', Category: 'Shoes', ItemName: 'Brown Derby Shoes', Count: 18, Location: 'Store', Price: 139.99, SupplierName: 'Footwear Plus' },
  { SKU: 'BELT-001', Category: 'Accessories', ItemName: 'Leather Belt - Black', Count: 40, Location: 'Store', Price: 39.99, SupplierName: 'Accessory World' },
  { SKU: 'BELT-002', Category: 'Accessories', ItemName: 'Leather Belt - Brown', Count: 38, Location: 'Store', Price: 39.99, SupplierName: 'Accessory World' },
  { SKU: 'BLAZER-001', Category: 'Blazers', ItemName: 'Navy Blazer', Count: 14, Location: 'Store', Price: 199.99, SupplierName: 'Elite Tailors' },
  { SKU: 'BLAZER-002', Category: 'Blazers', ItemName: 'Grey Sport Coat', Count: 10, Location: 'Store', Price: 189.99, SupplierName: 'Elite Tailors' },
  { SKU: 'VEST-001', Category: 'Vests', ItemName: 'Grey Waistcoat', Count: 12, Location: 'Store', Price: 69.99, SupplierName: 'Elite Tailors' },
  { SKU: 'VEST-002', Category: 'Vests', ItemName: 'Black Waistcoat', Count: 15, Location: 'Store', Price: 69.99, SupplierName: 'Elite Tailors' },
  // Warehouse items
  { SKU: 'SUIT-004', Category: 'Suits', ItemName: 'Light Grey Suit', Count: 25, Location: 'Warehouse', Price: 329.99, SupplierName: 'Elite Tailors' },
  { SKU: 'SHIRT-004', Category: 'Shirts', ItemName: 'Pink Dress Shirt', Count: 50, Location: 'Warehouse', Price: 49.99, SupplierName: 'Fabric Masters' },
  { SKU: 'TIE-004', Category: 'Accessories', ItemName: 'Silk Tie - Red', Count: 80, Location: 'Warehouse', Price: 29.99, SupplierName: 'Accessory World' },
];

const sampleCustomers = [
  { Name: 'John Smith', Phone: '555-0101', Email: 'john.smith@email.com', LoyaltyPoints: 250 },
  { Name: 'Michael Johnson', Phone: '555-0102', Email: 'michael.j@email.com', LoyaltyPoints: 180 },
  { Name: 'David Williams', Phone: '555-0103', Email: 'david.w@email.com', LoyaltyPoints: 420 },
  { Name: 'Robert Brown', Phone: '555-0104', Email: 'robert.b@email.com', LoyaltyPoints: 95 },
  { Name: 'James Davis', Phone: '555-0105', Email: 'james.d@email.com', LoyaltyPoints: 310 },
];

async function seedDatabase() {
  console.log('🌱 Seeding database with sample data...\n');
  
  const database = db.openDb();
  
  try {
    // Check if already seeded
    const existingItems = await db.allSql(database, 'SELECT COUNT(*) as count FROM Inventory');
    if (existingItems[0].count > 0) {
      console.log('⚠️  Database already has data. Skipping seed.');
      console.log(`   Current inventory items: ${existingItems[0].count}`);
      database.close();
      return;
    }

    // Insert inventory
    console.log('Adding inventory items...');
    for (const item of sampleInventory) {
      await db.runSql(database, 
        'INSERT INTO Inventory (SKU, Category, ItemName, Count, Location, Price, SupplierName) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [item.SKU, item.Category, item.ItemName, item.Count, item.Location, item.Price, item.SupplierName]
      );
    }
    console.log(`✓ Added ${sampleInventory.length} inventory items`);

    // Insert customers
    console.log('Adding loyalty customers...');
    for (const customer of sampleCustomers) {
      await db.runSql(database, 
        'INSERT INTO LoyaltyCustomers (Name, Phone, Email, LoyaltyPoints) VALUES (?, ?, ?, ?)',
        [customer.Name, customer.Phone, customer.Email, customer.LoyaltyPoints]
      );
    }
    console.log(`✓ Added ${sampleCustomers.length} loyalty customers`);

    // Add some sample sales
    console.log('Adding sample sales...');
    const salesData = [
      { SalesRepName: 'Admin', SKU: 'SUIT-001', Category: 'Suits', ItemName: 'Classic Navy Suit', Price: 299.99, Discount: 0, FinalPrice: 299.99 },
      { SalesRepName: 'Admin', SKU: 'SHIRT-001', Category: 'Shirts', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0, FinalPrice: 49.99 },
      { SalesRepName: 'Admin', SKU: 'TIE-001', Category: 'Accessories', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0, FinalPrice: 29.99 },
      { SalesRepName: 'Admin', SKU: 'SHOE-001', Category: 'Shoes', ItemName: 'Black Oxford Shoes', Price: 129.99, Discount: 0, FinalPrice: 129.99 },
      { SalesRepName: 'Admin', SKU: 'BLAZER-001', Category: 'Blazers', ItemName: 'Navy Blazer', Price: 199.99, Discount: 10, FinalPrice: 189.99 },
    ];

    for (const sale of salesData) {
      await db.runSql(database,
        'INSERT INTO Sales (SalesRepName, SKU, Category, ItemName, Price, Discount, FinalPrice) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [sale.SalesRepName, sale.SKU, sale.Category, sale.ItemName, sale.Price, sale.Discount, sale.FinalPrice]
      );
    }
    console.log(`✓ Added ${salesData.length} sample sales`);

    // Update finances
    const totalRevenue = salesData.reduce((sum, sale) => sum + sale.FinalPrice, 0);
    await db.runSql(database, 
      'UPDATE Finances SET Revenue = ? WHERE Id = 1',
      [totalRevenue]
    );
    console.log(`✓ Updated finances (Revenue: $${totalRevenue.toFixed(2)})`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - ${sampleInventory.length} inventory items`);
    console.log(`   - ${sampleCustomers.length} loyalty customers`);
    console.log(`   - ${salesData.length} sales records`);
    console.log(`   - Revenue: $${totalRevenue.toFixed(2)}`);
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    database.close();
  }
}

// Run if executed directly
if (require.main === module) {
  seedDatabase().catch(console.error);
}

module.exports = seedDatabase;
