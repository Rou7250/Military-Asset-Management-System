const prisma = require('../config/db');
const { logAction } = require('../services/auditService');
const { currentAvailable } = require('../services/inventoryService');

async function createAssignment(req, res) {
  try {
    const { baseId, equipmentTypeId, quantity, assignee, date } = req.body;
    if (!baseId || !equipmentTypeId || !quantity || !assignee) {
      return res.status(400).json({ message: 'baseId, equipmentTypeId, quantity and assignee are required.' });
    }
    if (Number(quantity) <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero.' });
    }

    const [base, equipmentType] = await Promise.all([
      prisma.base.findUnique({ where: { id: Number(baseId) } }),
      prisma.equipmentType.findUnique({ where: { id: Number(equipmentTypeId) } }),
    ]);
    if (!base) return res.status(404).json({ message: 'Base not found.' });
    if (!equipmentType) return res.status(404).json({ message: 'Equipment type not found.' });

    const available = await currentAvailable(Number(baseId), Number(equipmentTypeId));
    if (available < Number(quantity)) {
      return res.status(409).json({ message: `Insufficient inventory. Available: ${available}, requested: ${quantity}.` });
    }

    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.assignment.create({
        data: {
          baseId: Number(baseId),
          equipmentTypeId: Number(equipmentTypeId),
          quantity: Number(quantity),
          assignee,
          assignedById: req.user.userId,
          assignedAt: date ? new Date(date) : undefined,
        },
      });
      await logAction(
        {
          userId: req.user.userId,
          action: 'ASSIGNMENT',
          details: `Assigned ${quantity} x ${equipmentType.name} to ${assignee} at ${base.name}`,
        },
        tx
      );
      return assignment;
    });

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create assignment.' });
  }
}

async function listAssignments(req, res) {
  try {
    const { baseId, equipmentTypeId } = req.query;
    const scopedBaseId = req.user.role === 'BASE_COMMANDER' ? req.user.baseId : baseId;
    const where = {};
    if (scopedBaseId) where.baseId = Number(scopedBaseId);
    if (equipmentTypeId) where.equipmentTypeId = Number(equipmentTypeId);

    const assignments = await prisma.assignment.findMany({
      where,
      include: { base: true, equipmentType: true, assignedBy: { select: { username: true } } },
      orderBy: { assignedAt: 'desc' },
    });
    res.status(200).json(assignments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch assignments.' });
  }
}

async function getAssignment(req, res) {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: Number(req.params.id) },
      include: { base: true, equipmentType: true, assignedBy: { select: { username: true } } },
    });
    if (!assignment) return res.status(404).json({ message: 'Assignment not found.' });
    if (req.user.role === 'BASE_COMMANDER' && assignment.baseId !== req.user.baseId) {
      return res.status(403).json({ message: 'Access Denied: Insufficient authorization level.' });
    }
    res.status(200).json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch assignment.' });
  }
}

module.exports = { createAssignment, listAssignments, getAssignment };
