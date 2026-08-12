const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authorizeRoles, enforceBaseScope } = require('../middlewares/rbacMiddleware');
const { createExpenditure, listExpenditures, getExpenditure } = require('../controllers/expenditureController');

router.use(authenticateToken);
router.post('/', authorizeRoles('ADMIN', 'BASE_COMMANDER'), enforceBaseScope, createExpenditure);
router.get('/', enforceBaseScope, listExpenditures);
router.get('/:id', getExpenditure);

module.exports = router;
