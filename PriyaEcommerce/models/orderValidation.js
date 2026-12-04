// PriyaEcommerce/models/orderValidation.js

/**
 * Helper to validate email format
 */
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Validates request payload for creating an order with items in one request
 */
const validateCreateOrder = (data) => {
  const errors = [];

  const contactName =
    data.contact_name ||
    data.contactName ||
    data.customer_name ||
    data.customerName;

  const rawPhone =
    data.phone_number ||
    data.phoneNumber ||
    data.phone ||
    data.mobile;

  const email =
    data.email_address ||
    data.emailAddress ||
    data.email;

  const address =
    data.delivery_address ||
    data.deliveryAddress ||
    data.address;

  const city = data.city;
  const state = data.state;
  const pincode = data.pincode;

  const items = data.items || data.order_items || data.orderItems;

  if (!contactName || typeof contactName !== "string" || !contactName.trim()) {
    errors.push("contact_name is required");
  }

  if (!rawPhone) {
    errors.push("phone_number is required");
  } else {
    const digitsOnly = String(rawPhone).replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      errors.push("phone_number must contain at least 10 digits");
    }
  }

  if (!email || typeof email !== "string" || !isValidEmail(email.trim())) {
    errors.push("Valid email_address is required");
  }

  if (!address || typeof address !== "string" || !address.trim()) {
    errors.push("delivery_address is required");
  }

  if (!city || typeof city !== "string" || !city.trim()) {
    errors.push("city is required");
  }

  if (!state || typeof state !== "string" || !state.trim()) {
    errors.push("state is required");
  }

  if (pincode === undefined || pincode === null || pincode === "" || isNaN(Number(pincode))) {
    errors.push("pincode is required and must be a valid number");
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    errors.push("items array is required and must contain at least one order item");
  } else {
    items.forEach((item, index) => {
      if (!item || typeof item !== "object") {
        errors.push(`items[${index}] must be a valid item object`);
        return;
      }

      const productId = item.product_id !== undefined ? item.product_id : item.productId;
      if (productId === undefined || productId === null || isNaN(Number(productId))) {
        errors.push(`items[${index}].product_id is required and must be a number`);
      }

      const quantity = item.quantity !== undefined ? item.quantity : 1;
      if (isNaN(Number(quantity)) || Number(quantity) <= 0) {
        errors.push(`items[${index}].quantity must be a positive integer`);
      }

      const itemAmt = item.items_amt !== undefined ? item.items_amt : (item.price !== undefined ? item.price : item.amount);
      if (itemAmt !== undefined && (isNaN(Number(itemAmt)) || Number(itemAmt) < 0)) {
        errors.push(`items[${index}].items_amt must be a non-negative number`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

/**
 * Validates request payload for updating order status
 */
const validateUpdateOrderStatus = (data) => {
  const errors = [];

  if (data.delivery_status !== undefined && data.delivery_status !== null) {
    const ds = Number(data.delivery_status);
    if (isNaN(ds) || ds < 1 || ds > 5) {
      errors.push("delivery_status must be an integer between 1 (Placed) and 5 (Cancelled)");
    }
  }

  if (data.payment_status !== undefined && data.payment_status !== null) {
    const ps = Number(data.payment_status);
    if (isNaN(ps) || ps < 0 || ps > 3) {
      errors.push("payment_status must be an integer between 0 (Pending) and 3 (Refunded)");
    }
  }

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

module.exports = {
  validateCreateOrder,
  validateUpdateOrderStatus,
};

