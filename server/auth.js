const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const { JWT_SECRET } = process.env;
const JWT_EXPIRES = '24h';

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set in .env and be at least 32 characters long.');
  process.exit(1);
}

const hashPassword = password => bcrypt.hash(password, 10);
const comparePassword = (password, hash) => bcrypt.compare(password, hash);

function generateToken(user) {
  const payload = { id: user.Id, username: user.Username, name: user.Name, role: user.Role };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
  return next();
}

function onlyAdmin(req, res, next) {
  if (req.user.role !== 'Admin') return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  return next();
}

module.exports = { hashPassword, comparePassword, generateToken, requireAuth, requireAdmin: [requireAuth, onlyAdmin] };
