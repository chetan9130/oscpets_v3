const mongoose = require("mongoose");

const petSchema = new mongoose.Schema({
    name: String,
    type: String,         // Dog, Cat, Bird, etc.
    breed: String,
    age: String,          // Can be calculated or text
    gender: String,
    dob: String,          // Date of birth
    weight: String,       // Weight in kg
    location: String,
    description: String,
    vaccinated: { type: Boolean, default: false },
    dewormed: { type: Boolean, default: false },
    medicalNotes: String,
    photo: String,        // Path to the pet's photo
    ownerId: String,      // User ID of the owner
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Pet", petSchema);