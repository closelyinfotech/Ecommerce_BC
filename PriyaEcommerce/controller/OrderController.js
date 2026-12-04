const {
  CreateOrderWithItems,
  GetAllOrders,
  GetOrderById,
  GetOrdersByUserId,
  UpdateOrderStatus,
  UpdateOrderDetails,
  CancelOrder,
} = require("../Services/orderService");
const {
  logRequest,
  logSuccessResponse,
  logErrorResponse,
} = require("../../utils/logger");
const handleResponseError = require("../../utils/errorHandler");

const pageName = "Order Controller";

/**
 * Save order and order_items in ONE request
 * POST /api/priya/ecommerce/orders
 */
const CreateOrderController = async (req, res) => {
  const method = "CreateOrder Controller";
  try {
    logRequest(pageName, method, req.body);

    const userContext = req.user || null;
    const data = await CreateOrderWithItems(req.body, userContext);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(201).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Get all orders with filtering and pagination
 * GET /api/priya/ecommerce/orders
 */
const GetAllOrdersController = async (req, res) => {
  const method = "GetAllOrders Controller";
  try {
    logRequest(pageName, method, req.query);

    const data = await GetAllOrders(req.query);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Get order by ID or order_number (including order items)
 * GET /api/priya/ecommerce/orders/:id
 */
const GetOrderByIdController = async (req, res) => {
  const method = "GetOrderById Controller";
  const orderIdentifier = req.params.id;
  try {
    logRequest(pageName, method, { orderIdentifier });

    const data = await GetOrderById(orderIdentifier);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Get orders by user ID
 * GET /api/priya/ecommerce/orders/user/:userId
 */
const GetOrdersByUserController = async (req, res) => {
  const method = "GetOrdersByUser Controller";
  const userId = req.params.userId;
  try {
    logRequest(pageName, method, { userId, query: req.query });

    const data = await GetOrdersByUserId(userId, req.query);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Update order status (delivery_status, payment_status, tracking_number)
 * PATCH /api/priya/ecommerce/orders/:id/status
 */
const UpdateOrderStatusController = async (req, res) => {
  const method = "UpdateOrderStatus Controller";
  const orderId = req.params.id;
  try {
    logRequest(pageName, method, { orderId, body: req.body });

    const userBy = req.user?.Username || "Admin";
    const data = await UpdateOrderStatus(orderId, req.body, userBy);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Update order details (address, contact, etc.)
 * PUT /api/priya/ecommerce/orders/:id
 */
const UpdateOrderController = async (req, res) => {
  const method = "UpdateOrder Controller";
  const orderId = req.params.id;
  try {
    logRequest(pageName, method, { orderId, body: req.body });

    const userBy = req.user?.Username || "Admin";
    const data = await UpdateOrderDetails(orderId, req.body, userBy);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

/**
 * Cancel or permanently delete order
 * DELETE /api/priya/ecommerce/orders/:id
 * POST /api/priya/ecommerce/orders/:id/cancel
 */
const CancelOrderController = async (req, res) => {
  const method = "CancelOrder Controller";
  const orderId = req.params.id;
  const permanent = req.query.permanent === "true";
  try {
    logRequest(pageName, method, { orderId, permanent });

    const userBy = req.user?.Username || "Customer";
    const data = await CancelOrder(orderId, permanent, userBy);

    logSuccessResponse(pageName, method, data);
    const _response = {
      code: 1,
      status: "Success",
      data: { model: data },
    };
    return res.status(200).json(_response);
  } catch (error) {
    logErrorResponse(pageName, method, error);
    const Errordata =
      error?.body?.code === 0 ? error : handleResponseError(error);
    return res.status(Errordata.statusCode || 500).json(Errordata.body);
  }
};

module.exports = {
  CreateOrderController,
  GetAllOrdersController,
  GetOrderByIdController,
  GetOrdersByUserController,
  UpdateOrderStatusController,
  UpdateOrderController,
  CancelOrderController,
};

