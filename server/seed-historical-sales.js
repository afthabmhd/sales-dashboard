// Add sales transactions across multiple days for revenue graph
const db = require('./db');

// Sales data spread across the last 30 days
const salesTransactions = [];

// Helper function to get date X days ago
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0] + ' ' + 
         String(Math.floor(Math.random() * 12) + 9).padStart(2, '0') + ':' +
         String(Math.floor(Math.random() * 60)).padStart(2, '0') + ':00';
}

// Generate realistic sales data for the past 30 days
const salesPatterns = [
  // Day 30 (oldest)
  { day: 30, sales: [
    { SKU: 'SUIT-002', ItemName: 'Charcoal Grey Suit', Price: 349.99, Discount: 0 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
  ]},
  
  // Day 28
  { day: 28, sales: [
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
    { SKU: 'TIE-002', ItemName: 'Silk Tie - Burgundy', Price: 29.99, Discount: 0 },
    { SKU: 'BELT-001', ItemName: 'Leather Belt - Black', Price: 39.99, Discount: 5 },
  ]},
  
  // Day 25
  { day: 25, sales: [
    { SKU: 'SUIT-001', ItemName: 'Classic Navy Suit', Price: 299.99, Discount: 10 },
    { SKU: 'SHIRT-002', ItemName: 'Blue Oxford Shirt', Price: 54.99, Discount: 0 },
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
    { SKU: 'SHOE-001', ItemName: 'Black Oxford Shoes', Price: 129.99, Discount: 0 },
  ]},
  
  // Day 22
  { day: 22, sales: [
    { SKU: 'BLAZER-001', ItemName: 'Navy Blazer', Price: 199.99, Discount: 0 },
    { SKU: 'PANT-001', ItemName: 'Grey Dress Pants', Price: 79.99, Discount: 0 },
  ]},
  
  // Day 20
  { day: 20, sales: [
    { SKU: 'SUIT-003', ItemName: 'Black Tuxedo', Price: 499.99, Discount: 0 },
    { SKU: 'SHIRT-003', ItemName: 'Black Dress Shirt', Price: 52.99, Discount: 0 },
    { SKU: 'TIE-003', ItemName: 'Bow Tie - Black', Price: 24.99, Discount: 0 },
    { SKU: 'VEST-002', ItemName: 'Black Waistcoat', Price: 69.99, Discount: 0 },
  ]},
  
  // Day 18
  { day: 18, sales: [
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
  ]},
  
  // Day 15 (busy day)
  { day: 15, sales: [
    { SKU: 'SUIT-001', ItemName: 'Classic Navy Suit', Price: 299.99, Discount: 20 },
    { SKU: 'SUIT-002', ItemName: 'Charcoal Grey Suit', Price: 349.99, Discount: 15 },
    { SKU: 'SHIRT-002', ItemName: 'Blue Oxford Shirt', Price: 54.99, Discount: 0 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
    { SKU: 'TIE-002', ItemName: 'Silk Tie - Burgundy', Price: 29.99, Discount: 0 },
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
  ]},
  
  // Day 12
  { day: 12, sales: [
    { SKU: 'PANT-002', ItemName: 'Navy Dress Pants', Price: 79.99, Discount: 0 },
    { SKU: 'PANT-003', ItemName: 'Black Dress Pants', Price: 79.99, Discount: 0 },
    { SKU: 'BELT-002', ItemName: 'Leather Belt - Brown', Price: 39.99, Discount: 0 },
  ]},
  
  // Day 10
  { day: 10, sales: [
    { SKU: 'BLAZER-002', ItemName: 'Grey Sport Coat', Price: 189.99, Discount: 0 },
    { SKU: 'SHIRT-002', ItemName: 'Blue Oxford Shirt', Price: 54.99, Discount: 0 },
  ]},
  
  // Day 8
  { day: 8, sales: [
    { SKU: 'SHOE-002', ItemName: 'Brown Derby Shoes', Price: 139.99, Discount: 10 },
    { SKU: 'BELT-002', ItemName: 'Leather Belt - Brown', Price: 39.99, Discount: 0 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
  ]},
  
  // Day 7 (weekend - busy)
  { day: 7, sales: [
    { SKU: 'SUIT-001', ItemName: 'Classic Navy Suit', Price: 299.99, Discount: 0 },
    { SKU: 'SUIT-002', ItemName: 'Charcoal Grey Suit', Price: 349.99, Discount: 0 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
    { SKU: 'SHIRT-002', ItemName: 'Blue Oxford Shirt', Price: 54.99, Discount: 0 },
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
    { SKU: 'SHOE-001', ItemName: 'Black Oxford Shoes', Price: 129.99, Discount: 0 },
  ]},
  
  // Day 5
  { day: 5, sales: [
    { SKU: 'VEST-001', ItemName: 'Grey Waistcoat', Price: 69.99, Discount: 0 },
    { SKU: 'TIE-002', ItemName: 'Silk Tie - Burgundy', Price: 29.99, Discount: 0 },
  ]},
  
  // Day 3
  { day: 3, sales: [
    { SKU: 'PANT-001', ItemName: 'Grey Dress Pants', Price: 79.99, Discount: 0 },
    { SKU: 'PANT-002', ItemName: 'Navy Dress Pants', Price: 79.99, Discount: 0 },
    { SKU: 'SHIRT-003', ItemName: 'Black Dress Shirt', Price: 52.99, Discount: 0 },
  ]},
  
  // Day 2
  { day: 2, sales: [
    { SKU: 'BLAZER-001', ItemName: 'Navy Blazer', Price: 199.99, Discount: 10 },
    { SKU: 'SHIRT-002', ItemName: 'Blue Oxford Shirt', Price: 54.99, Discount: 0 },
    { SKU: 'TIE-001', ItemName: 'Silk Tie - Navy', Price: 29.99, Discount: 0 },
  ]},
  
  // Day 1 (yesterday)
  { day: 1, sales: [
    { SKU: 'SUIT-003', ItemName: 'Black Tuxedo', Price: 499.99, Discount: 25 },
    { SKU: 'SHIRT-001', ItemName: 'White Dress Shirt', Price: 49.99, Discount: 0 },
    { SKU: 'SHIRT-003', ItemName: 'Black Dress Shirt', Price: 52.99, Discount: 0 },
    { SKU: 'TIE-003', ItemName: 'Bow Tie - Black', Price: 24.99, Discount: 0 },
    { SKU: 'VEST-002', ItemName: 'Black Waistcoat', Price: 69.99, Discount: 0 },
    { SKU: 'SHOE-001', ItemName: 'Black Oxford Shoes', Price: 129.99, Discount: 0 },
  ]},
];

// Build sales transactions with dates
for (const pattern of salesPatterns) {
  for (const sale of pattern.sales) {
    const finalPrice = sale.Price - sale.Discount;
    salesTransactions.push({
      SalesRepName: 'Admin',
      SKU: sale.SKU,
      Category: sale.SKU.split('-')[0].charAt(0).toUpperCase() + sale.SKU.split('-')[0].slice(1).toLowerCase() + 's',
      ItemName: sale.ItemName,
      Price: sale.Price,
      Discount: sale.Discount,
      FinalPrice: finalPrice,
      Timestamp: daysAgo(pattern.day)
    });
  }
}

async function seedHistoricalSales() {
  console.log('📊 Adding historical sales data for revenue graph...\n');
  
  const database = db.openDb();
  
  try {
    // Delete existing sales first
    await db.runSql(database, 'DELETE FROM Sales');
    console.log('Cleared existing sales data');

    let totalRevenue = 0;
    
    console.log(`Adding ${salesTransactions.length} sales transactions across 30 days...`);
    
    for (const sale of salesTransactions) {
      await db.runSql(database,
        'INSERT INTO Sales (SalesRepName, SKU, Category, ItemName, Price, Discount, FinalPrice, Timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [sale.SalesRepName, sale.SKU, sale.Category, sale.ItemName, sale.Price, sale.Discount, sale.FinalPrice, sale.Timestamp]
      );
      totalRevenue += sale.FinalPrice;
    }
    
    console.log(`✓ Added ${salesTransactions.length} sales transactions`);

    // Update finances with new revenue
    await db.runSql(database, 
      'UPDATE Finances SET Revenue = ? WHERE Id = 1',
      [totalRevenue]
    );
    
    console.log(`✓ Updated revenue: $${totalRevenue.toFixed(2)}`);

    // Show daily breakdown
    const dailyStats = await db.allSql(database,
      `SELECT DATE(Timestamp) as Date, COUNT(*) as Sales, SUM(FinalPrice) as Revenue 
       FROM Sales 
       GROUP BY DATE(Timestamp) 
       ORDER BY Date DESC 
       LIMIT 10`
    );
    
    console.log('\n📈 Last 10 Days Revenue:');
    for (const day of dailyStats) {
      console.log(`   ${day.Date}: ${day.Sales} sales = $${day.Revenue.toFixed(2)}`);
    }
    
    console.log('\n✅ Historical sales data added successfully!');
    console.log(`\n📊 Summary:`);
    console.log(`   Total transactions: ${salesTransactions.length}`);
    console.log(`   Days with data: ${salesPatterns.length}`);
    console.log(`   Total revenue: $${totalRevenue.toFixed(2)}`);
    console.log(`   Average per day: $${(totalRevenue / salesPatterns.length).toFixed(2)}`);
    
  } catch (error) {
    console.error('❌ Error seeding sales:', error);
  } finally {
    database.close();
  }
}

// Run if executed directly
if (require.main === module) {
  seedHistoricalSales().catch(console.error);
}

module.exports = seedHistoricalSales;
