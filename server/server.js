// Minimal Express server with basic API endpoints
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const path = require('path');
const cors = require('cors');

const db = require('./db');
const auth = require('./auth');

const app = express();

// Environment configuration
const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173', 'http://localhost:3000'];

// Security: Ensure JWT_SECRET is set
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET must be set in .env file and be at least 32 characters long!');
  process.exit(1);
}

// Middleware
app.use(express.json({ limit: '10mb' }));

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    
    // In production, check against allowed origins
    if (NODE_ENV === 'production') {
      if (ALLOWED_ORIGINS.includes(origin) || ALLOWED_ORIGINS.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    } else {
      // In development, allow all origins
      callback(null, true);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  if (NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Request logging in production
if (NODE_ENV === 'production') {
  app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path} - ${req.ip}`);
    next();
  });
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// POST /api/login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ success: false, message: 'Username and password required' });
  const database = db.openDb();
  try {
    const user = await db.getSql(database, 'SELECT * FROM User WHERE Username = ?', [username]);
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    const ok = await auth.comparePassword(password, user.Password);
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    const token = auth.generateToken(user);
    // log login
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [user.Name, user.Role, 'Logged in']);
  // Optionally log token issuance for debugging (enable by setting DEBUG_AUTH=true)
  if (process.env.DEBUG_AUTH === 'true') console.log('Issued token for user', user.Username, token);
  return res.json({ success: true, token, user: { id: user.Id, name: user.Name, username: user.Username, role: user.Role } });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// POST /api/logout
app.post('/api/logout', auth.requireAuth, async (req, res) => {
  const database = db.openDb();
  try {
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, 'Logged out']);
    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// GET /api/inventory
app.get('/api/inventory', auth.requireAuth, async (req, res) => {
  const { location, lowStock } = req.query;
  const database = db.openDb();
  try {
    let sql = 'SELECT * FROM Inventory';
    const params = [];
    const conditions = [];
    if (location) {
      conditions.push('Location = ?');
      params.push(location);
    }
    if (lowStock === 'true') {
      conditions.push('Count < 10');
    }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY Category, ItemName';
    const rows = await db.allSql(database, sql, params);
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// POST /api/purchase-stock (Admin only) - basic implementation
app.post('/api/purchase-stock', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const body = req.body || {};
  const required = ['SKU', 'Category', 'ItemName', 'Count', 'Location', 'SupplierName', 'Cost'];
  const missing = required.filter(r => body[r] === undefined || body[r] === null);
  if (missing.length) {
    return res.status(400).json({ success: false, message: 'Validation error', errors: missing.map(m => `Field '${m}' is required`) });
  }
  // Validate Location exact values
  if (!['Store', 'Warehouse'].includes(body.Location)) {
    return res.status(400).json({ success: false, message: "Location must be 'Store' or 'Warehouse'" });
  }

  const database = db.openDb();
  try {
    // Begin transaction
    await db.runSql(database, 'BEGIN TRANSACTION');
    
    try {
      // Insert purchase record
      await db.runSql(database, 'INSERT INTO PurchaseStock (SKU, Category, ItemName, Count, Location, SupplierName, Cost, AmountPaid) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', 
        [body.SKU, body.Category, body.ItemName, body.Count, body.Location, body.SupplierName, body.Cost, body.AmountPaid || 0]);
      
      // Update inventory: try to update existing SKU with matching location, otherwise insert new record
      const inv = await db.getSql(database, 'SELECT * FROM Inventory WHERE SKU = ? AND Location = ?', [body.SKU, body.Location]);
      
      if (inv) {
        await db.runSql(database, 'UPDATE Inventory SET Count = Count + ?, LastModified = CURRENT_TIMESTAMP WHERE SKU = ? AND Location = ?', 
          [body.Count, body.SKU, body.Location]);
      } else {
        // Check if SKU exists at all (any location)
        const anyInv = await db.getSql(database, 'SELECT * FROM Inventory WHERE SKU = ?', [body.SKU]);
        
        if (anyInv && anyInv.Location !== body.Location) {
          // SKU exists but in different location
          if (body.Cost === 0) {
            // This is a migration, not a purchase - update location instead of insert
            await db.runSql(database, 'UPDATE Inventory SET Location = ?, Count = Count + ?, LastModified = CURRENT_TIMESTAMP WHERE SKU = ?', 
              [body.Location, body.Count, body.SKU]);
          } else {
            // Real purchase - can't have same SKU in two locations with current schema
            throw new Error(`SKU ${body.SKU} already exists in ${anyInv.Location}. Cannot add to ${body.Location} with current database schema.`);
          }
        } else {
          // Insert minimal inventory record
          await db.runSql(database, 'INSERT INTO Inventory (SKU, Category, ItemName, Count, Location, Price, SupplierName) VALUES (?, ?, ?, ?, ?, ?, ?)', 
            [body.SKU, body.Category, body.ItemName, body.Count, body.Location, body.Price || 0, body.SupplierName]);
        }
      }
      
      // Update finances only if Cost > 0 (skip for internal migrations)
      if (body.Cost > 0) {
        const financeRecord = await db.getSql(database, 'SELECT * FROM Finances WHERE Id = 1');
        if (financeRecord) {
          await db.runSql(database, 'UPDATE Finances SET Cost = Cost + ?, PaymentPending = PaymentPending + ? WHERE Id = 1', 
            [body.Cost, (body.Cost - (body.AmountPaid || 0))]);
        } else {
          // Create default finance record if missing
          await db.runSql(database, 'INSERT INTO Finances (Id, Revenue, Cost, PaymentPending) VALUES (1, 0, ?, ?)', 
            [body.Cost, (body.Cost - (body.AmountPaid || 0))]);
        }
      }
      
      // Log action
      await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', 
        [req.user.name, req.user.role, `Added stock: SKU ${body.SKU} Count ${body.Count} to ${body.Location}`]);
      
      // Commit transaction
      await db.runSql(database, 'COMMIT');
      
      return res.status(201).json({ success: true, message: 'Stock added successfully' });
    } catch (e) {
      console.error('Purchase stock transaction error:', e);
      await db.runSql(database, 'ROLLBACK');
      throw e;
    }
  } catch (e) {
    console.error('Purchase stock error:', e.message);
    return res.status(500).json({ success: false, message: 'Internal server error: ' + e.message });
  } finally {
    database.close();
  }
});

// GET /api/sales (Auth required) - get all sales records
app.get('/api/sales', auth.requireAuth, async (req, res) => {
  console.log('📊 GET /api/sales called with query:', req.query);
  const database = db.openDb();
  try {
    // Query params: q, limit, offset, sort
    const q = req.query.q ? req.query.q.trim() : '';
    const limit = Math.min(parseInt(req.query.limit, 10) || 200, 1000); // cap limit
    const offset = parseInt(req.query.offset, 10) || 0;
    const sortRaw = req.query.sort || 'Timestamp:desc';

    // Allow only safe sort columns and directions
    const allowedSortCols = ['Timestamp', 'FinalPrice', 'Price', 'ItemName', 'Category', 'SalesRepName', 'Id'];
    let [sortCol, sortDir] = sortRaw.split(':');
    if (!allowedSortCols.includes(sortCol)) sortCol = 'Timestamp';
    sortDir = (sortDir && sortDir.toLowerCase() === 'asc') ? 'ASC' : 'DESC';

    const where = [];
    const params = [];

    if (q) {
      const like = `%${q}%`;
      where.push('CAST(Id AS TEXT) LIKE ?');
      params.push(like);
    }

    const whereSql = where.length ? (' WHERE ' + where.join(' AND ')) : '';

    // Get total count for pagination
    const countRow = await db.getSql(database, 'SELECT COUNT(*) as total FROM Sales' + whereSql, params);
    const total = countRow ? (countRow.total || 0) : 0;

    const sql = `SELECT * FROM Sales ${whereSql} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`;
    const rows = await db.allSql(database, sql, [...params, limit, offset]);

    console.log(`📊 Returning ${rows.length} sales out of ${total} total`);
    return res.json({ success: true, data: rows, total, limit, offset });
  } catch (e) {
    console.error('Failed to fetch sales:', e);
    return res.status(500).json({ success: false, message: 'Failed to fetch sales' });
  } finally {
    database.close();
  }
});

// POST /api/sales (Auth required) - complete sale with loyalty support
app.post('/api/sales', auth.requireAuth, async (req, res) => {
  const body = req.body || {};
  if (!body.salesRepName || !Array.isArray(body.items) || body.items.length === 0) {
    return res.status(400).json({ success: false, message: 'Invalid sale payload' });
  }
  
  const database = db.openDb();
  try {
    const result = await new Promise((resolve, reject) => {
      database.serialize(async () => {
        try {
          await db.runSql(database, 'BEGIN TRANSACTION;');
          
          let subtotal = 0;
          const totalPointsApplied = body.pointsApplied || 0;
          const totalDiscount = body.discount || 0;
          
          // Validate customer and points if provided
          if (body.customerId && totalPointsApplied > 0) {
            const customer = await db.getSql(database, 'SELECT * FROM LoyaltyCustomers WHERE CustId = ?', [body.customerId]);
            if (!customer) throw new Error('Customer not found');
            if (customer.LoyaltyPoints < totalPointsApplied) throw new Error('Insufficient loyalty points');
          }
          
          // Process each item
          for (const item of body.items) {
            const inv = await db.getSql(database, 'SELECT * FROM Inventory WHERE SKU = ? AND Location = ?', [item.SKU, 'Store']);
            if (!inv) throw new Error(`SKU ${item.SKU} not found in Store`);
            if (inv.Count < item.quantity) throw new Error(`Insufficient stock for ${item.ItemName} (SKU: ${item.SKU})`);
            
            const price = item.price || inv.Price;
            const qty = item.quantity || 1;
            const itemSubtotal = price * qty;
            subtotal += itemSubtotal;
            
            // Insert sale record (discount will be applied at transaction level)
            await db.runSql(database, 
              'INSERT INTO Sales (SalesRepName, SKU, Category, ItemName, Price, CustomerId, PointsApplied, Discount, FinalPrice) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [
                body.salesRepName,
                item.SKU,
                item.Category || inv.Category,
                item.ItemName || inv.ItemName,
                itemSubtotal, // Store total for this line item
                body.customerId || null,
                null, // Points applied at transaction level, not per item
                0, // Discount applied at transaction level
                itemSubtotal // Will adjust final total below
              ]
            );
            
            // Decrement inventory
            await db.runSql(database, 
              'UPDATE Inventory SET Count = Count - ?, LastModified = CURRENT_TIMESTAMP WHERE SKU = ? AND Location = ?',
              [qty, item.SKU, 'Store']
            );
          }
          
          const finalTotal = subtotal - totalDiscount;
          
          // If this is a loyalty transaction, update the final sale record with discount
          if (totalDiscount > 0 || totalPointsApplied > 0) {
            // Update the last inserted sale with actual discount info
            await db.runSql(database,
              'UPDATE Sales SET PointsApplied = ?, Discount = ?, FinalPrice = Price - ? WHERE Id = (SELECT MAX(Id) FROM Sales)',
              [totalPointsApplied, totalDiscount, totalDiscount]
            );
          }
          
          // Update customer loyalty points
          if (body.customerId) {
            // Deduct used points
            if (totalPointsApplied > 0) {
              await db.runSql(database,
                'UPDATE LoyaltyCustomers SET LoyaltyPoints = LoyaltyPoints - ? WHERE CustId = ?',
                [totalPointsApplied, body.customerId]
              );
            }
            
            // Award new points (1 point per $1 spent)
            const pointsEarned = Math.floor(finalTotal);
            if (pointsEarned > 0) {
              await db.runSql(database,
                'UPDATE LoyaltyCustomers SET LoyaltyPoints = LoyaltyPoints + ? WHERE CustId = ?',
                [pointsEarned, body.customerId]
              );
            }
          }
          
          // Update finances
          await db.runSql(database, 'UPDATE Finances SET Revenue = Revenue + ? WHERE Id = 1', [finalTotal]);
          
          // Log action
          await db.runSql(database, 
            'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)',
            [req.user.name, req.user.role, `Sale: $${finalTotal.toFixed(2)} via ${body.paymentMethod || 'Cash'}${body.customerId ? ` (Customer #${body.customerId})` : ''}`]
          );
          
          await db.runSql(database, 'COMMIT;');
          resolve({ finalTotal, pointsApplied: totalPointsApplied, discount: totalDiscount });
        } catch (e) {
          await db.runSql(database, 'ROLLBACK;');
          reject(e);
        }
      });
    });
    
    return res.status(201).json({ 
      success: true, 
      message: 'Sale completed successfully',
      total: result.finalTotal,
      pointsApplied: result.pointsApplied,
      discount: result.discount
    });
  } catch (e) {
    console.error('Sale error:', e);
    return res.status(500).json({ success: false, message: e.message || 'Internal server error' });
  } finally {
    database.close();
  }
});

// Serve static client in production (if present)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  // If the request is intended for the API, skip the client fallback so API routes work
  if (req.path && req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), err => {
    if (err) return res.status(404).end();
  });
});

const start = async () => {
  try {
    await db.init();
    
    const server = app.listen(PORT, () => {
      console.log('='.repeat(50));
      console.log(`🚀 New Elegance Men's Wear Server`);
      console.log('='.repeat(50));
      console.log(`Environment: ${NODE_ENV}`);
      console.log(`Port: ${PORT}`);
      console.log(`Time: ${new Date().toISOString()}`);
      if (NODE_ENV === 'production') {
        console.log(`Allowed Origins: ${ALLOWED_ORIGINS.join(', ')}`);
      }
      console.log('='.repeat(50));
      console.log(`✓ Server is ready and listening`);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);
      server.close(() => {
        console.log('✓ HTTP server closed');
        console.log('✓ Shutdown complete');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error('Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (e) {
    console.error('Failed to start server:', e);
    process.exit(1);
  }
};

start();

// -------------------- Additional Admin/User/Customer/Logs Endpoints --------------------

// GET /api/users (Admin only)
app.get('/api/users', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const database = db.openDb();
  try {
    const rows = await db.allSql(database, 'SELECT Id as id, Name as name, Username as username, Role as role FROM User ORDER BY Id');
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// POST /api/inventory (Admin only) - create inventory record directly
app.post('/api/inventory', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const { SKU, Category, ItemName, Count, Location, Price, SupplierName } = req.body || {}
  if (!SKU || !Category || !ItemName || typeof Count !== 'number' || !Location || typeof Price !== 'number') return res.status(400).json({ success: false, message: 'Validation error' })
  if (!['Store', 'Warehouse'].includes(Location)) return res.status(400).json({ success: false, message: "Location must be 'Store' or 'Warehouse'" })
  const database = db.openDb();
  try {
    const exists = await db.getSql(database, 'SELECT SKU FROM Inventory WHERE SKU = ? AND Location = ?', [SKU, Location]);
    if (exists) return res.status(400).json({ success: false, message: 'Inventory SKU already exists for this location' });
    const info = await db.runSql(database, 'INSERT INTO Inventory (SKU, Category, ItemName, Count, Location, Price, SupplierName) VALUES (?, ?, ?, ?, ?, ?, ?)', [SKU, Category, ItemName, Count, Location, Price, SupplierName || '']);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Created inventory SKU ${SKU} loc ${Location}`]);
    return res.status(201).json({ success: true, message: 'Inventory created', sku: SKU });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally { database.close(); }
});

// PUT /api/inventory/:sku (Admin only) - update inventory fields for SKU (location optional)
app.put('/api/inventory/:sku', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const sku = req.params.sku;
  const body = req.body || {};
  const database = db.openDb();
  try {
    const inv = await db.getSql(database, 'SELECT * FROM Inventory WHERE SKU = ?', [sku]);
    if (!inv) return res.status(404).json({ success: false, message: 'Inventory not found' });
    const fields = [];
    const params = [];
    if (body.ItemName !== undefined) { fields.push('ItemName = ?'); params.push(body.ItemName) }
    if (body.Category !== undefined) { fields.push('Category = ?'); params.push(body.Category) }
    if (body.Count !== undefined) { fields.push('Count = ?'); params.push(body.Count) }
    if (body.Location !== undefined) { fields.push('Location = ?'); params.push(body.Location) }
    if (body.Price !== undefined) { fields.push('Price = ?'); params.push(body.Price) }
    if (body.SupplierName !== undefined) { fields.push('SupplierName = ?'); params.push(body.SupplierName) }
    if (!fields.length) return res.status(400).json({ success: false, message: 'No updatable fields provided' });
    params.push(sku);
    await db.runSql(database, `UPDATE Inventory SET ${fields.join(', ')}, LastModified = CURRENT_TIMESTAMP WHERE SKU = ?`, params);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Updated inventory SKU ${sku}`]);
    return res.json({ success: true, message: 'Inventory updated' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally { database.close(); }
});

// DELETE /api/inventory/:sku (Admin only)
app.delete('/api/inventory/:sku', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const sku = req.params.sku;
  const database = db.openDb();
  try {
    const inv = await db.getSql(database, 'SELECT SKU FROM Inventory WHERE SKU = ?', [sku]);
    if (!inv) return res.status(404).json({ success: false, message: 'Inventory not found' });
    await db.runSql(database, 'DELETE FROM Inventory WHERE SKU = ?', [sku]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Deleted inventory SKU ${sku}`]);
    return res.json({ success: true, message: 'Inventory deleted' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally { database.close(); }
});

// POST /api/users (Admin only) - create Sales user only
app.post('/api/users', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const { name, username, password, role } = req.body || {};
  if (!name || !username || !password || !role) return res.status(400).json({ success: false, message: 'Validation error', errors: ['name, username, password, role are required'] });
  if (role !== 'Sales') return res.status(400).json({ success: false, message: "Role must be 'Sales'" });
  const database = db.openDb();
  try {
    const exists = await db.getSql(database, 'SELECT Id FROM User WHERE Username = ?', [username]);
    if (exists) return res.status(400).json({ success: false, message: 'Username already exists' });
    const hash = await auth.hashPassword(password);
    const info = await db.runSql(database, 'INSERT INTO User (Name, Role, Username, Password) VALUES (?, ?, ?, ?)', [name, role, username, hash]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Created user: ${username} (${role})`]);
    return res.status(201).json({ success: true, message: 'User created successfully', userId: info.lastID });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// DELETE /api/users/:id (Admin only)
app.delete('/api/users/:id', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ success: false, message: 'Invalid user id' });
  const database = db.openDb();
  try {
    const user = await db.getSql(database, 'SELECT * FROM User WHERE Id = ?', [id]);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    // Cannot delete self
    if (req.user.id === id) return res.status(400).json({ success: false, message: 'Cannot delete self' });
    // If deleting an Admin, ensure more than one admin exists
    if (user.Role === 'Admin') {
      const admins = await db.getSql(database, "SELECT COUNT(*) as cnt FROM User WHERE Role = 'Admin'");
      if (admins && admins.cnt <= 1) return res.status(400).json({ success: false, message: 'Cannot delete the only Admin user' });
    }
    await db.runSql(database, 'DELETE FROM User WHERE Id = ?', [id]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Deleted user id ${id}`]);
    return res.json({ success: true, message: 'User deleted successfully' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// GET /api/customers (Auth required)
app.get('/api/customers', auth.requireAuth, async (req, res) => {
  const database = db.openDb();
  try {
    const rows = await db.allSql(database, 'SELECT CustId as custId, Name as name, Phone as phone, Email as email, LoyaltyPoints as loyaltyPoints, MemberSince as memberSince FROM LoyaltyCustomers ORDER BY LoyaltyPoints DESC');
    return res.json({ success: true, data: rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// POST /api/customers (Auth required)
app.post('/api/customers', auth.requireAuth, async (req, res) => {
  const { name, phone, email } = req.body || {};
  if (!name) return res.status(400).json({ success: false, message: "Field 'name' is required" });
  const database = db.openDb();
  try {
    const info = await db.runSql(database, 'INSERT INTO LoyaltyCustomers (Name, Phone, Email) VALUES (?, ?, ?)', [name, phone || null, email || null]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Created customer: ${name} id ${info.lastID}`]);
    return res.status(201).json({ success: true, message: 'Customer added successfully', custId: info.lastID });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// PUT /api/customers/:id/points (Admin only)
app.put('/api/customers/:id/points', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const custId = parseInt(req.params.id, 10);
  const { pointsChange, reason } = req.body || {};
  if (!custId || typeof pointsChange !== 'number' || !reason) return res.status(400).json({ success: false, message: 'Invalid request' });
  const database = db.openDb();
  try {
    const cust = await db.getSql(database, 'SELECT LoyaltyPoints FROM LoyaltyCustomers WHERE CustId = ?', [custId]);
    if (!cust) return res.status(404).json({ success: false, message: 'Customer not found' });
    const newBalance = cust.LoyaltyPoints + pointsChange;
    if (newBalance < 0) return res.status(400).json({ success: false, message: 'Cannot subtract more points than available' });
    await db.runSql(database, 'UPDATE LoyaltyCustomers SET LoyaltyPoints = ? WHERE CustId = ?', [newBalance, custId]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Updated points for customer ${custId}: change ${pointsChange} reason: ${reason}`]);
    return res.json({ success: true, message: 'Points updated successfully', newBalance });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// DELETE /api/customers/:id (Admin only)
app.delete('/api/customers/:id', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const custId = parseInt(req.params.id, 10);
  if (!custId) return res.status(400).json({ success: false, message: 'Invalid customer id' });
  const database = db.openDb();
  try {
    const cust = await db.getSql(database, 'SELECT CustId FROM LoyaltyCustomers WHERE CustId = ?', [custId]);
    if (!cust) return res.status(404).json({ success: false, message: 'Customer not found' });
    await db.runSql(database, 'DELETE FROM LoyaltyCustomers WHERE CustId = ?', [custId]);
    await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Deleted customer ${custId}`]);
    return res.json({ success: true, message: 'Customer removed successfully' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// GET /api/logs (Admin only)
app.get('/api/logs', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const { startDate, endDate, userName, role, limit = 100, offset = 0 } = req.query;
  const database = db.openDb();
  try {
    const conditions = [];
    const params = [];
    if (startDate) { conditions.push('Timestamp >= ?'); params.push(startDate); }
    if (endDate) { conditions.push('Timestamp <= ?'); params.push(endDate); }
    if (userName) { conditions.push('Name = ?'); params.push(userName); }
    if (role) { conditions.push('Role = ?'); params.push(role); }
    let sql = 'SELECT Id as id, Name as name, Role as role, Action as action, Timestamp as timestamp FROM Log';
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY Timestamp DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10)); params.push(parseInt(offset, 10));
    const rows = await db.allSql(database, sql, params);
    const totalRow = await db.getSql(database, 'SELECT COUNT(*) as total FROM Log' + (conditions.length ? ' WHERE ' + conditions.join(' AND ') : ''), params.slice(0, params.length - 2));
    return res.json({ success: true, data: rows, total: totalRow ? totalRow.total : 0, limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// GET /api/finances (Admin only)
app.get('/api/finances', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const database = db.openDb();
  try {
    const fin = await db.getSql(database, 'SELECT * FROM Finances WHERE Id = 1');
    console.log('Finances query result:', fin);
    const pendingPayments = await db.allSql(database, 'SELECT Id as purchaseId, SupplierName as supplierName, Pending as amountPending, Timestamp as purchaseDate FROM PurchaseStock WHERE Pending > 0 ORDER BY Timestamp DESC');
    const recentExpenses = await db.allSql(database, 'SELECT Id as purchaseId, Timestamp as date, SupplierName as supplier, SKU, ItemName, Count, Cost, AmountPaid FROM PurchaseStock ORDER BY Timestamp DESC LIMIT 20');
    const responseData = { 
      success: true, 
      summary: { 
        revenue: fin?.Revenue || 0, 
        cost: fin?.Cost || 0, 
        paymentPending: fin?.PaymentPending || 0, 
        cashFlow: fin?.CashFlow || 0 
      }, 
      pendingPayments, 
      recentExpenses 
    };
    console.log('Sending finances response:', JSON.stringify(responseData.summary));
    return res.json(responseData);
  } catch (e) {
    console.error('Finances API error:', e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  } finally {
    database.close();
  }
});

// PUT /api/finances/payment (Admin only)
app.put('/api/finances/payment', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  const { purchaseId, amountPaid } = req.body || {};
  if (!purchaseId || typeof amountPaid !== 'number') return res.status(400).json({ success: false, message: 'Invalid request' });
  const database = db.openDb();
  try {
    await new Promise((resolve, reject) => {
      database.serialize(async () => {
        try {
          await db.runSql(database, 'BEGIN TRANSACTION;');
          const purchase = await db.getSql(database, 'SELECT Cost, AmountPaid FROM PurchaseStock WHERE Id = ?', [purchaseId]);
          if (!purchase) throw new Error('Purchase not found');
          const newAmountPaid = purchase.AmountPaid + amountPaid;
          if (newAmountPaid > purchase.Cost) throw new Error('Payment exceeds cost');
          await db.runSql(database, 'UPDATE PurchaseStock SET AmountPaid = ? WHERE Id = ?', [newAmountPaid, purchaseId]);
          // Recalculate PaymentPending for Finances
          const pendingRow = await db.getSql(database, 'SELECT SUM(Cost - AmountPaid) as pending FROM PurchaseStock');
          const pending = pendingRow && pendingRow.pending ? pendingRow.pending : 0;
          await db.runSql(database, 'UPDATE Finances SET PaymentPending = ? WHERE Id = 1', [pending]);
          await db.runSql(database, 'INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [req.user.name, req.user.role, `Recorded payment for purchase ${purchaseId} amount ${amountPaid}`]);
          await db.runSql(database, 'COMMIT;');
          resolve();
        } catch (e) {
          await db.runSql(database, 'ROLLBACK;');
          reject(e);
        }
      });
    });
    return res.json({ success: true, message: 'Payment recorded successfully' });
  } catch (e) {
    console.error(e);
    return res.status(400).json({ success: false, message: e.message || 'Internal server error' });
  } finally {
    database.close();
  }
});

// GET /api/company-name
app.get('/api/company-name', (req, res) => {
  res.json({ success: true, companyName: 'New Elegance Men\'s Wear' });
});

// GET /api/settings (deprecated - returns empty for compatibility)
app.get('/api/settings', auth.requireAuth, (req, res) => {
  res.json({ success: true, settings: {} });
});

