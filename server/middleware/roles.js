function requireRole(role) {
  return (req, res, next) => {
    if (req.session?.userRole === role) {
      return next();
    }
    return res.status(403).json({ message: 'Bu işlem için yetkiniz yok.' });
  };
}

module.exports = { requireRole };