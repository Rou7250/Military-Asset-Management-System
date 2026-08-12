const prisma = require('../config/db');
const { logAction } = require('../services/auditService');
const { currentAvailable } = require('../services/inventoryService');

async function createTransfer(req, res) {
  try {
    const { sourceBaseId, destinationBaseId, equipmentTypeId, quantity } = req.body;


    if (!sourceBaseId || !destinationBaseId || !equipmentTypeId || !quantity) {
      return res.status(400).json({ message: 'sourceBaseId, destinationBaseId, equipmentTypeId and quantity are required.' });
    }
    if (Number(quantity) <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero.' });
    }
    if (Number(sourceBaseId) === Number(destinationBaseId)) {
      return res.status(400).json({ message: 'Source and destination base must be different.' });
    }

    const [source, destination, equipmentType] = await Promise.all([
      prisma.base.findUnique({ where: { id: Number(sourceBaseId) } }),
      prisma.base.findUnique({ where: { id: Number(destinationBaseId) } }),
      prisma.equipmentType.findUnique({ where: { id: Number(equipmentTypeId) } }),
    ]);
    if (!source) return res.status(404).json({ message: 'Source base not found.' });
    if (!destination) return res.status(404).json({ message: 'Destination base not found.' });
    if (!equipmentType) return res.status(404).json({ message: 'Equipment type not found.' });


    const available = await currentAvailable(Number(sourceBaseId), Number(equipmentTypeId));
    if (available < Number(quantity)) {
      return res.status(409).json({
        message: `Insufficient inventory at ${source.name}. Available: ${available}, requested: ${quantity}.`,
      });
    }


    const result = await prisma.$transaction(async (tx) => {

      const reCheck = await tx.$queryRawUnsafe(
        `SELECT
           COALESCE((SELECT SUM(quantity) FROM purchases WHERE base_id = $1 AND equipment_type_id = $2), 0)
           + COALESCE((SELECT SUM(quantity) FROM transfers WHERE destination_base_id = $1 AND equipment_type_id = $2), 0)
           - COALESCE((SELECT SUM(quantity) FROM transfers WHERE source_base_id = $1 AND equipment_type_id = $2), 0)
           - COALESCE((SELECT SUM(quantity) FROM assignments WHERE base_id = $1 AND equipment_type_id = $2), 0)
           - COALESCE((SELECT SUM(quantity) FROM expenditures WHERE base_id = $1 AND equipment_type_id = $2), 0)
           AS available`,
        Number(sourceBaseId),
        Number(equipmentTypeId)
      );
      const availNow = Number(reCheck[0]?.available ?? 0);
      if (availNow < Number(quantity)) {
        throw new Error('INSUFFICIENT_INVENTORY');
      }

      const transfer = await tx.transfer.create({
        data: {
          sourceBaseId: Number(sourceBaseId),
          destinationBaseId: Number(destinationBaseId),
          equipmentTypeId: Number(equipmentTypeId),
          quantity: Number(quantity),
          status: 'COMPLETED',
          initiatedById: req.user.userId,
        },
      });

      await logAction(
        {
          userId: req.user.userId,
          action: 'TRANSFER',
          details: `Transferred ${quantity} x ${equipmentType.name} from ${source.name} to ${destination.name}`,
        },
        tx
      );

      return transfer;
    });

    res.status(201).json(result);
  } catch (err) {
    if (err.message === 'INSUFFICIENT_INVENTORY') {
      return res.status(409).json({ message: 'Insufficient inventory (concurrent update detected). Transfer rolled back.' });
    }
    console.error(err);
    res.status(500).json({ message: 'Transfer failed and was rolled back.' });
  }
}

async function listTransfers(req, res) {
  try {
    const { baseId, equipmentTypeId, startDate, endDate } = req.query;
    const where = {};
    if (req.user.role === 'BASE_COMMANDER') {
      where.OR = [{ sourceBaseId: req.user.baseId }, { destinationBaseId: req.user.baseId }];
    } else if (baseId) {
      where.OR = [{ sourceBaseId: Number(baseId) }, { destinationBaseId: Number(baseId) }];
    }
    if (equipmentTypeId) where.equipmentTypeId = Number(equipmentTypeId);
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const transfers = await prisma.transfer.findMany({
      where,
      include: {
        sourceBase: true,
        destinationBase: true,
        equipmentType: true,
        initiatedBy: { select: { username: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json(transfers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch transfers.' });
  }
}

async function getTransfer(req, res) {
  try {
    const transfer = await prisma.transfer.findUnique({
      where: { id: Number(req.params.id) },
      include: { sourceBase: true, destinationBase: true, equipmentType: true, initiatedBy: { select: { username: true } } },
    });
    if (!transfer) return res.status(404).json({ message: 'Transfer not found.' });
    if (
      req.user.role === 'BASE_COMMANDER' &&
      transfer.sourceBaseId !== req.user.baseId &&
      transfer.destinationBaseId !== req.user.baseId
    ) {
      return res.status(403).json({ message: 'Access Denied: Insufficient authorization level.' });
    }
    res.status(200).json(transfer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch transfer.' });
  }
}

module.exports = { createTransfer, listTransfers, getTransfer };
