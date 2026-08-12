
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access Denied: Insufficient authorization level.' });
    }
    next();
  };
}


function enforceBaseScope(req, res, next) {
  if (req.user.role === 'BASE_COMMANDER') {
    if (!req.user.baseId) {
      return res.status(403).json({ message: 'Access Denied: No base assigned to this account.' });
    }
    req.query.baseId = String(req.user.baseId);
    if (req.body && typeof req.body === 'object') {
      req.body.baseId = req.user.baseId;
    }
  }
  next();
}


function enforceTransferScope(req, res, next) {
  if (req.user.role === 'BASE_COMMANDER') {
    if (req.body.sourceBaseId && Number(req.body.sourceBaseId) !== req.user.baseId) {
      return res.status(403).json({ message: 'Access Denied: You may only transfer assets from your own base.' });
    }
    req.body.sourceBaseId = req.user.baseId;
  }
  next();
}

module.exports = { authorizeRoles, enforceBaseScope, enforceTransferScope };
