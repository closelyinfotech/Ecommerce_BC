// PriyaEcommerce/models/productValidation.js

const VALID_BOOLEAN_VALUES = [true, false, "true", "false", 1, 0, "1", "0"];

const validateImagesArray = (images, errors) => {
  if (images === undefined || images === null) return;
  if (!Array.isArray(images)) {
    errors.push("images must be an array");
    return;
  }

  images.forEach((img, index) => {
    const source =
      typeof img === "string" ? img : img?.image_url || img?.base64;
    if (!source || typeof source !== "string") {
      errors.push(`images[${index}].image_url or images[${index}].base64 is required`);
    }

    if (typeof img === "object" && img !== null) {
      const rawCover =
        img.IsCoverImg ?? img.is_cover_img ?? img.isCoverImg ?? img.iscoverimg;
      if (
        rawCover !== undefined &&
        rawCover !== null &&
        rawCover !== "" &&
        !VALID_BOOLEAN_VALUES.includes(rawCover)
      ) {
        errors.push(`images[${index}].IsCoverImg must be a boolean`);
      }
    }
  });
};

const validateVariantsArray = (variants, errors) => {
  if (variants === undefined || variants === null) return;
  if (!Array.isArray(variants)) {
    errors.push("variants must be an array");
    return;
  }

  variants.forEach((v, index) => {
    if (typeof v !== "object" || v === null) {
      errors.push(`variants[${index}] must be an object`);
      return;
    }

    if (v.amount !== undefined && (isNaN(Number(v.amount)) || Number(v.amount) < 0)) {
      errors.push(`variants[${index}].amount must be a non-negative number`);
    }
    if (
      v.compare_at_price !== undefined &&
      v.compare_at_price !== null &&
      v.compare_at_price !== ""
    ) {
      if (isNaN(Number(v.compare_at_price)) || Number(v.compare_at_price) < 0) {
        errors.push(`variants[${index}].compare_at_price must be a non-negative number`);
      }
    }
    if (v.stock !== undefined && (isNaN(Number(v.stock)) || Number(v.stock) < 0)) {
      errors.push(`variants[${index}].stock must be a non-negative number`);
    }
  });
};

const validateCreateProduct = (data) => {
  const errors = [];

  if (!data.products_name || typeof data.products_name !== "string" || !data.products_name.trim()) {
    errors.push("products_name is required and cannot be empty");
  }

  if (data.products_code !== undefined && data.products_code !== null && data.products_code !== "") {
    if (typeof data.products_code !== "string" && typeof data.products_code !== "number") {
      errors.push("products_code must be a string or number");
    }
  }

  if (data.category !== undefined && data.category !== null && data.category !== "") {
    if (typeof data.category !== "string" && typeof data.category !== "number") {
      errors.push("category must be a string or number");
    }
  }

  validateImagesArray(data.images, errors);
  validateVariantsArray(data.variants, errors);

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

const validateUpdateProduct = (data) => {
  const errors = [];

  if (data.category !== undefined && data.category !== null && data.category !== "") {
    if (typeof data.category !== "string" && typeof data.category !== "number") {
      errors.push("category must be a string or number");
    }
  }

  validateImagesArray(data.images, errors);
  validateVariantsArray(data.variants, errors);

  return {
    isValid: errors.length === 0,
    message: errors.join(", "),
    errors,
  };
};

module.exports = {
  validateCreateProduct,
  validateUpdateProduct,
};
