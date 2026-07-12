const mongoose = require('mongoose');
const { Schema } = mongoose;
const VetSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
    mobile: { type: String, required: true },
    experience: { type: Number, required: true },
    idProof: { type: String, required: true },
    license: { type: String, required: true },
    photo: { type: String, required: true },
    agentId: { type: Schema.Types.ObjectId, ref: "Agent", default: null },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "inactive"
    },
    fee: {
      type: Number,
      default: 500
    }
}, { timestamps: true });
const Vet = mongoose.model('Vet', VetSchema);
module.exports = Vet;