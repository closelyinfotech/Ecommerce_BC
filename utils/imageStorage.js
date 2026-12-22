const os = require("os");
const path = require("path");
const fs = require("fs-extra");

const isServerless = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
);

const PRODUCT_UPLOAD_DIR = isServerless
  ? path.join(os.tmpdir(), "uploads", "products")
  : path.join(__dirname, "..", "uploads", "products");
const PUBLIC_UPLOAD_PREFIX = "/uploads/products/";

const MIME_MAP = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

const ensureProductUploadDir = (subFolder = "") => {
  const targetDir = subFolder
    ? path.join(PRODUCT_UPLOAD_DIR, subFolder)
    : PRODUCT_UPLOAD_DIR;
  fs.ensureDirSync(targetDir);
  return targetDir;
};

const getDatedProductFolder = (productId) => {
  const yyyyMMdd = new Date().toISOString().split("T")[0].replace(/-/g, "");
  return `${productId}_${yyyyMMdd}`;
};

const buildRelativeImagePath = (filename, folderName = "") => {
  return folderName
    ? `${PUBLIC_UPLOAD_PREFIX}${folderName}/${filename}`
    : `${PUBLIC_UPLOAD_PREFIX}${filename}`;
};

const buildImageUrl = (relativePath, baseURL = "") => {
  const cleanBase = baseURL ? baseURL.replace(/\/+$/, "") : "";
  return `${cleanBase}${relativePath}`;
};

const getImageFormat = (value = "") => {
  if (!value || typeof value !== "string") return "jpg";
  const match = value.match(/^data:([^;]+);base64,/i);
  if (match) {
    const mime = match[1].toLowerCase();
    return MIME_MAP[mime] || mime.split("/").pop() || "jpg";
  }
  const ext = value.split("?")[0].split(".").pop().toLowerCase();
  return ext && ext.length <= 10 ? ext : "jpg";
};

const sanitizeBaseName = (rawName = "") => {
  if (!rawName || typeof rawName !== "string") return "";
  const withoutExt = rawName.replace(/\.[^/.]+$/, "");
  return withoutExt.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/^_+|_+$/g, "");
};

/**
 * Saves a base64 image into uploads/products/<productId>_<yyyyMMdd>/<fileName>
 * and returns the dynamic image_url path to store in the product_images table.
 */
const saveBase64File = (img, folderName, baseURL = "", index = 0) => {
  const rawSource = typeof img === "string" ? img : img?.base64 || img?.image_url;
  if (typeof rawSource !== "string" || !rawSource.includes(";base64,")) {
    return null;
  }

  const [metaPart, base64Data] = rawSource.split(";base64,");
  const mimeType = (metaPart.split(":")[1] || "").toLowerCase();
  const fileExtension = MIME_MAP[mimeType];

  if (!fileExtension) {
    throw {
      Fieldvld: 1,
      message: `Unsupported image MIME type: ${mimeType || "unknown"}`,
    };
  }

  const folderPath = ensureProductUploadDir(folderName);
  const requestedName =
    typeof img === "object"
      ? img.fileName || img.file_name || img.fFileName
      : "";
  const cleanBase = sanitizeBaseName(requestedName);
  const baseName = cleanBase || `image_${Date.now()}_${index + 1}`;
  const fileName = `${baseName}.${fileExtension}`;
  const filePath = path.join(folderPath, fileName);

  fs.writeFileSync(filePath, base64Data, { encoding: "base64" });

  const relativePath = buildRelativeImagePath(fileName, folderName);

  return {
    fileName,
    image_url: buildImageUrl(relativePath, baseURL),
    image_format: (typeof img === "object" && img.image_format) || fileExtension,
    color: typeof img === "object" ? img.color || null : null,
  };
};

/**
 * Safely deletes a locally stored product image (supports both relative /uploads/products/... and full dynamic URLs)
 */
const deleteLocalImage = (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") return;

  let pathname = imageUrl;
  if (/^https?:\/\//i.test(imageUrl)) {
    try {
      pathname = new URL(imageUrl).pathname;
    } catch {
      return;
    }
  } else {
    pathname = imageUrl.split("?")[0];
  }

  if (!pathname.startsWith(PUBLIC_UPLOAD_PREFIX)) return;

  const relativeSubPath = pathname.slice(PUBLIC_UPLOAD_PREFIX.length);
  const resolvedPath = path.resolve(PRODUCT_UPLOAD_DIR, relativeSubPath);
  const rootPath = path.resolve(PRODUCT_UPLOAD_DIR);

  if (!resolvedPath.startsWith(rootPath + path.sep)) return;

  if (fs.existsSync(resolvedPath)) {
    fs.removeSync(resolvedPath);
    const parentDir = path.dirname(resolvedPath);
    if (
      parentDir !== rootPath &&
      fs.existsSync(parentDir) &&
      fs.readdirSync(parentDir).length === 0
    ) {
      fs.removeSync(parentDir);
    }
  }
};

/**
 * Cleans up files written by multer in the current request when validation/DB save fails
 */
const cleanupUploadedFiles = (files = []) => {
  if (!Array.isArray(files) || files.length === 0) return;
  files.forEach((file) => {
    if (file?.path && fs.existsSync(file.path)) {
      fs.removeSync(file.path);
    }
  });
};

module.exports = {
  PRODUCT_UPLOAD_DIR,
  PUBLIC_UPLOAD_PREFIX,
  MIME_MAP,
  ensureProductUploadDir,
  getDatedProductFolder,
  buildRelativeImagePath,
  buildImageUrl,
  getImageFormat,
  saveBase64File,
  deleteLocalImage,
  cleanupUploadedFiles,
};
