const prisma = require('../config/db');
const { computeBalances } = require('../services/inventoryService');


async function listAssets(req, res) {
  try {
    const { baseId, equipmentTypeId } = req.query;

    const baseWhere = req.user.role === 'BASE_COMMANDER' ? { id: req.user.baseId } : baseId ? { id: Number(baseId) } : {};
    const bases = await prisma.base.findMany({ where: baseWhere });
    const equipWhere = equipmentTypeId ? { id: Number(equipmentTypeId) } : {};
    const equipmentTypes = await prisma.equipmentType.findMany({ where: equipWhere });

    const results = [];
    for (const base of bases) {
      for (const eq of equipmentTypes) {
        const balances = await computeBalances({ baseId: base.id, equipmentTypeId: eq.id });
        if (balances.closingBalance !== 0 || balances.purchases > 0) {
          results.push({
            baseId: base.id,
            baseName: base.name,
            equipmentTypeId: eq.id,
            equipmentName: eq.name,
            category: eq.category,
            closingBalance: balances.closingBalance,
          });
        }
      }
    }
    res.status(200).json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch assets.' });
  }
}


async function getAssetDetail(req, res) {
  try {
    const equipmentTypeId = Number(req.params.id);
    const eq = await prisma.equipmentType.findUnique({ where: { id: equipmentTypeId } });
    if (!eq) return res.status(404).json({ message: 'Equipment type not found.' });

    const baseId = req.user.role === 'BASE_COMMANDER' ? req.user.baseId : req.query.baseId;
    const balances = await computeBalances({ baseId, equipmentTypeId });
    res.status(200).json({ equipmentType: eq, balances });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch asset detail.' });
  }
}


async function dashboard(req, res) {
  try {
    const { equipmentTypeId, startDate, endDate } = req.query;
    const baseId = req.user.role === 'BASE_COMMANDER' ? req.user.baseId : req.query.baseId;

    const balances = await computeBalances({ baseId, equipmentTypeId, startDate, endDate });


    const baseWhere = req.user.role === 'BASE_COMMANDER' ? { id: req.user.baseId } : {};
    const bases = await prisma.base.findMany({ where: baseWhere });
    const equipmentTypes = await prisma.equipmentType.findMany();

    const byBase = [];
    for (const base of bases) {
      const b = await computeBalances({ baseId: base.id, equipmentTypeId, startDate, endDate });
      byBase.push({ baseId: base.id, baseName: base.name, closingBalance: b.closingBalance });
    }

    const byCategory = [];
    for (const eq of equipmentTypes) {
      const b = await computeBalances({ baseId, equipmentTypeId: eq.id, startDate, endDate });
      byCategory.push({ category: eq.category, equipmentName: eq.name, closingBalance: b.closingBalance });
    }

    res.status(200).json({ ...balances, charts: { byBase, byCategory } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to compute dashboard.' });
  }
}

module.exports = { listAssets, getAssetDetail, dashboard };
