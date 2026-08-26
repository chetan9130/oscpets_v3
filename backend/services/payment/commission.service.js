const CommissionConfig = require("../../models/CommissionConfig");

class CommissionService {
  constructor() {
    this.defaultRules = {
      STORE: { percentage: 10, fixedFee: 0, providerType: "vendor" },
      VET_APPOINTMENT: { percentage: 20, fixedFee: 0, providerType: "vet" },
      VIDEO_CONSULTATION: { percentage: 20, fixedFee: 0, providerType: "vet" },
      HOME_VISIT: { percentage: 20, fixedFee: 0, providerType: "vet" },
      DELIVERY: { percentage: 15, fixedFee: 0, providerType: "delivery_partner" },
      ADOPTION: { percentage: 10, fixedFee: 0, providerType: "service_provider" },
      BREEDING: { percentage: 15, fixedFee: 0, providerType: "service_provider" },
      OTHER: { percentage: 10, fixedFee: 0, providerType: "service_provider" },
    };
  }

  /**
   * Ensure default platform commission records exist in DB
   */
  async ensureDefaultConfigs() {
    try {
      for (const [moduleName, rule] of Object.entries(this.defaultRules)) {
        const existing = await CommissionConfig.findOne({ module: moduleName });
        if (!existing) {
          await CommissionConfig.create({
            module: moduleName,
            providerType: rule.providerType,
            percentage: rule.percentage,
            fixedFee: rule.fixedFee,
            isActive: true,
            description: `Default ${rule.percentage}% platform commission for ${moduleName}`,
          });
        }
      }
    } catch (err) {
      console.warn("⚠️ Non-fatal commission config seeding warning:", err.message);
    }
  }

  /**
   * Get active commission rule for a module and provider type
   */
  async getRule(moduleName, providerType) {
    try {
      const config = await CommissionConfig.findOne({
        module: moduleName,
        ...(providerType ? { providerType } : {}),
        isActive: true,
      }).lean();

      if (config) {
        return {
          percentage: config.percentage,
          fixedFee: config.fixedFee || 0,
        };
      }
    } catch (err) {
      console.warn("⚠️ Could not query CommissionConfig from DB:", err.message);
    }

    const fallback = this.defaultRules[moduleName] || { percentage: 10, fixedFee: 0 };
    return {
      percentage: fallback.percentage,
      fixedFee: fallback.fixedFee || 0,
    };
  }

  /**
   * Calculate commission and provider earnings from grossAmount
   * @param {Object} params
   * @param {number} params.grossAmount - Total amount paid by customer
   * @param {string} params.module - Module name (e.g. STORE, VET_APPOINTMENT)
   * @param {string} [params.providerType] - Provider type (e.g. vendor, vet)
   */
  async calculate({ grossAmount, module, providerType }) {
    const gross = Math.max(0, Number(grossAmount) || 0);
    const rule = await this.getRule(module, providerType);

    const commissionPercent = Math.min(100, Math.max(0, rule.percentage));
    const fixedFee = Math.max(0, rule.fixedFee || 0);

    const percentageCut = (gross * commissionPercent) / 100;
    const platformCommission = Math.min(gross, Math.round((percentageCut + fixedFee) * 100) / 100);
    const providerAmount = Math.max(0, Math.round((gross - platformCommission) * 100) / 100);

    return {
      grossAmount: gross,
      platformCommission,
      providerAmount,
      commissionPercentage: commissionPercent,
      fixedFee,
    };
  }
}

module.exports = new CommissionService();
