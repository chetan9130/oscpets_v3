const mongoose = require("mongoose");
const { Schema } = mongoose;

const vetSlotSchema = new Schema(
  {
    vetId: {
      type: Schema.Types.ObjectId,
      ref: "Vet",
      required: true,
    },
    date: {
      type: String, // "YYYY-MM-DD" format is simple and reliable for exact date matching
      required: true,
    },
    slots: {
      type: Map,
      of: Boolean,
      default: {},
    },
  },
  { timestamps: true }
);

// Compound index to ensure uniqueness of vet + date slots combination
vetSlotSchema.index({ vetId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("VetSlot", vetSlotSchema);
