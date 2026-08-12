const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authorizeRoles, enforceTransferScope } = require('../middlewares/rbacMiddleware');
const { createTransfer, listTransfers, getTransfer } = require('../controllers/transferController');

router.use(authenticateToken);
router.post('/', authorizeRoles('ADMIN', 'LOGISTICS_OFFICER', 'BASE_COMMANDER'), enforceTransferScope, createTransfer);
router.get('/', listTransfers);
router.get('/:id', getTransfer);

module.exports = router;
