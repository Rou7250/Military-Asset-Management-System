const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authorizeRoles, enforceBaseScope } = require('../middlewares/rbacMiddleware');
const { createPurchase, listPurchases, getPurchase } = require('../controllers/purchaseController');

router.use(authenticateToken);
router.post('/', authorizeRoles('ADMIN', 'LOGISTICS_OFFICER'), createPurchase);
router.get('/', enforceBaseScope, listPurchases);
router.get('/:id', getPurchase);

module.exports = router;
