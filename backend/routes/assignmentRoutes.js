const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middlewares/authMiddleware');
const { authorizeRoles, enforceBaseScope } = require('../middlewares/rbacMiddleware');
const { createAssignment, listAssignments, getAssignment } = require('../controllers/assignmentController');

router.use(authenticateToken);
router.post('/', authorizeRoles('ADMIN', 'BASE_COMMANDER'), enforceBaseScope, createAssignment);
router.get('/', enforceBaseScope, listAssignments);
router.get('/:id', getAssignment);

module.exports = router;
