const multer = require("multer");
const path = require("path");

// Allowed MIME types and file extensions
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".pdf",
]);

// Explicit forbidden executable & script extensions
const FORBIDDEN_EXTENSIONS = new Set([
  ".php",
  ".exe",
  ".sh",
  ".bat",
  ".cmd",
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".py",
  ".pl",
  ".jar",
  ".asp",
  ".aspx",
  ".cgi",
  ".vbs",
  ".ps1",
]);

/**
 * Validates binary header magic numbers to prevent extension spoofing
 */
function validateMagicBytes(buffer) {
  if (!buffer || buffer.length < 4) return false;

  const hex = buffer.toString("hex", 0, 4).toUpperCase();

  // JPEG: FF D8 FF
  if (hex.startsWith("FFD8FF")) return true;
  // PNG: 89 50 4E 47
  if (hex === "89504E47") return true;
  // GIF: 47 49 46 38 ("GIF8")
  if (hex === "47494638") return true;
  // WEBP: 52 49 46 46 ("RIFF")
  if (hex === "52494646") return true;
  // PDF: 25 50 44 46 ("%PDF")
  if (hex === "25504446") return true;

  return false;
}

// Multer storage in memory (isolated from web root)
const storage = multer.memoryStorage();

// Multer file filter (MIME type + Extension validation)
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (FORBIDDEN_EXTENSIONS.has(ext)) {
    return cb(new Error(`Security Error: Executable or script file type (${ext}) is forbidden.`), false);
  }

  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error("Invalid file type. Only JPEG, PNG, WEBP, GIF images and PDF documents are allowed."), false);
  }

  cb(null, true);
};

// Multer instance with 10MB file size limit
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
  },
  fileFilter,
});

// Attach getBase64 conversion helper
upload.getBase64 = function (file) {
  if (!file || !file.buffer) return "";
  return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
};

/**
 * Express Middleware to verify magic bytes content signature of uploaded files
 */
upload.verifyMagicBytes = (req, res, next) => {
  const filesToVerify = [];

  if (req.file) {
    filesToVerify.push(req.file);
  }

  if (req.files) {
    if (Array.isArray(req.files)) {
      filesToVerify.push(...req.files);
    } else if (typeof req.files === "object") {
      Object.values(req.files).forEach((fileArr) => {
        if (Array.isArray(fileArr)) filesToVerify.push(...fileArr);
      });
    }
  }

  for (const file of filesToVerify) {
    if (!validateMagicBytes(file.buffer)) {
      return res.status(400).json({
        success: false,
        error: `File upload safety error: Binary content signature for '${file.originalname}' does not match allowed file format.`,
      });
    }
  }

  next();
};

upload.validateMagicBytes = validateMagicBytes;

module.exports = upload;
