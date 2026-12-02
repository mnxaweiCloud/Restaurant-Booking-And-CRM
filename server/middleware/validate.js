/**
 * Lightweight request validation helpers.
 */
function requireFields(fields) {
  return (req, res, next) => {
    const missing = fields.filter((field) => {
      const val = req.body[field];
      return val === undefined || val === null || String(val).trim() === '';
    });
    if (missing.length > 0) {
      return res.status(400).json({
        error: `Missing required field(s): ${missing.join(', ')}`,
      });
    }
    next();
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

module.exports = { requireFields, isValidEmail };
