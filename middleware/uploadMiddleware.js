const path = require("path");
const multer = require("multer");
const { ensureProductUploadDir } = require("../utils/imageStorage");
const handleResponseError = require("../utils/errorHandler");

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, ensureProductUploadDir());
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext)
      ? ext === ".jpeg"
        ? ".jpg"
        : ext
      : ".jpg";
    const uniqueName = `product-${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.has((file.mimetype || "").toLowerCase())) {
    cb(null, true);
  } else {
    cb({
      Fieldvld: 1,
      message: `Invalid file type '${file.mimetype}'. Only JPG, PNG, WEBP, and GIF images are allowed.`,
    });
  }
};

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per image
    files: 10,
  },
});

/**
 * Accepts multipart/form-data image uploads (any image field name such as 'images' or 'image')
 * while passing application/json requests straight through untouched.
 */
const uploadProductImages = (req, res, next) => {
  if (!req.is("multipart/form-data")) {
    return next();
  }

  uploader.any()(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      const formatted = handleResponseError({
        Fieldvld: 1,
        message:
          err.code === "LIMIT_FILE_SIZE"
            ? "Image file size exceeds the 5MB limit."
            : err.message,
      });
      return res.status(formatted.statusCode).json(formatted.body);
    }

    const formatted = handleResponseError(err);
    return res.status(formatted.statusCode || 400).json(formatted.body);
  });
};

module.exports = {
  uploadProductImages,
};
