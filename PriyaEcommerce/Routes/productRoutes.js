const express = require("express");
const router = express.Router();
const {
  UploadProductImagesController,
  CreateProductController,
  GetAllProductsController,
  GetProductByIdController,
  UpdateProductController,
  DeleteProductController,
} = require("../controller/ProductController");
const { optionalJwtAuth } = require("../../middleware/jwtAuth");
const { uploadProductImages } = require("../../middleware/uploadMiddleware");

router.get("/", GetAllProductsController);
router.get("/:id", GetProductByIdController);
router.post("/upload", optionalJwtAuth, uploadProductImages, UploadProductImagesController);
router.post("/", optionalJwtAuth, uploadProductImages, CreateProductController);
router.put("/:id", optionalJwtAuth, uploadProductImages, UpdateProductController);
router.delete("/:id", optionalJwtAuth, DeleteProductController);

module.exports = router;
