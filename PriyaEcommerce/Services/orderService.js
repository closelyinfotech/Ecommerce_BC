const dayjs = require("dayjs");
const { supabase } = require("../../config/supabase");
const handleResponseError = require("../../utils/errorHandler");

const generateOrderNumber = () => {
  const dateStr = dayjs().format("YYYYMMDD");
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${dateStr}-${randomSuffix}`;
};

const sanitizePhoneNumber = (rawPhone) => {
  if (!rawPhone) return "";
  return String(rawPhone).replace(/\D/g, "").slice(-10);
};

const formatOrderItems = (items, orderId, userBy = "Customer") => {
  return (items || []).map((item) => ({
    order_id: orderId,
    product_id: Number(item.product_id),
    variant_id: item.variant_id ? Number(item.variant_id) : null,
    product_name: item.product_name ? String(item.product_name).trim() : null,
    items_amt: Number(item.items_amt) || 0,
    quantity: Number(item.quantity) || 1,
    created_by: userBy,
  }));
};

const attachOrderItems = async (orders) => {
  if (!orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);
  const { data: items, error } = await supabase
    .from("order_items")
    .select("*")
    .in("order_id", orderIds)
    .order("id", { ascending: true });

  if (error) throw error;

  const itemMap = {};
  (items || []).forEach((item) => {
    if (!itemMap[item.order_id]) itemMap[item.order_id] = [];
    itemMap[item.order_id].push(item);
  });

  return orders.map((order) => ({
    ...order,
    items: itemMap[order.id] || [],
  }));
};

const decrementVariantStock = async (items) => {
  for (const item of items || []) {
    if (!item.variant_id) continue;
    try {
      const { data: variant } = await supabase
        .from("product_variants")
        .select("id, stock")
        .eq("id", Number(item.variant_id))
        .single();

      if (variant && variant.stock !== null && variant.stock !== undefined) {
        const qty = Number(item.quantity) || 1;
        await supabase
          .from("product_variants")
          .update({ stock: Math.max(0, variant.stock - qty) })
          .eq("id", variant.id);
      }
    } catch (err) {
      console.warn(`Could not update variant stock for ID ${item.variant_id}:`, err.message);
    }
  }
};

/**
 * Save orders and order_items in ONE request
 * 1. orders table
 * 2. order_items table
 */
const CreateOrder = async (payload, userBy = "Customer", userId = null) => {
  let orderId = null;
  try {
    const items = payload.items || [];
    const computedItemsTotal = items.reduce((sum, item) => {
      return sum + (Number(item.items_amt) || 0) * (Number(item.quantity) || 1);
    }, 0);

    const itemsTotalAmt =
      payload.items_total_amt !== undefined && payload.items_total_amt !== null
        ? Number(payload.items_total_amt)
        : Number(computedItemsTotal.toFixed(2));
    const deliveryAmt = Number(payload.delivery_amt) || 0;
    const discount = Number(payload.discount) || 0;
    const totalAmt =
      payload.total_amt !== undefined && payload.total_amt !== null
        ? Number(payload.total_amt)
        : Math.max(0, Number((itemsTotalAmt + deliveryAmt - discount).toFixed(2)));

    // 1. Save main order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        order_number: (payload.order_number || "").trim() || generateOrderNumber(),
        user_id: userId ? Number(userId) : payload.user_id ? Number(payload.user_id) : null,
        contact_name: String(payload.contact_name).trim(),
        phone_number: sanitizePhoneNumber(payload.phone_number),
        email_address: String(payload.email_address).trim(),
        delivery_address: String(payload.delivery_address).trim(),
        city: String(payload.city).trim(),
        state: String(payload.state).trim(),
        pincode: Number(payload.pincode),
        items_total_amt: itemsTotalAmt,
        delivery_amt: deliveryAmt,
        discount,
        total_amt: totalAmt,
        delivery_status:
          payload.delivery_status !== undefined ? Number(payload.delivery_status) : 1,
        payment_status:
          payload.payment_status !== undefined ? Number(payload.payment_status) : 0,
        tracking_number: payload.tracking_number || null,
        created_by: userBy,
      })
      .select()
      .single();

    if (orderError) throw orderError;
    orderId = order.id;

    // 2. Next, save order_items
    let savedItems = [];
    if (items.length) {
      const { data: itemsData, error: itemsError } = await supabase
        .from("order_items")
        .insert(formatOrderItems(items, orderId, userBy))
        .select();

      if (itemsError) {
        await supabase.from("orders").delete().eq("id", orderId);
        throw itemsError;
      }
      savedItems = itemsData || [];
    }

    // 3. Decrement variant stock when variant_id is provided
    await decrementVariantStock(items);

    return {
      ...order,
      items: savedItems,
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

const GetAllOrders = async () => {
  try {
    const { data: orders, error } = await supabase
      .from("orders")
      .select("*")
      .order("id", { ascending: false });

    if (error) throw error;
    return await attachOrderItems(orders);
  } catch (error) {
    throw handleResponseError(error);
  }
};

const GetOrdersByUserId = async (userId) => {
  try {
    const { data: orders, error } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", Number(userId))
      .order("id", { ascending: false });

    if (error) throw error;
    return await attachOrderItems(orders);
  } catch (error) {
    throw handleResponseError(error);
  }
};

const GetOrderById = async (orderIdentifier) => {
  try {
    let query = supabase.from("orders").select("*");

    if (/^\d+$/.test(String(orderIdentifier))) {
      query = query.eq("id", Number(orderIdentifier));
    } else {
      query = query.eq("order_number", String(orderIdentifier).trim());
    }

    const { data: order, error } = await query.single();
    if (error) throw error;

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("id", { ascending: true });

    if (itemsError) throw itemsError;

    return {
      ...order,
      items: items || [],
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

const UpdateOrder = async (orderId, payload, userBy = "Admin") => {
  try {
    const updateData = {
      modified_by: userBy,
      modified_date: new Date().toISOString(),
    };

    if (payload.contact_name !== undefined) updateData.contact_name = String(payload.contact_name).trim();
    if (payload.phone_number !== undefined) updateData.phone_number = sanitizePhoneNumber(payload.phone_number);
    if (payload.email_address !== undefined) updateData.email_address = String(payload.email_address).trim();
    if (payload.delivery_address !== undefined) updateData.delivery_address = String(payload.delivery_address).trim();
    if (payload.city !== undefined) updateData.city = String(payload.city).trim();
    if (payload.state !== undefined) updateData.state = String(payload.state).trim();
    if (payload.pincode !== undefined) updateData.pincode = Number(payload.pincode);
    if (payload.items_total_amt !== undefined) updateData.items_total_amt = Number(payload.items_total_amt);
    if (payload.delivery_amt !== undefined) updateData.delivery_amt = Number(payload.delivery_amt);
    if (payload.discount !== undefined) updateData.discount = Number(payload.discount);
    if (payload.total_amt !== undefined) updateData.total_amt = Number(payload.total_amt);
    if (payload.delivery_status !== undefined) updateData.delivery_status = Number(payload.delivery_status);
    if (payload.payment_status !== undefined) updateData.payment_status = Number(payload.payment_status);
    if (payload.tracking_number !== undefined) {
      updateData.tracking_number = payload.tracking_number ? String(payload.tracking_number).trim() : null;
    }

    const { error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw error;

    if (payload.items) {
      await supabase.from("order_items").delete().eq("order_id", orderId);
      if (payload.items.length) {
        const { error: itemsError } = await supabase
          .from("order_items")
          .insert(formatOrderItems(payload.items, Number(orderId), userBy));
        if (itemsError) throw itemsError;
      }
    }

    return await GetOrderById(orderId);
  } catch (error) {
    throw handleResponseError(error);
  }
};

const UpdateOrderStatus = async (orderId, payload, userBy = "Admin") => {
  return await UpdateOrder(
    orderId,
    {
      delivery_status: payload.delivery_status,
      payment_status: payload.payment_status,
      tracking_number: payload.tracking_number,
    },
    userBy
  );
};

const DeleteOrder = async (orderId) => {
  try {
    await supabase.from("order_items").delete().eq("order_id", orderId);
    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", orderId)
      .select()
      .single();

    if (error) throw error;

    return {
      Status: 1,
      Message: "Order deleted successfully",
      id: orderId,
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

module.exports = {
  CreateOrder,
  GetAllOrders,
  GetOrderById,
  GetOrdersByUserId,
  UpdateOrder,
  UpdateOrderStatus,
  DeleteOrder,
};
