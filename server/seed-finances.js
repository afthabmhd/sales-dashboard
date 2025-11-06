// Add financial data (purchases, expenses, pending payments)
const db = require('./db');

const purchaseTransactions = [
  // Recent purchases with pending payments
  { SKU: 'SUIT-001', Category: 'Suits', ItemName: 'Classic Navy Suit', Count: 10, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1500.00, AmountPaid: 1000.00 },
  { SKU: 'SUIT-002', Category: 'Suits', ItemName: 'Charcoal Grey Suit', Count: 8, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1600.00, AmountPaid: 800.00 },
  { SKU: 'SUIT-003', Category: 'Suits', ItemName: 'Black Tuxedo', Count: 5, Location: 'Store', SupplierName: 'Premium Formal', Cost: 2000.00, AmountPaid: 2000.00 },
  
  // Shirt purchases
  { SKU: 'SHIRT-001', Category: 'Shirts', ItemName: 'White Dress Shirt', Count: 50, Location: 'Store', SupplierName: 'Fabric Masters', Cost: 1200.00, AmountPaid: 1200.00 },
  { SKU: 'SHIRT-002', Category: 'Shirts', ItemName: 'Blue Oxford Shirt', Count: 40, Location: 'Store', SupplierName: 'Fabric Masters', Cost: 1100.00, AmountPaid: 550.00 },
  { SKU: 'SHIRT-003', Category: 'Shirts', ItemName: 'Black Dress Shirt', Count: 35, Location: 'Store', SupplierName: 'Fabric Masters', Cost: 900.00, AmountPaid: 900.00 },
  
  // Accessories
  { SKU: 'TIE-001', Category: 'Accessories', ItemName: 'Silk Tie - Navy', Count: 80, Location: 'Store', SupplierName: 'Accessory World', Cost: 800.00, AmountPaid: 400.00 },
  { SKU: 'TIE-002', Category: 'Accessories', ItemName: 'Silk Tie - Burgundy', Count: 70, Location: 'Store', SupplierName: 'Accessory World', Cost: 700.00, AmountPaid: 700.00 },
  { SKU: 'BELT-001', Category: 'Accessories', ItemName: 'Leather Belt - Black', Count: 50, Location: 'Store', SupplierName: 'Accessory World', Cost: 600.00, AmountPaid: 300.00 },
  { SKU: 'BELT-002', Category: 'Accessories', ItemName: 'Leather Belt - Brown', Count: 45, Location: 'Store', SupplierName: 'Accessory World', Cost: 550.00, AmountPaid: 550.00 },
  
  // Shoes
  { SKU: 'SHOE-001', Category: 'Shoes', ItemName: 'Black Oxford Shoes', Count: 25, Location: 'Store', SupplierName: 'Footwear Plus', Cost: 1800.00, AmountPaid: 900.00 },
  { SKU: 'SHOE-002', Category: 'Shoes', ItemName: 'Brown Derby Shoes', Count: 20, Location: 'Store', SupplierName: 'Footwear Plus', Cost: 1600.00, AmountPaid: 1600.00 },
  
  // Pants
  { SKU: 'PANT-001', Category: 'Pants', ItemName: 'Grey Dress Pants', Count: 35, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1400.00, AmountPaid: 700.00 },
  { SKU: 'PANT-002', Category: 'Pants', ItemName: 'Navy Dress Pants', Count: 40, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1500.00, AmountPaid: 1500.00 },
  { SKU: 'PANT-003', Category: 'Pants', ItemName: 'Black Dress Pants', Count: 40, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1500.00, AmountPaid: 750.00 },
  
  // Blazers and Vests
  { SKU: 'BLAZER-001', Category: 'Blazers', ItemName: 'Navy Blazer', Count: 15, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1800.00, AmountPaid: 900.00 },
  { SKU: 'BLAZER-002', Category: 'Blazers', ItemName: 'Grey Sport Coat', Count: 12, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 1500.00, AmountPaid: 1500.00 },
  { SKU: 'VEST-001', Category: 'Vests', ItemName: 'Grey Waistcoat', Count: 15, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 600.00, AmountPaid: 300.00 },
  { SKU: 'VEST-002', Category: 'Vests', ItemName: 'Black Waistcoat', Count: 18, Location: 'Store', SupplierName: 'Elite Tailors', Cost: 650.00, AmountPaid: 650.00 },
  
  // Warehouse stock
  { SKU: 'SUIT-004', Category: 'Suits', ItemName: 'Light Grey Suit', Count: 30, Location: 'Warehouse', SupplierName: 'Elite Tailors', Cost: 4500.00, AmountPaid: 2250.00 },
  { SKU: 'SHIRT-004', Category: 'Shirts', ItemName: 'Pink Dress Shirt', Count: 60, Location: 'Warehouse', SupplierName: 'Fabric Masters', Cost: 1500.00, AmountPaid: 1500.00 },
];

async function seedFinances() {
  console.log('💰 Adding financial data...\n');
  
  const database = db.openDb();
  
  try {
    // Check if already has purchase data
    const existing = await db.allSql(database, 'SELECT COUNT(*) as count FROM PurchaseStock');
    if (existing[0].count > 0) {
      console.log('⚠️  Purchase data already exists. Skipping.');
      console.log(`   Current purchase records: ${existing[0].count}`);
      database.close();
      return;
    }

    console.log('Adding purchase transactions...');
    let totalCost = 0;
    let totalPaid = 0;
    
    for (const purchase of purchaseTransactions) {
      await db.runSql(database,
        'INSERT INTO PurchaseStock (SKU, Category, ItemName, Count, Location, SupplierName, Cost, AmountPaid) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [purchase.SKU, purchase.Category, purchase.ItemName, purchase.Count, purchase.Location, purchase.SupplierName, purchase.Cost, purchase.AmountPaid]
      );
      totalCost += purchase.Cost;
      totalPaid += purchase.AmountPaid;
    }
    
    const totalPending = totalCost - totalPaid;
    
    console.log(`✓ Added ${purchaseTransactions.length} purchase transactions`);

    // Update Finances table
    const currentFinances = await db.getSql(database, 'SELECT Revenue FROM Finances WHERE Id = 1');
    const revenue = currentFinances?.Revenue || 0;
    
    await db.runSql(database,
      'UPDATE Finances SET Cost = ?, PaymentPending = ? WHERE Id = 1',
      [totalCost, totalPending]
    );
    
    console.log('\n✅ Finances updated successfully!');
    console.log('\n📊 Financial Summary:');
    console.log(`   Revenue:          $${revenue.toFixed(2)}`);
    console.log(`   Cost:             $${totalCost.toFixed(2)}`);
    console.log(`   Payment Pending:  $${totalPending.toFixed(2)}`);
    console.log(`   Cash Flow:        $${(revenue - totalCost).toFixed(2)}`);
    console.log(`\n   Paid to Suppliers: $${totalPaid.toFixed(2)}`);
    console.log(`   Still Owed:        $${totalPending.toFixed(2)}`);
    
    // Show pending payments breakdown
    const pendingPayments = await db.allSql(database, 
      'SELECT SupplierName, SUM(Pending) as TotalPending FROM PurchaseStock WHERE Pending > 0 GROUP BY SupplierName ORDER BY TotalPending DESC'
    );
    
    if (pendingPayments.length > 0) {
      console.log('\n📋 Pending Payments by Supplier:');
      for (const payment of pendingPayments) {
        console.log(`   ${payment.SupplierName}: $${payment.TotalPending.toFixed(2)}`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error seeding finances:', error);
  } finally {
    database.close();
  }
}

// Run if executed directly
if (require.main === module) {
  seedFinances().catch(console.error);
}

module.exports = seedFinances;
