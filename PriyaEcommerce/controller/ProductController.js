const {
  CreateProduct,
  GetAllProducts,
  GetProductById,
  UpdateProduct,
  DeleteProduct,
} = require("../Services/productService");
const {
  validateCreateProduct,
  validateUpdateProduct,
} = require("../models/productValidation");
const {
  logRequest,
  logSuccessResponse,
  logErrorResponse,
} = require("../../utils/logger");
const handleResponseError = require("../../utils/errorHandler");
const {
  buildRelativeImagePath,
  buildImageUrl,
  getImageFormat,
  cleanupUploadedFiles,
} = require("../../utils/imageStorage");

const pageName = "Product Controller";

const getBaseUrl = (req) => `${req.protocol}://${req.get("host")}`;

const sendSuccess = (res, method, data, statusCode = 200) => {
  logSuccessResponse(pageName, method, data);
  return res.status(statusCode).json({
    code: 1,
    status: "Success",
    data: { model: data },
  });
};

const sendError = (res, method, error) => {
  logErrorResponse(pageName, method, error);
  const errData = error?.body?.code === 0 ? error : handleResponseError(error);
  return res.status(errData.statusCode || 500).json(errData.body);
};

const parseJsonField = (value, fieldName) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    throw { Fieldvld: 1, message: `${fieldName} must be valid JSON` };
  }
};

const parseBooleanField = (value) => {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
};

/**
 * Normalizes multipart/form-data fields and maps Node-saved req.files paths into payload.images
 */
const normalizeProductRequest = (req) => {
  const payload = { ...req.body };

  if (payload.variants !== undefined) {
    payload.variants = parseJsonField(payload.variants, "variants");
  }
  if (payload.images !== undefined) {
    payload.images = parseJsonField(payload.images, "images");
  }
  if (payload.image_colors !== undefined) {
    payload.image_colors = parseJsonField(payload.image_colors, "image_colors");
  }

  ["is_new", "is_bestseller", "is_active"].forEach((flag) => {
    if (payload[flag] !== undefined) {
      payload[flag] = parseBooleanField(payload[flag]);
    }
  });

  if (Array.isArray(req.files) && req.files.length > 0) {
    const baseURL = getBaseUrl(req);
    const metadataList = Array.isArray(payload.images) ? payload.images : [];
    const colorList = Array.isArray(payload.image_colors) ? payload.image_colors : [];

    const uploadedImages = req.files.map((file, idx) => {
      const meta = metadataList[idx];
      const relativePath = buildRelativeImagePath(file.filename);
      const rawCover =
        typeof meta === "object" && meta !== null
          ? meta.IsCoverImg ?? meta.is_cover_img ?? meta.isCoverImg ?? meta.iscoverimg
          : undefined;

      return {
        image_url: buildImageUrl(relativePath, baseURL),
        image_format: getImageFormat(file.filename),
        color:
          (typeof meta === "object" && meta?.color) ||
          colorList[idx] ||
          payload.color ||
          null,
        IsCoverImg:
          rawCover !== undefined
            ? parseBooleanField(rawCover)
            : payload.cover_index !== undefined
            ? Number(payload.cover_index) === idx
            : false,
      };
    });

    const existingUrlImages = metadataList.filter((img) =>
      typeof img === "string" ? Boolean(img) : Boolean(img?.image_url)
    );

    payload.images = [...existingUrlImages, ...uploadedImages];
  }

  return payload;
};

// POST /api/priya/ecommerce/products/upload
const UploadProductImagesController = async (req, res) => {
  const method = "UploadProductImages Controller";
  try {
    if (!req.files || req.files.length === 0) {
      throw { Fieldvld: 1, message: "At least one image file is required" };
    }

    const baseUrl = getBaseUrl(req);
    const uploadedImages = req.files.map((file) => {
      const relativePath = buildRelativeImagePath(file.filename);
      const dynamicUrl = buildImageUrl(relativePath, baseUrl);
      return {
        image_url: dynamicUrl,
        relative_path: relativePath,
        image_format: getImageFormat(file.filename),
        file_name: file.filename,
        original_name: file.originalname,
        size: file.size,
      };
    });

    logRequest(pageName, method, { count: uploadedImages.length });
    return sendSuccess(res, method, { images: uploadedImages }, 201);
  } catch (error) {
    cleanupUploadedFiles(req.files);
    return sendError(res, method, error);
  }
};

// POST /api/priya/ecommerce/products
const CreateProductController = async (req, res) => {
  const method = "CreateProduct Controller";
  try {
    const payload = normalizeProductRequest(req);
    logRequest(pageName, method, payload);

    const validation = validateCreateProduct(payload);
    if (!validation.isValid) throw { Fieldvld: 1, message: validation.message };

    const baseURL = getBaseUrl(req);
    const userBy = req.user?.Username || payload?.created_by || "Admin";
    const data = await CreateProduct(payload, userBy, baseURL);

    return sendSuccess(res, method, data, 201);
  } catch (error) {
    cleanupUploadedFiles(req.files);
    return sendError(res, method, error);
  }
};

// GET /api/priya/ecommerce/products
const GetAllProductsController = async (req, res) => {
  const method = "GetAllProducts Controller";
  try {
    logRequest(pageName, method);
    const data = await GetAllProducts();
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// GET /api/priya/ecommerce/products/:id
const GetProductByIdController = async (req, res) => {
  const method = "GetProductById Controller";
  try {
    logRequest(pageName, method, { productId: req.params.id });
    const data = await GetProductById(req.params.id);
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// PUT /api/priya/ecommerce/products/:id
const UpdateProductController = async (req, res) => {
  const method = "UpdateProduct Controller";
  try {
    const payload = normalizeProductRequest(req);
    logRequest(pageName, method, { productId: req.params.id, body: payload });

    const validation = validateUpdateProduct(payload);
    if (!validation.isValid) throw { Fieldvld: 1, message: validation.message };

    const baseURL = getBaseUrl(req);
    const userBy = req.user?.Username || payload?.modified_by || "Admin";
    const data = await UpdateProduct(req.params.id, payload, userBy, baseURL);

    return sendSuccess(res, method, data);
  } catch (error) {
    cleanupUploadedFiles(req.files);
    return sendError(res, method, error);
  }
};

// DELETE /api/priya/ecommerce/products/:id
const DeleteProductController = async (req, res) => {
  const method = "DeleteProduct Controller";
  try {
    logRequest(pageName, method, { productId: req.params.id });
    const data = await DeleteProduct(req.params.id);
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

module.exports = {
  UploadProductImagesController,
  CreateProductController,
  GetAllProductsController,
  GetProductByIdController,
  UpdateProductController,
  DeleteProductController,
};
