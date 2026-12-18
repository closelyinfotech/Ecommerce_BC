const express = require("express");
const router = express.Router();
const {
  CreateOrderController,
  GetAllOrdersController,
  GetOrderByIdController,
  GetOrdersByUserController,
  UpdateOrderController,
  UpdateOrderStatusController,
  DeleteOrderController,
} = require("../controller/OrderController");
const { optionalJwtAuth } = require("../../middleware/jwtAuth");

router.get("/", optionalJwtAuth, GetAllOrdersController);
router.get("/user/:userId", optionalJwtAuth, GetOrdersByUserController);
router.get("/:id", optionalJwtAuth, GetOrderByIdController);
router.post("/", optionalJwtAuth, CreateOrderController);
router.put("/:id", optionalJwtAuth, UpdateOrderController);
router.patch("/:id/status", optionalJwtAuth, UpdateOrderStatusController);
router.delete("/:id", optionalJwtAuth, DeleteOrderController);

module.exports = router;
