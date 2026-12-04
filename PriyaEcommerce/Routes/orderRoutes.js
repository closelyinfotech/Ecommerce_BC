const express = require("express");
const router = express.Router();
const {
  CreateOrderController,
  GetAllOrdersController,
  GetOrderByIdController,
  GetOrdersByUserController,
  UpdateOrderStatusController,
  UpdateOrderController,
  CancelOrderController,
} = require("../controller/OrderController");
const { optionalJwtAuth } = require("../../middleware/jwtAuth");

// Order query endpoints
router.get("/list", optionalJwtAuth, GetAllOrdersController);
router.get("/user/:userId", optionalJwtAuth, GetOrdersByUserController);
router.get("/:id", optionalJwtAuth, GetOrderByIdController);
router.get("/", optionalJwtAuth, GetAllOrdersController);

// Order placement (saves order and order_items in 1 request)
router.post("/insert", optionalJwtAuth, CreateOrderController);
router.post("/create", optionalJwtAuth, CreateOrderController);
router.post("/", optionalJwtAuth, CreateOrderController);

// Order status update (delivery_status, payment_status, tracking_number)
router.patch("/:id/status", optionalJwtAuth, UpdateOrderStatusController);
router.put("/:id/status", optionalJwtAuth, UpdateOrderStatusController);

// Order cancellation
router.post("/:id/cancel", optionalJwtAuth, CancelOrderController);

// Order details update
router.put("/update/:id", optionalJwtAuth, UpdateOrderController);
router.put("/:id", optionalJwtAuth, UpdateOrderController);

// Order deletion (soft cancel or permanent delete via ?permanent=true)
router.delete("/delete/:id", optionalJwtAuth, CancelOrderController);
router.delete("/:id", optionalJwtAuth, CancelOrderController);

module.exports = router;

