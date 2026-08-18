const express = require("express");
const router = express.Router();
const Pet = require("../models/Pets");
const upload = require("../middleware/upload");
const validate = require("../middleware/validate");
const schemas = require("../validators/schemas");

// Add a pet (with photo upload)
router.post("/pets", upload.single("photo"), validate(schemas.pet.create), async (req, res) => {
  try {
    let photo = "";
    if (req.file) {
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        try {
          const { uploadToCloudinary } = require("../config/cloudinary");
          const uploadResult = await uploadToCloudinary(req.file.buffer, "pets");
          photo = uploadResult.url;
        } catch (cloudinaryErr) {
          console.error("Cloudinary pet upload failed, falling back to base64:", cloudinaryErr);
          photo = upload.getBase64(req.file);
        }
      } else {
        photo = upload.getBase64(req.file);
      }
    }

    const petData = {
      ...req.body,
      photo,
      vaccinated: req.body.vaccinated === "true" || req.body.vaccinated === true,
      dewormed: req.body.dewormed === "true" || req.body.dewormed === true,
      postedForBreeding: req.body.postedForBreeding === "true" || req.body.postedForBreeding === true,
      isForSale: req.body.isForSale === "true" || req.body.isForSale === true,
      price: req.body.price ? Number(req.body.price) : 0,
      isForAdoption: req.body.isForAdoption === "true" || req.body.isForAdoption === true,
    };

    const pet = new Pet(petData);
    await pet.save();
    res.status(201).json({ message: "Pet added successfully", pet });
  } catch (err) {
    console.error("Add Pet Error:", err);
    res.status(500).json({ error: "Failed to add pet" });
  }
});

// Get all pets
router.get("/pets", async (req, res) => {
  try {
    const filter = {};
    if (req.query.isForSale !== undefined) {
      filter.isForSale = req.query.isForSale === "true";
    }
    if (req.query.isForAdoption !== undefined) {
      filter.isForAdoption = req.query.isForAdoption === "true";
    }
    if (req.query.ownerId !== undefined) {
      filter.ownerId = req.query.ownerId;
    }
    const pets = await Pet.find(filter).sort({ createdAt: -1 });
    res.json(pets);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch pets" });
  }
});

// Get pets by owner ID
router.get("/pets/owner/:ownerId", async (req, res) => {
  try {
    const pets = await Pet.find({ ownerId: req.params.ownerId }).sort({ createdAt: -1 });
    res.json(pets);
  } catch (err) {
    console.error("Fetch User Pets Error:", err);
    res.status(500).json({ error: "Failed to fetch pets for this user" });
  }
});

// Update a pet
router.put("/pets/:id", upload.single("photo"), async (req, res) => {
  try {
    const pet = await Pet.findById(req.params.id);
    if (!pet) {
      return res.status(404).json({ error: "Pet not found" });
    }

    const updatedData = {
      ...req.body,
    };

    if (req.file) {
      if (process.env.CLOUDINARY_CLOUD_NAME) {
        try {
          const { uploadToCloudinary } = require("../config/cloudinary");
          const uploadResult = await uploadToCloudinary(req.file.buffer, "pets");
          updatedData.photo = uploadResult.url;
        } catch (cloudinaryErr) {
          console.error("Cloudinary pet upload failed, falling back to base64:", cloudinaryErr);
          updatedData.photo = upload.getBase64(req.file);
        }
      } else {
        updatedData.photo = upload.getBase64(req.file);
      }
    }

    if (req.body.vaccinated !== undefined) {
      updatedData.vaccinated = req.body.vaccinated === "true" || req.body.vaccinated === true;
    }
    if (req.body.dewormed !== undefined) {
      updatedData.dewormed = req.body.dewormed === "true" || req.body.dewormed === true;
    }
    if (req.body.postedForBreeding !== undefined) {
      updatedData.postedForBreeding = req.body.postedForBreeding === "true" || req.body.postedForBreeding === true;
    }
    if (req.body.isForSale !== undefined) {
      updatedData.isForSale = req.body.isForSale === "true" || req.body.isForSale === true;
    }
    if (req.body.price !== undefined) {
      updatedData.price = req.body.price ? Number(req.body.price) : 0;
    }
    if (req.body.isForAdoption !== undefined) {
      updatedData.isForAdoption = req.body.isForAdoption === "true" || req.body.isForAdoption === true;
    }

    const updatedPet = await Pet.findByIdAndUpdate(req.params.id, updatedData, { new: true });
    res.json({ message: "Pet updated successfully", pet: updatedPet });
  } catch (err) {
    console.error("Update Pet Error:", err);
    res.status(500).json({ error: "Failed to update pet" });
  }
});

// Delete a pet
router.delete("/pets/:id", async (req, res) => {
  try {
    const pet = await Pet.findByIdAndDelete(req.params.id);
    if (!pet) {
      return res.status(404).json({ error: "Pet not found" });
    }
    res.json({ message: "Pet deleted successfully" });
  } catch (err) {
    console.error("Delete Pet Error:", err);
    res.status(500).json({ error: "Failed to delete pet" });
  }
});

module.exports = router;
