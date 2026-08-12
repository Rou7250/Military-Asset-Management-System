const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authorizeRoles } = require('../middlewares/rbacMiddleware');
const { listAuditLogs } = require('../controllers/auditController');

router.use(authenticateToken, authorizeRoles('ADMIN'));
router.get('/', listAuditLogs);

module.exports = router;
