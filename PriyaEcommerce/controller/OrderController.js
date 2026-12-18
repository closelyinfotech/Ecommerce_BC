const {
  CreateOrder,
  GetAllOrders,
  GetOrderById,
  GetOrdersByUserId,
  UpdateOrder,
  UpdateOrderStatus,
  DeleteOrder,
} = require("../Services/orderService");
const {
  validateCreateOrder,
  validateUpdateOrder,
  validateUpdateOrderStatus,
} = require("../models/orderValidation");
const {
  logRequest,
  logSuccessResponse,
  logErrorResponse,
} = require("../../utils/logger");
const handleResponseError = require("../../utils/errorHandler");

const pageName = "Order Controller";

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

// POST /api/priya/ecommerce/orders
const CreateOrderController = async (req, res) => {
  const method = "CreateOrder Controller";
  try {
    logRequest(pageName, method, req.body);

    const validation = validateCreateOrder(req.body);
    if (!validation.isValid) throw { Fieldvld: 1, message: validation.message };

    const userId = req.user?.User_SK || req.body?.user_id || null;
    const userBy =
      req.user?.Username || req.body?.created_by || req.body?.contact_name || "Customer";
    const data = await CreateOrder(req.body, userBy, userId);

    return sendSuccess(res, method, data, 201);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// GET /api/priya/ecommerce/orders
const GetAllOrdersController = async (req, res) => {
  const method = "GetAllOrders Controller";
  try {
    logRequest(pageName, method);
    const data = await GetAllOrders();
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// GET /api/priya/ecommerce/orders/user/:userId
const GetOrdersByUserController = async (req, res) => {
  const method = "GetOrdersByUser Controller";
  try {
    logRequest(pageName, method, { userId: req.params.userId });
    const data = await GetOrdersByUserId(req.params.userId);
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// GET /api/priya/ecommerce/orders/:id
const GetOrderByIdController = async (req, res) => {
  const method = "GetOrderById Controller";
  try {
    logRequest(pageName, method, { orderId: req.params.id });
    const data = await GetOrderById(req.params.id);
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// PUT /api/priya/ecommerce/orders/:id
const UpdateOrderController = async (req, res) => {
  const method = "UpdateOrder Controller";
  try {
    logRequest(pageName, method, { orderId: req.params.id, body: req.body });

    const validation = validateUpdateOrder(req.body);
    if (!validation.isValid) throw { Fieldvld: 1, message: validation.message };

    const userBy = req.user?.Username || req.body?.modified_by || "Admin";
    const data = await UpdateOrder(req.params.id, req.body, userBy);

    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// PATCH /api/priya/ecommerce/orders/:id/status
const UpdateOrderStatusController = async (req, res) => {
  const method = "UpdateOrderStatus Controller";
  try {
    logRequest(pageName, method, { orderId: req.params.id, body: req.body });

    const validation = validateUpdateOrderStatus(req.body);
    if (!validation.isValid) throw { Fieldvld: 1, message: validation.message };

    const userBy = req.user?.Username || req.body?.modified_by || "Admin";
    const data = await UpdateOrderStatus(req.params.id, req.body, userBy);

    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

// DELETE /api/priya/ecommerce/orders/:id
const DeleteOrderController = async (req, res) => {
  const method = "DeleteOrder Controller";
  try {
    logRequest(pageName, method, { orderId: req.params.id });
    const data = await DeleteOrder(req.params.id);
    return sendSuccess(res, method, data);
  } catch (error) {
    return sendError(res, method, error);
  }
};

module.exports = {
  CreateOrderController,
  GetAllOrdersController,
  GetOrderByIdController,
  GetOrdersByUserController,
  UpdateOrderController,
  UpdateOrderStatusController,
  DeleteOrderController,
};
