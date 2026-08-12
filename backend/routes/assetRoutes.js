const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { enforceBaseScope } = require('../middlewares/rbacMiddleware');
const { listAssets, getAssetDetail, dashboard } = require('../controllers/assetController');

router.use(authenticateToken, enforceBaseScope);
router.get('/dashboard', dashboard);
router.get('/:id', getAssetDetail);
router.get('/', listAssets);

module.exports = router;
