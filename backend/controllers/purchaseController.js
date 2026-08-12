const prisma = require('../config/db');
const { logAction } = require('../services/auditService');

async function createPurchase(req, res) {
  try {
    const { baseId, equipmentTypeId, quantity, date } = req.body;
    if (!baseId || !equipmentTypeId || !quantity) {
      return res.status(400).json({ message: 'baseId, equipmentTypeId and quantity are required.' });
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

    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.create({
        data: {
          baseId: Number(baseId),
          equipmentTypeId: Number(equipmentTypeId),
          quantity: Number(quantity),
          purchasedById: req.user.userId,
          createdAt: date ? new Date(date) : undefined,
        },
      });
      await logAction(
        {
          userId: req.user.userId,
          action: 'PURCHASE',
          details: `Purchased ${quantity} x ${equipmentType.name} for ${base.name}`,
        },
        tx
      );
      return purchase;
    });

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create purchase.' });
  }
}

async function listPurchases(req, res) {
  try {
    const { baseId, equipmentTypeId, startDate, endDate } = req.query;
    const scopedBaseId = req.user.role === 'BASE_COMMANDER' ? req.user.baseId : baseId;

    const where = {};
    if (scopedBaseId) where.baseId = Number(scopedBaseId);
    if (equipmentTypeId) where.equipmentTypeId = Number(equipmentTypeId);
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const purchases = await prisma.purchase.findMany({
      where,
      include: { base: true, equipmentType: true, purchasedBy: { select: { username: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json(purchases);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch purchases.' });
  }
}

async function getPurchase(req, res) {
  try {
    const purchase = await prisma.purchase.findUnique({
      where: { id: Number(req.params.id) },
      include: { base: true, equipmentType: true, purchasedBy: { select: { username: true } } },
    });
    if (!purchase) return res.status(404).json({ message: 'Purchase not found.' });
    if (req.user.role === 'BASE_COMMANDER' && purchase.baseId !== req.user.baseId) {
      return res.status(403).json({ message: 'Access Denied: Insufficient authorization level.' });
    }
    res.status(200).json(purchase);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch purchase.' });
  }
}

module.exports = { createPurchase, listPurchases, getPurchase };
