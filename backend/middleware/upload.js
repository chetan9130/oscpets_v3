const multer = require("multer");

// Use memory storage so we don't save files locally
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Attach getBase64 conversion helper directly to the upload function
upload.getBase64 = function (file) {
  if (!file || !file.buffer) return "";
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
};

module.exports = upload;
