const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const JWT_SECRET = process.env.JWT_SECRET || 'change_this_secret';
const JWT_EXPIRES = '24h';

// In production, require a properly set JWT_SECRET to avoid insecure tokens
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change_this_secret')) {
  console.error('FATAL: JWT_SECRET is not set properly. Set process.env.JWT_SECRET in production.');
  // Exit so the server doesn't run with an insecure default secret
  process.exit(1);
}

async function hashPassword(password) {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function generateToken(user) {
  // include minimal user payload
  const payload = { id: user.Id || user.id, username: user.Username || user.username, name: user.Name || user.name, role: user.Role || user.role };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// Express middleware
function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (process.env.DEBUG_AUTH === 'true') console.log('requireAuth: Authorization header:', req.headers.authorization ? '[present]' : '[missing]');
  if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ success: false, message: 'Authentication required' });
  const token = auth.split(' ')[1];
  try {
    const payload = verifyToken(token);
    if (process.env.DEBUG_AUTH === 'true') console.log('requireAuth: token verified, payload:', payload);
    req.user = payload;
    return next();
  } catch (e) {
    if (process.env.DEBUG_AUTH === 'true') console.error('requireAuth: token verification failed:', e && e.message);
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
  if (req.user.role !== 'Admin') return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  return next();
}

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  requireAuth,
  requireAdmin
};
