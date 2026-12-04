const dayjs = require("dayjs");
const { supabase } = require("../../config/supabase");
const handleResponseError = require("../../utils/errorHandler");
const {
  validateCreateOrder,
  validateUpdateOrderStatus,
} = require("../models/orderValidation");

/**
 * Generate a unique, readable order number: ORD-YYYYMMDD-XXXXXX
 */
const generateOrderNumber = () => {
  const dateStr = dayjs().format("YYYYMMDD");
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${dateStr}-${randomSuffix}`;
};

/**
 * Sanitize phone number to fit within VARCHAR(10) column
 */
const sanitizePhoneNumber = (rawPhone) => {
  if (!rawPhone) return "";
  const digitsOnly = String(rawPhone).replace(/\D/g, "");
  // Return the last 10 digits
  return digitsOnly.slice(-10);
};

/**
 * Create Order with Order Items in ONE single request
 */
const CreateOrderWithItems = async (payload, userContext = null) => {
  let createdOrderId = null;
  try {
    // 1. Validate payload
    const validation = validateCreateOrder(payload);
    if (!validation.isValid) {
      throw { Fieldvld: 1, message: validation.message };
    }

    const contactName = (
      payload.contact_name ||
      payload.contactName ||
      payload.customer_name ||
      payload.customerName
    ).trim();

    const rawPhone =
      payload.phone_number ||
      payload.phoneNumber ||
      payload.phone ||
      payload.mobile;
    const phoneNumber = sanitizePhoneNumber(rawPhone);

    const emailAddress = (
      payload.email_address ||
      payload.emailAddress ||
      payload.email
    ).trim();

    const deliveryAddress = (
      payload.delivery_address ||
      payload.deliveryAddress ||
      payload.address
    ).trim();

    const city = (payload.city || "").trim();
    const state = (payload.state || "").trim();
    const pincode = parseInt(payload.pincode, 10);

    const rawItems = payload.items || payload.order_items || payload.orderItems;

    // 2. Resolve User ID (from JWT user or request payload)
    const userId =
      userContext?.User_SK ||
      payload.user_id ||
      payload.userId ||
      null;

    // 3. Resolve Order Number
    const orderNumber =
      (payload.order_number || payload.orderNumber || "").trim() ||
      generateOrderNumber();

    // 4. Calculate amounts
    const computedItemsTotal = rawItems.reduce((acc, item) => {
      const price = parseFloat(
        item.items_amt !== undefined
          ? item.items_amt
          : item.price !== undefined
          ? item.price
          : item.amount || 0
      );
      const qty = parseInt(item.quantity, 10) || 1;
      return acc + price * qty;
    }, 0);

    const itemsTotalAmt =
      payload.items_total_amt !== undefined && payload.items_total_amt !== null
        ? parseFloat(payload.items_total_amt)
        : parseFloat(computedItemsTotal.toFixed(2));

    const deliveryAmt =
      payload.delivery_amt !== undefined && payload.delivery_amt !== null
        ? parseFloat(payload.delivery_amt)
        : 0;

    const discount =
      payload.discount !== undefined && payload.discount !== null
        ? parseFloat(payload.discount)
        : 0;

    const totalAmt =
      payload.total_amt !== undefined && payload.total_amt !== null
        ? parseFloat(payload.total_amt)
        : Math.max(0, parseFloat((itemsTotalAmt + deliveryAmt - discount).toFixed(2)));

    const createdBy =
      userContext?.Username ||
      payload.created_by ||
      contactName ||
      "Customer";

    const orderRow = {
      order_number: orderNumber,
      user_id: userId ? parseInt(userId, 10) : null,
      contact_name: contactName,
      phone_number: phoneNumber,
      email_address: emailAddress,
      delivery_address: deliveryAddress,
      city: city,
      state: state,
      pincode: pincode,
      items_total_amt: itemsTotalAmt,
      delivery_amt: deliveryAmt,
      discount: discount,
      total_amt: totalAmt,
      delivery_status:
        payload.delivery_status !== undefined
          ? parseInt(payload.delivery_status, 10)
          : 1, // 1 = Placed
      payment_status:
        payload.payment_status !== undefined
          ? parseInt(payload.payment_status, 10)
          : 0, // 0 = Pending/Unpaid
      tracking_number: payload.tracking_number || null,
      created_by: createdBy,
      created_date: new Date().toISOString(),
    };

    // 5. Insert main order row into public.orders
    const { data: newOrder, error: orderErr } = await supabase
      .from("orders")
      .insert([orderRow])
      .select()
      .single();

    if (orderErr) throw orderErr;
    if (!newOrder) throw { message: "Failed to create order record", statusCode: 500 };

    createdOrderId = newOrder.id;

    // 6. Prepare order_items rows
    const itemRows = rawItems.map((item) => {
      const price = parseFloat(
        item.items_amt !== undefined
          ? item.items_amt
          : item.price !== undefined
          ? item.price
          : item.amount || 0
      );
      const qty = parseInt(item.quantity, 10) || 1;

      return {
        order_id: createdOrderId,
        product_id: parseInt(item.product_id || item.productId, 10),
        variant_id:
          item.variant_id || item.variantId
            ? parseInt(item.variant_id || item.variantId, 10)
            : null,
        product_name: (item.product_name || item.productName || "").trim() || null,
        items_amt: parseFloat(price.toFixed(2)),
        quantity: qty,
        created_by: createdBy,
        created_date: new Date().toISOString(),
      };
    });

    // 7. Insert items into public.order_items
    const { data: savedItems, error: itemsErr } = await supabase
      .from("order_items")
      .insert(itemRows)
      .select();

    if (itemsErr) {
      // Rollback created order to maintain transactional integrity
      await supabase.from("orders").delete().eq("id", createdOrderId);
      throw itemsErr;
    }

    // 8. Optionally decrement stock for variants if specified
    for (const item of rawItems) {
      const variantId = item.variant_id || item.variantId;
      const qty = parseInt(item.quantity, 10) || 1;
      if (variantId) {
        try {
          const { data: variant } = await supabase
            .from("product_variants")
            .select("id, stock")
            .eq("id", variantId)
            .single();

          if (variant && variant.stock !== null && variant.stock !== undefined) {
            const newStock = Math.max(0, variant.stock - qty);
            await supabase
              .from("product_variants")
              .update({ stock: newStock })
              .eq("id", variantId);
          }
        } catch (e) {
          // Non-blocking stock decrement warning
          console.warn(`Could not update variant stock for ID ${variantId}:`, e.message);
        }
      }
    }

    // 9. Return complete composite order with items
    return {
      ...newOrder,
      items: savedItems || [],
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Get All Orders with filtering, pagination, and attached items
 */
const GetAllOrders = async (queryParams = {}) => {
  try {
    const {
      user_id,
      delivery_status,
      payment_status,
      order_number,
      search,
      email,
      phone,
      start_date,
      end_date,
      page = 1,
      limit = 50,
      sort_by = "id",
      sort_order = "desc",
    } = queryParams;

    let query = supabase.from("orders").select("*", { count: "exact" });

    if (user_id) {
      query = query.eq("user_id", parseInt(user_id, 10));
    }

    if (delivery_status !== undefined && delivery_status !== "") {
      query = query.eq("delivery_status", parseInt(delivery_status, 10));
    }

    if (payment_status !== undefined && payment_status !== "") {
      query = query.eq("payment_status", parseInt(payment_status, 10));
    }

    if (order_number) {
      query = query.ilike("order_number", `%${order_number}%`);
    }

    if (email) {
      query = query.ilike("email_address", `%${email}%`);
    }

    if (phone) {
      query = query.ilike("phone_number", `%${phone}%`);
    }

    if (search) {
      query = query.or(
        `order_number.ilike.%${search}%,contact_name.ilike.%${search}%,email_address.ilike.%${search}%,phone_number.ilike.%${search}%`
      );
    }

    if (start_date) {
      query = query.gte("created_date", new Date(start_date).toISOString());
    }

    if (end_date) {
      query = query.lte("created_date", new Date(end_date).toISOString());
    }

    // Pagination
    const numLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const numPage = Math.max(parseInt(page, 10) || 1, 1);
    const offset = (numPage - 1) * numLimit;

    query = query
      .order(sort_by || "id", { ascending: sort_order === "asc" })
      .range(offset, offset + numLimit - 1);

    const { data: orders, error: orderErr, count } = await query;
    if (orderErr) throw orderErr;

    if (!orders || orders.length === 0) {
      return {
        orders: [],
        pagination: {
          total: count || 0,
          page: numPage,
          limit: numLimit,
          totalPages: 0,
        },
      };
    }

    // Resiliently fetch order_items for all retrieved orders
    const orderIds = orders.map((o) => o.id);
    const { data: items } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds)
      .order("id", { ascending: true });

    // Group items by order_id
    const itemMap = {};
    (items || []).forEach((item) => {
      if (!itemMap[item.order_id]) itemMap[item.order_id] = [];
      itemMap[item.order_id].push(item);
    });

    const enrichedOrders = orders.map((order) => ({
      ...order,
      items: itemMap[order.id] || [],
    }));

    return {
      orders: enrichedOrders,
      pagination: {
        total: count || orders.length,
        page: numPage,
        limit: numLimit,
        totalPages: Math.ceil((count || orders.length) / numLimit),
      },
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Get Order by ID or Order Number, including line items
 */
const GetOrderById = async (orderIdentifier) => {
  try {
    if (!orderIdentifier) {
      throw { Fieldvld: 1, message: "Order ID or order_number is required" };
    }

    let query = supabase.from("orders").select("*");

    // Check if identifier is numeric or string order_number
    if (/^\d+$/.test(String(orderIdentifier))) {
      query = query.eq("id", parseInt(orderIdentifier, 10));
    } else {
      query = query.eq("order_number", String(orderIdentifier).trim());
    }

    const { data: order, error: orderErr } = await query.single();
    if (orderErr || !order) {
      throw { message: `Order '${orderIdentifier}' not found`, statusCode: 404 };
    }

    // Fetch order items
    const { data: items } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("id", { ascending: true });

    return {
      ...order,
      items: items || [],
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Get all orders for a specific user ID
 */
const GetOrdersByUserId = async (userId, queryParams = {}) => {
  try {
    if (!userId) {
      throw { Fieldvld: 1, message: "User ID is required" };
    }
    return await GetAllOrders({ ...queryParams, user_id: userId });
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Update Order status (delivery_status, payment_status, tracking_number)
 */
const UpdateOrderStatus = async (orderId, statusData, userBy = "Admin") => {
  try {
    if (!orderId) {
      throw { Fieldvld: 1, message: "Order ID is required" };
    }

    const validation = validateUpdateOrderStatus(statusData);
    if (!validation.isValid) {
      throw { Fieldvld: 1, message: validation.message };
    }

    const updatePayload = {
      modified_by: userBy || "Admin",
      modified_date: new Date().toISOString(),
    };

    if (statusData.delivery_status !== undefined && statusData.delivery_status !== null) {
      updatePayload.delivery_status = parseInt(statusData.delivery_status, 10);
    }

    if (statusData.payment_status !== undefined && statusData.payment_status !== null) {
      updatePayload.payment_status = parseInt(statusData.payment_status, 10);
    }

    if (statusData.tracking_number !== undefined) {
      updatePayload.tracking_number = statusData.tracking_number ? String(statusData.tracking_number).trim() : null;
    }

    const { data: updatedOrder, error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("id", orderId)
      .select()
      .single();

    if (error || !updatedOrder) {
      throw { message: `Order with ID ${orderId} not found`, statusCode: 404 };
    }

    return await GetOrderById(orderId);
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Update Order details (delivery address, contact details, etc.)
 */
const UpdateOrderDetails = async (orderId, updateData, userBy = "Admin") => {
  try {
    if (!orderId) {
      throw { Fieldvld: 1, message: "Order ID is required" };
    }

    const updatePayload = {
      modified_by: userBy || updateData.modified_by || "Admin",
      modified_date: new Date().toISOString(),
    };

    if (updateData.contact_name) updatePayload.contact_name = updateData.contact_name.trim();
    if (updateData.phone_number) updatePayload.phone_number = sanitizePhoneNumber(updateData.phone_number);
    if (updateData.email_address) updatePayload.email_address = updateData.email_address.trim();
    if (updateData.delivery_address) updatePayload.delivery_address = updateData.delivery_address.trim();
    if (updateData.city) updatePayload.city = updateData.city.trim();
    if (updateData.state) updatePayload.state = updateData.state.trim();
    if (updateData.pincode) updatePayload.pincode = parseInt(updateData.pincode, 10);
    if (updateData.tracking_number !== undefined) updatePayload.tracking_number = updateData.tracking_number;
    if (updateData.delivery_status !== undefined) updatePayload.delivery_status = parseInt(updateData.delivery_status, 10);
    if (updateData.payment_status !== undefined) updatePayload.payment_status = parseInt(updateData.payment_status, 10);

    const { data: updatedOrder, error } = await supabase
      .from("orders")
      .update(updatePayload)
      .eq("id", orderId)
      .select()
      .single();

    if (error || !updatedOrder) {
      throw { message: `Order with ID ${orderId} not found`, statusCode: 404 };
    }

    return await GetOrderById(orderId);
  } catch (error) {
    throw handleResponseError(error);
  }
};

/**
 * Cancel Order (sets delivery_status to 5 = Cancelled, or deletes if permanent)
 */
const CancelOrder = async (orderId, permanent = false, userBy = "Customer") => {
  try {
    if (!orderId) {
      throw { Fieldvld: 1, message: "Order ID is required" };
    }

    if (permanent) {
      // Remove child order_items first
      await supabase.from("order_items").delete().eq("order_id", orderId);
      const { data, error } = await supabase.from("orders").delete().eq("id", orderId).select().single();
      if (error || !data) {
        throw { message: `Order with ID ${orderId} not found`, statusCode: 404 };
      }
      return {
        Status: 1,
        Message: "Order and items permanently deleted successfully",
        order_id: orderId,
      };
    } else {
      // Soft cancel: delivery_status = 5 (Cancelled)
      const { data, error } = await supabase
        .from("orders")
        .update({
          delivery_status: 5,
          modified_by: userBy,
          modified_date: new Date().toISOString(),
        })
        .eq("id", orderId)
        .select()
        .single();

      if (error || !data) {
        throw { message: `Order with ID ${orderId} not found`, statusCode: 404 };
      }

      return {
        Status: 1,
        Message: "Order has been cancelled successfully",
        order: data,
      };
    }
  } catch (error) {
    throw handleResponseError(error);
  }
};

module.exports = {
  CreateOrderWithItems,
  GetAllOrders,
  GetOrderById,
  GetOrdersByUserId,
  UpdateOrderStatus,
  UpdateOrderDetails,
  CancelOrder,
};

