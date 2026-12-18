// PriyaEcommerce/models/orderValidation.js

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateItemsArray = (items, errors, required = true) => {
  if (items === undefined || items === null) {
    if (required) errors.push("items array is required and must contain at least one order item");
    return;
  }

  if (!Array.isArray(items) || (required && items.length === 0)) {
    errors.push("items array is required and must contain at least one order item");
    return;
  }

  items.forEach((item, index) => {
    if (!item || typeof item !== "object") {
      errors.push(`items[${index}] must be an object`);
      return;
    }

    if (item.product_id === undefined || item.product_id === null || isNaN(Number(item.product_id))) {
      errors.push(`items[${index}].product_id is required and must be a number`);
    }

    if (item.quantity !== undefined && (isNaN(Number(item.quantity)) || Number(item.quantity) <= 0)) {
      errors.push(`items[${index}].quantity must be a positive integer`);
    }

    if (item.items_amt !== undefined && (isNaN(Number(item.items_amt)) || Number(item.items_amt) < 0)) {
      errors.push(`items[${index}].items_amt must be a non-negative number`);
    }
  });
};

const validateStatusFields = (data, errors) => {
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
};

const validateCreateOrder = (data) => {
  const errors = [];

  if (!data.contact_name || typeof data.contact_name !== "string" || !data.contact_name.trim()) {
    errors.push("contact_name is required");
  }

  if (!data.phone_number) {
    errors.push("phone_number is required");
  } else if (String(data.phone_number).replace(/\D/g, "").length < 10) {
    errors.push("phone_number must contain at least 10 digits");
  }

  if (!data.email_address || typeof data.email_address !== "string" || !isValidEmail(data.email_address.trim())) {
    errors.push("Valid email_address is required");
  }

  if (!data.delivery_address || typeof data.delivery_address !== "string" || !data.delivery_address.trim()) {
    errors.push("delivery_address is required");
  }

  if (!data.city || typeof data.city !== "string" || !data.city.trim()) {
    errors.push("city is required");
  }

  if (!data.state || typeof data.state !== "string" || !data.state.trim()) {
    errors.push("state is required");
  }

  if (data.pincode === undefined || data.pincode === null || data.pincode === "" || isNaN(Number(data.pincode))) {
    errors.push("pincode is required and must be a valid number");
  }

  validateStatusFields(data, errors);
  validateItemsArray(data.items, errors, true);

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

const validateUpdateOrder = (data) => {
  const errors = [];

  if (data.phone_number !== undefined && String(data.phone_number).replace(/\D/g, "").length < 10) {
    errors.push("phone_number must contain at least 10 digits");
  }

  if (data.email_address !== undefined && (typeof data.email_address !== "string" || !isValidEmail(data.email_address.trim()))) {
    errors.push("Valid email_address is required");
  }

  if (data.pincode !== undefined && (data.pincode === "" || isNaN(Number(data.pincode)))) {
    errors.push("pincode must be a valid number");
  }

  validateStatusFields(data, errors);
  validateItemsArray(data.items, errors, false);

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

const validateUpdateOrderStatus = (data) => {
  const errors = [];
  validateStatusFields(data, errors);

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

module.exports = {
  validateCreateOrder,
  validateUpdateOrder,
  validateUpdateOrderStatus,
};
