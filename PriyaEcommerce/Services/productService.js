const { supabase } = require("../../config/supabase");
const handleResponseError = require("../../utils/errorHandler");
const {
  getDatedProductFolder,
  getImageFormat,
  saveBase64File,
  deleteLocalImage,
} = require("../../utils/imageStorage");

const parseIsCoverImg = (img) => {
  if (typeof img !== "object" || img === null) return false;
  const raw =
    img.IsCoverImg ?? img.is_cover_img ?? img.isCoverImg ?? img.iscoverimg;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    return raw.toLowerCase() === "true" || raw === "1";
  }
  if (typeof raw === "number") return raw === 1;
  return false;
};

const getImageColorKey = (img) => {
  const rawColor = typeof img === "object" && img !== null ? img.color : "";
  return (rawColor || "").trim().toLowerCase() || "__default__";
};

const formatImages = (images, productId, baseURL = "") => {
  const folderName = getDatedProductFolder(productId);
  const colorHasExplicitCover = new Set();
  (images || []).forEach((img) => {
    if (parseIsCoverImg(img)) {
      colorHasExplicitCover.add(getImageColorKey(img));
    }
  });

  const assignedCoverForColor = new Set();

  return (images || []).map((img, index) => {
    const savedBase64 = saveBase64File(img, folderName, baseURL, index);
    const rawUrl = typeof img === "string" ? img : img.image_url;
    const colorKey = getImageColorKey(img);

    let isCover = false;
    if (colorHasExplicitCover.has(colorKey)) {
      if (parseIsCoverImg(img) && !assignedCoverForColor.has(colorKey)) {
        isCover = true;
        assignedCoverForColor.add(colorKey);
      }
    } else if (!assignedCoverForColor.has(colorKey)) {
      isCover = true;
      assignedCoverForColor.add(colorKey);
    }

    return {
      product_id: productId,
      image_url: savedBase64 ? savedBase64.image_url : rawUrl,
      image_format: savedBase64
        ? savedBase64.image_format
        : (typeof img === "object" && img.image_format) || getImageFormat(rawUrl),
      color: typeof img === "object" ? img.color || null : null,
      IsCoverImg: isCover,
    };
  });
};

const formatVariants = (variants, productId) => {
  return (variants || []).map((v) => ({
    product_id: productId,
    size: v.size || null,
    color: v.color || null,
    stock: Number(v.stock) || 0,
    amount: Number(v.amount) || 0,
    compare_at_price: v.compare_at_price ? Number(v.compare_at_price) : null,
  }));
};

/**
 * Save product, product_variants, and product_images in ONE request
 * 1. products table
 * 2. product_variants table
 * 3. product_images table (saves base64 files into uploads/products/<productId>_<yyyyMMdd>/ and stores dynamic path)
 */
const CreateProduct = async (payload, userBy = "Admin", baseURL = "") => {
  let productId = null;
  try {
    // 1. Save main product
    const { data: product, error } = await supabase
      .from("products")
      .insert({
        products_name: payload.products_name,
        products_code: payload.products_code || null,
        description: payload.description || null,
        fabric: payload.fabric || null,
        care_instructions: payload.care_instructions || null,
        is_new: payload.is_new || false,
        is_bestseller: payload.is_bestseller || false,
        is_active: payload.is_active ?? true,
        created_by: userBy,
      })
      .select()
      .single();

    if (error) throw error;
    productId = product.products_sk;

    // 2. Next, save product_variants
    let savedVariants = [];
    if (payload.variants?.length) {
      const { data: variantsData, error: variantError } = await supabase
        .from("product_variants")
        .insert(formatVariants(payload.variants, productId))
        .select();

      if (variantError) {
        await supabase.from("products").delete().eq("products_sk", productId);
        throw variantError;
      }
      savedVariants = variantsData || [];
    }

    // 3. Next, save product_images (saves image file in Node & stores dynamic path in DB)
    let savedImages = [];
    if (payload.images?.length) {
      let formattedImages = [];
      try {
        formattedImages = formatImages(payload.images, productId, baseURL);
      } catch (fileErr) {
        await supabase.from("product_variants").delete().eq("product_id", productId);
        await supabase.from("products").delete().eq("products_sk", productId);
        throw fileErr;
      }

      const { data: imagesData, error: imageError } = await supabase
        .from("product_images")
        .insert(formattedImages)
        .select();

      if (imageError) {
        formattedImages.forEach((img) => deleteLocalImage(img.image_url));
        await supabase.from("product_variants").delete().eq("product_id", productId);
        await supabase.from("products").delete().eq("products_sk", productId);
        throw imageError;
      }
      savedImages = imagesData || [];
    }

    return {
      ...product,
      variants: savedVariants,
      images: savedImages,
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

const GetAllProducts = async () => {
  try {
    const { data: products, error } = await supabase
      .from("products")
      .select("*")
      .order("products_sk", { ascending: false });
    if (error) throw error;
    if (!products || products.length === 0) return [];

    const productIds = products.map((p) => p.products_sk);

    const [{ data: variants }, { data: images }] = await Promise.all([
      supabase.from("product_variants").select("*").in("product_id", productIds),
      supabase.from("product_images").select("*").in("product_id", productIds),
    ]);

    const variantMap = {};
    (variants || []).forEach((v) => {
      if (!variantMap[v.product_id]) variantMap[v.product_id] = [];
      variantMap[v.product_id].push(v);
    });

    const imageMap = {};
    (images || []).forEach((img) => {
      if (!imageMap[img.product_id]) imageMap[img.product_id] = [];
      imageMap[img.product_id].push(img);
    });

    return products.map((p) => ({
      ...p,
      variants: variantMap[p.products_sk] || [],
      images: imageMap[p.products_sk] || [],
    }));
  } catch (error) {
    throw handleResponseError(error);
  }
};

const GetProductById = async (productId) => {
  try {
    const { data: product, error } = await supabase
      .from("products")
      .select("*")
      .eq("products_sk", productId)
      .single();

    if (error) throw error;

    const [{ data: variants }, { data: images }] = await Promise.all([
      supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", productId)
        .order("id", { ascending: true }),
      supabase
        .from("product_images")
        .select("*")
        .eq("product_id", productId)
        .order("id", { ascending: true }),
    ]);

    return {
      ...product,
      variants: variants || [],
      images: images || [],
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

const UpdateProduct = async (productId, payload, userBy = "Admin", baseURL = "") => {
  try {
    const updateData = {
      modified_by: userBy,
      modified_date: new Date().toISOString(),
    };
    if (payload.products_name !== undefined) updateData.products_name = payload.products_name;
    if (payload.products_code !== undefined) updateData.products_code = payload.products_code;
    if (payload.description !== undefined) updateData.description = payload.description;
    if (payload.fabric !== undefined) updateData.fabric = payload.fabric;
    if (payload.care_instructions !== undefined) updateData.care_instructions = payload.care_instructions;
    if (payload.is_new !== undefined) updateData.is_new = payload.is_new;
    if (payload.is_bestseller !== undefined) updateData.is_bestseller = payload.is_bestseller;
    if (payload.is_active !== undefined) updateData.is_active = payload.is_active;

    const { error } = await supabase
      .from("products")
      .update(updateData)
      .eq("products_sk", productId);

    if (error) throw error;

    if (payload.variants) {
      await supabase.from("product_variants").delete().eq("product_id", productId);
      if (payload.variants.length) {
        const { error: variantError } = await supabase
          .from("product_variants")
          .insert(formatVariants(payload.variants, productId));
        if (variantError) throw variantError;
      }
    }

    if (payload.images) {
      const { data: oldImages } = await supabase
        .from("product_images")
        .select("image_url")
        .eq("product_id", productId);

      await supabase.from("product_images").delete().eq("product_id", productId);

      const formattedImages = formatImages(payload.images, productId, baseURL);
      if (formattedImages.length) {
        const { error: imageError } = await supabase
          .from("product_images")
          .insert(formattedImages);
        if (imageError) throw imageError;
      }

      const nextUrls = new Set(formattedImages.map((img) => img.image_url));
      (oldImages || []).forEach((oldImg) => {
        if (oldImg.image_url && !nextUrls.has(oldImg.image_url)) {
          deleteLocalImage(oldImg.image_url);
        }
      });
    }

    return await GetProductById(productId);
  } catch (error) {
    throw handleResponseError(error);
  }
};

const DeleteProduct = async (productId) => {
  try {
    const { data: existingImages } = await supabase
      .from("product_images")
      .select("image_url")
      .eq("product_id", productId);

    await supabase.from("product_variants").delete().eq("product_id", productId);
    await supabase.from("product_images").delete().eq("product_id", productId);
    const { error } = await supabase.from("products").delete().eq("products_sk", productId);

    if (error) throw error;

    (existingImages || []).forEach((img) => {
      deleteLocalImage(img.image_url);
    });

    return {
      Status: 1,
      Message: "Product deleted successfully",
      products_sk: productId,
    };
  } catch (error) {
    throw handleResponseError(error);
  }
};

module.exports = {
  CreateProduct,
  GetAllProducts,
  GetProductById,
  UpdateProduct,
  DeleteProduct,
};
