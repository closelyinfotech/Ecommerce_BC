# 📖 Priya Couture E-Commerce API - Complete Specification Document

A comprehensive reference for all REST API endpoints in **`Priya_EcommerceBC_Node`**.

- **Base URL:** `http://localhost:8025`
- **Authentication:** Bearer JWT (`Authorization: Bearer <token>`)
- **Underlying Database:** Supabase PostgreSQL (`tbl_userlogindetails`, `comconstant`, `sp_userlogindetails_get`, `sp_userlogindetails_trans`)

---

## 📑 Table of Contents

1. [Global Response Standards](#1-global-response-standards)
2. [Public Authentication Endpoints](#2-public-authentication-endpoints)
   - [2.1 Server Health Probe](#21-server-health-probe)
   - [2.2 User Registration](#22-user-registration)
   - [2.3 User Login](#23-user-login)
   - [2.4 Direct Client Token Generation](#24-direct-client-token-generation)
3. [User Management Endpoints (Requires JWT)](#3-user-management-endpoints-requires-jwt)
   - [3.1 Get Authenticated User Profile](#31-get-authenticated-user-profile)
   - [3.2 Get All Users (`GetAll`)](#32-get-all-users-getall)
   - [3.3 Get User by ID (`GetbyId`)](#33-get-user-by-id-getbyid)
   - [3.4 Search Users by Username (`SearchUser`)](#34-search-users-by-username-searchuser)
   - [3.5 Insert New User (`INSERT`)](#35-insert-new-user-insert)
   - [3.6 Update User Details (`UPDATE`)](#36-update-user-details-update)
   - [3.7 Delete User (`DELETE`)](#37-delete-user-delete)
4. [Common Constants Endpoints (`comconstant`)](#4-common-constants-endpoints-comconstant)
   - [4.1 Get Constants by Category_Name](#41-get-constants-by-category_name-where-condition)
   - [4.2 Get All Constants](#42-get-all-constants)
   - [4.3 Get Constant by ID](#43-get-constant-by-id)
   - [4.4 Insert New Constant](#44-insert-new-constant)
   - [4.5 Update Constant Details](#45-update-constant-details)
   - [4.6 Delete / Deactivate Constant](#46-delete--deactivate-constant)
5. [Products, Images & Variants Endpoints](#5-products-images--variants-endpoints)
   - [5.1 Create Product with Images & Variants (Single Request)](#51-create-product-with-images--variants-single-request)
   - [5.2 Get All Products](#52-get-all-products)
   - [5.3 Get Product by ID](#53-get-product-by-id)
   - [5.4 Update Product Details, Images or Variants](#54-update-product-details-images-or-variants)
   - [5.5 Delete / Deactivate Product](#55-delete--deactivate-product)
6. [Orders & Order Items Endpoints](#6-orders--order-items-endpoints)
   - [6.1 Create Order with Order Items (Single Request)](#61-create-order-with-order-items-single-request)
   - [6.2 Get All Orders](#62-get-all-orders)
   - [6.3 Get Order by ID or Order Number](#63-get-order-by-id-or-order-number)
   - [6.4 Get Orders by User ID](#64-get-orders-by-user-id)
   - [6.5 Update Order Status](#65-update-order-status)
   - [6.6 Update Order Details](#66-update-order-details)
   - [6.7 Cancel / Delete Order](#67-cancel--delete-order)

---

## 1. Global Response Standards

Following the **Life Claim (`Life-Broker-Node18-04-26 1`)** enterprise envelope format:

### Standard Success Response (HTTP 200 / 201)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": { ... }
  }
}
```

### Standard Error Response (HTTP 400 / 401 / 403 / 404 / 500)
```json
{
  "code": 0,
  "status": "Error",
  "data": {
    "error": [
      {
        "errorMessage": "Detailed error explanation",
        "status": 401
      }
    ]
  }
}
```

---

## 2. Public Authentication Endpoints

### 2.1 Server Health Probe
- **Method:** `GET`
- **URL:** `http://localhost:8025/api/health`

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "service": "Priya Couture E-Commerce API",
    "status": "Healthy",
    "timestamp": "2026-10-30T16:15:00.000Z",
    "supabaseConfigured": true
  }
}
```

---

### 2.2 User Registration
- **Method:** `POST`
- **URL:** `http://localhost:8025/api/auth/register`
- **Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "Username": "DivyaSharma",
  "Password": "SecurePassword@123",
  "MobileNo": "9876543210",
  "UserBy": "Self"
}
```

#### Response (201 Created)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "user": {
        "User_SK": 2,
        "Username": "DivyaSharma",
        "MobileNo": "9876543210",
        "IsActive": true
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "tokenType": "Bearer",
      "expiresIn": "24h"
    }
  }
}
```

---

### 2.3 User Login
- **Method:** `POST`
- **URL:** `http://localhost:8025/api/auth/login`
- **Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "Username": "PriyaAdmin",
  "Password": "Priya@123"
}
```

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "user": {
        "User_SK": 1,
        "Username": "PriyaAdmin",
        "MobileNo": "9876543210",
        "IsActive": true
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "tokenType": "Bearer",
      "expiresIn": "24h"
    }
  }
}
```

---

### 2.4 Direct Client Token Generation
- **Method:** `POST`
- **URL:** `http://localhost:8025/api/auth/token`
- **Headers:** `Content-Type: application/json`

```json
{
  "username": "admin@priyacouture.com",
  "password": "adminpassword"
}
```

---

## 3. User Management Endpoints (Requires JWT)

> **Header required:** `Authorization: Bearer <your_access_token>`

- **3.1 Profile:** `GET http://localhost:8025/api/priya/ecommerce/users/profile`
- **3.2 Get All:** `GET http://localhost:8025/api/priya/ecommerce/users/list`
- **3.3 Get by ID:** `GET http://localhost:8025/api/priya/ecommerce/users/:id`
- **3.4 Search:** `GET http://localhost:8025/api/priya/ecommerce/users/search?username=Priya`
- **3.5 Insert:** `POST http://localhost:8025/api/priya/ecommerce/users/insert`
  ```json
  {
    "Username": "AnanyaRao",
    "Password": "CustomPassword@456",
    "MobileNo": "9876500001",
    "IsActive": true,
    "UserBy": "Admin"
  }
  ```
- **3.6 Update:** `PUT http://localhost:8025/api/priya/ecommerce/users/update/:id`
  ```json
  {
    "Username": "AnanyaRaoUpdated",
    "MobileNo": "9876500099",
    "IsActive": true,
    "UserBy": "AdminEditor"
  }
  ```
- **3.7 Delete:** `DELETE http://localhost:8025/api/priya/ecommerce/users/delete/:id`

---

## 4. Common Constants Endpoints (`comconstant`)

Endpoints for retrieving and managing lookup values (e.g., categories, sizes, colors, payment modes, tracking stages) stored in Supabase `public.comconstant`.

---

### 4.1 Get Constants by Category_Name (WHERE Condition)
Queries constants filtered specifically by `Category_Name` where `IsActive = true`.

- **Method:** `GET`
- **URL Option A (Path param):** `http://localhost:8025/api/priya/ecommerce/constants/category/:categoryName`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/constants/category/ProductCategory`)*
- **URL Option B (Query param):** `http://localhost:8025/api/priya/ecommerce/constants/category?Category_Name=Size`
- **Headers:** None required (Public / Front-end ready)

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": [
      {
        "constant_sk": 1,
        "constant_name": "Sarees",
        "category_name": "ProductCategory",
        "constant_value": 1,
        "isactive": true,
        "createdby": "System",
        "createddate": "2026-10-30T17:00:00.000Z",
        "modifiedby": null,
        "modifieddate": null
      },
      {
        "constant_sk": 2,
        "constant_name": "Kurtis",
        "category_name": "ProductCategory",
        "constant_value": 2,
        "isactive": true,
        "createdby": "System",
        "createddate": "2026-10-30T17:00:00.000Z",
        "modifiedby": null,
        "modifieddate": null
      }
    ]
  }
}
```

---

### 4.2 Get All Constants
Retrieves all constants with optional query filters.

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/constants/list`  
  *(Alternative alias: `http://localhost:8025/api/priya/ecommerce/constants/`)*
- **Query Parameters (Optional):**
  - `category`: Filter by Category_Name
  - `search`: Search text across Constant_Name or Category_Name
  - `isActive`: `true` or `false`

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": [
      {
        "constant_sk": 1,
        "constant_name": "Sarees",
        "category_name": "ProductCategory",
        "constant_value": 1,
        "isactive": true,
        "createdby": "System",
        "createddate": "2026-10-30T17:00:00.000Z"
      }
    ]
  }
}
```

---

### 4.3 Get Constant by ID
- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/constants/:id`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/constants/1`)*

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "constant_sk": 1,
      "constant_name": "Sarees",
      "category_name": "ProductCategory",
      "constant_value": 1,
      "isactive": true,
      "createdby": "System",
      "createddate": "2026-10-30T17:00:00.000Z",
      "modifiedby": null,
      "modifieddate": null
    }
  }
}
```

---

### 4.4 Insert New Constant
Inserts a new lookup constant into `public.comconstant`.

- **Method:** `POST`
- **URL:** `http://localhost:8025/api/priya/ecommerce/constants/insert`  
  *(Alternative alias: `http://localhost:8025/api/priya/ecommerce/constants/`)*
- **Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "Constant_Name": "Dupattas",
  "Category_Name": "ProductCategory",
  "Constant_value": 5,
  "IsActive": true,
  "Createdby": "Admin"
}
```

#### Response (201 Created)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "Status": 1,
      "Message": "Constant inserted successfully",
      "Constant_SK": 6,
      "data": {
        "constant_sk": 6,
        "constant_name": "Dupattas",
        "category_name": "ProductCategory",
        "constant_value": 5,
        "isactive": true,
        "createdby": "Admin",
        "createddate": "2026-10-30T17:35:00.000Z"
      }
    }
  }
}
```

#### Error Response (409 Conflict - Duplicate)
```json
{
  "code": 0,
  "status": "Error",
  "data": {
    "error": [
      {
        "errorMessage": "Constant 'Dupattas' already exists in Category 'ProductCategory'.",
        "status": 0
      }
    ]
  }
}
```

---

### 4.5 Update Constant Details
Updates fields for an existing constant record by `Constant_SK`. Automatically updates `modifieddate` and `modifiedby`.

- **Method:** `PUT`
- **URL:** `http://localhost:8025/api/priya/ecommerce/constants/update/:id`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/constants/update/6`)*
- **Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "Constant_Name": "Silk Dupattas",
  "Constant_value": 6,
  "IsActive": true,
  "Modifiedby": "AdminEditor"
}
```

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "Status": 1,
      "Message": "Constant updated successfully",
      "data": {
        "constant_sk": 6,
        "constant_name": "Silk Dupattas",
        "category_name": "ProductCategory",
        "constant_value": 6,
        "isactive": true,
        "modifiedby": "AdminEditor",
        "modifieddate": "2026-10-30T17:40:00.000Z"
      }
    }
  }
}
```

---

### 4.6 Delete / Deactivate Constant
Deactivates (`isactive = false`) or permanently deletes a constant by `Constant_SK`.

- **Method:** `DELETE`
- **URL (Soft delete):** `http://localhost:8025/api/priya/ecommerce/constants/delete/:id`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/constants/delete/6`)*
- **URL (Permanent delete):** `http://localhost:8025/api/priya/ecommerce/constants/delete/:id?permanent=true`

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "Status": 1,
      "Message": "Constant deactivated successfully"
    }
  }
}
```

---

## 5. Products, Images & Variants Endpoints

Handles products with their nested images (`product_images`) and variants (`product_variants`).  
Images are saved locally on the Node.js server under `uploads/products/<productId>_<yyyyMMdd>/` (for Base64 JSON uploads) or `uploads/products/` (for `multipart/form-data` uploads), and only the dynamic URL path (`http://localhost:8025/uploads/products/...`) is saved in the `product_images` table.

### 5.0 Upload Product Images (Save in Node)
Uploads one or more image files (`JPG`, `PNG`, `WEBP`, `GIF`, max 5MB each) to Node.js disk storage and returns their saved paths.

- **Method:** `POST`
- **URL:** `http://localhost:8025/api/priya/ecommerce/products/upload`
- **Headers:** `Authorization: Bearer <token>` *(optional)*
- **Body (`multipart/form-data`):**
  - `images`: One or more image files

#### Response (201 Created)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "images": [
        {
          "image_url": "/uploads/products/product-1733076000000-123456.jpg",
          "full_url": "http://localhost:8025/uploads/products/product-1733076000000-123456.jpg",
          "image_format": "jpg",
          "file_name": "product-1733076000000-123456.jpg",
          "original_name": "banarasi-red-front.jpg",
          "size": 102400
        }
      ]
    }
  }
}
```

---

### 5.1 Create Product with Images & Variants (Single Request)
Saves product data, image paths, and variants simultaneously. Supports both **`application/json`** (using uploaded `/uploads/products/...` paths) and **`multipart/form-data`** (uploading files and saving the product in 1 request).

- **Method:** `POST`
- **URL:** `http://localhost:8025/api/priya/ecommerce/products`
- **Headers:** `Content-Type: application/json` *(or `multipart/form-data`)*, `Authorization: Bearer <token>` *(optional)*

#### Request Body
```json
{
  "products_code": "PRD-10101",
  "products_name": "Royal Banarasi Silk Saree",
  "description": "Authentic handloom pure silk Banarasi saree with intricate golden zari work.",
  "fabric": "Pure Banarasi Silk",
  "care_instructions": "Dry clean only. Store in muslin cloth.",
  "is_new": true,
  "is_bestseller": true,
  "is_active": true,
  "created_by": "Admin",
  "images": [
    {
      "image_url": "https://example.com/images/banarasi-red-front.jpg",
      "image_format": "jpg",
      "color": "Crimson Red & Gold",
      "IsCoverImg": true
    },
    {
      "image_url": "https://example.com/images/banarasi-red-pallu.png",
      "image_format": "png",
      "color": "Crimson Red & Gold",
      "IsCoverImg": false
    }
  ],
  "variants": [
    {
      "size": "Free Size",
      "color": "Crimson Red & Gold",
      "stock": 25,
      "amount": 7999.00,
      "compare_at_price": 9999.00
    },
    {
      "size": "Free Size",
      "color": "Emerald Green & Gold",
      "stock": 15,
      "amount": 8499.00,
      "compare_at_price": 10499.00
    }
  ]
}
```

#### Response (201 Created)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "products_sk": 1,
      "products_code": "PRD-10101",
      "products_name": "Royal Banarasi Silk Saree",
      "description": "Authentic handloom pure silk Banarasi saree with intricate golden zari work.",
      "fabric": "Pure Banarasi Silk",
      "care_instructions": "Dry clean only. Store in muslin cloth.",
      "is_new": true,
      "is_bestseller": true,
      "is_active": true,
      "rating_avg": 0,
      "rating_count": 0,
      "created_date": "2026-11-01T17:30:00.000Z",
      "created_by": "Admin",
      "modified_date": null,
      "modified_by": null,
      "images": [
        {
          "id": 1,
          "product_id": 1,
          "image_url": "https://example.com/images/banarasi-red-front.jpg",
          "image_format": "jpg",
          "color": "Crimson Red & Gold",
          "IsCoverImg": true
        },
        {
          "id": 2,
          "product_id": 1,
          "image_url": "https://example.com/images/banarasi-red-pallu.png",
          "image_format": "png",
          "color": "Crimson Red & Gold",
          "IsCoverImg": false
        }
      ],
      "variants": [
        {
          "id": 1,
          "product_id": 1,
          "size": "Free Size",
          "color": "Crimson Red & Gold",
          "stock": 25,
          "amount": 7999.00,
          "compare_at_price": 9999.00
        },
        {
          "id": 2,
          "product_id": 1,
          "size": "Free Size",
          "color": "Emerald Green & Gold",
          "stock": 15,
          "amount": 8499.00,
          "compare_at_price": 10499.00
        }
      ]
    }
  }
}
```

---

### 5.2 Get All Products
Retrieves products with pagination, search, sorting, and nested images & variants.

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/products`
- **Query Parameters (Optional):**
  - `search`: Search keyword matching `products_name` or `description`
  - `fabric`: Filter by fabric (e.g., `Silk`, `Cotton`)
  - `is_new`: `true` / `false`
  - `is_bestseller`: `true` / `false`
  - `is_active`: `true` / `false` (default: `true`)
  - `min_price`: Minimum amount
  - `max_price`: Maximum amount
  - `page`: Page number (default: `1`)
  - `limit`: Items per page (default: `50`)
  - `sort_by`: Field name (default: `products_sk`)
  - `sort_order`: `desc` or `asc` (default: `desc`)

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "products": [
        {
          "products_sk": 1,
          "products_code": 10101,
          "products_name": "Royal Banarasi Silk Saree",
          "amount": 7999.00,
          "compare_at_price": 9999.00,
          "fabric": "Pure Banarasi Silk",
          "is_active": true,
          "images": [ ... ],
          "variants": [ ... ]
        }
      ],
      "pagination": {
        "total": 1,
        "page": 1,
        "limit": 50,
        "totalPages": 1
      }
    }
  }
}
```

---

### 5.3 Get Product by ID
Retrieves single product by `products_sk` with all its images and variants.

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/products/:id`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/products/1`)*

#### Response (200 OK)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "products_sk": 1,
      "products_code": 10101,
      "products_name": "Royal Banarasi Silk Saree",
      "amount": 7999.00,
      "images": [ ... ],
      "variants": [ ... ]
    }
  }
}
```

---

### 5.4 Update Product Details, Images or Variants
Updates product fields and replaces images or variants if arrays are supplied.

- **Method:** `PUT`
- **URL:** `http://localhost:8025/api/priya/ecommerce/products/:id`  
  *(Example: `http://localhost:8025/api/priya/ecommerce/products/1`)*
- **Headers:** `Content-Type: application/json`

#### Request Body (All fields optional)
```json
{
  "Amount": 7499.00,
  "compare_at_price": 8999.00,
  "is_bestseller": true,
  "variants": [
    {
      "size": "Free Size",
      "color": "Crimson Red & Gold",
      "stock": 30
    }
  ]
}
```

---

### 5.5 Delete / Deactivate Product
Deactivates (`is_active = false`) or permanently deletes a product and its associated images & variants.

- **Method:** `DELETE`
- **URL (Soft Deactivate):** `http://localhost:8025/api/priya/ecommerce/products/:id`
- **URL (Permanent Delete):** `http://localhost:8025/api/priya/ecommerce/products/:id?permanent=true`

---

## 6. Orders & Order Items Endpoints

Handles order placement, customer checkout, tracking, order items, and status workflow.  
**Key Feature:** Saving order header (`orders`) and all line items (`order_items`) is executed in **ONE single request** (`POST /api/priya/ecommerce/orders`).

### 6.1 Create Order with Order Items (Single Request)
Places an order, auto-generates order number (if omitted), calculates amounts, records items, and decrements variant stock.

- **Method:** `POST`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders`  
  *(Alternative aliases: `/orders/insert`, `/orders/create`)*
- **Headers:** `Content-Type: application/json`, `Authorization: Bearer <token>` *(optional for guest checkout)*

#### Request Body
```json
{
  "order_number": "ORD-20261101-789012",
  "user_id": 1,
  "contact_name": "Priya Sharma",
  "phone_number": "9876543210",
  "email_address": "priya.sharma@example.com",
  "delivery_address": "123 Green Valley, Flat 4B",
  "city": "Bengaluru",
  "state": "Karnataka",
  "pincode": 560001,
  "delivery_amt": 150.00,
  "discount": 500.00,
  "items": [
    {
      "product_id": 1,
      "variant_id": 1,
      "product_name": "Royal Banarasi Silk Saree",
      "items_amt": 7999.00,
      "quantity": 1
    }
  ]
}
```

> **Note on Amounts:** If `items_total_amt` or `total_amt` are not provided in the request body, the backend automatically calculates them:  
> `items_total_amt = SUM(items_amt * quantity)`  
> `total_amt = items_total_amt + delivery_amt - discount`

#### Response (201 Created)
```json
{
  "code": 1,
  "status": "Success",
  "data": {
    "model": {
      "id": 1,
      "order_number": "ORD-20261101-789012",
      "user_id": 1,
      "contact_name": "Priya Sharma",
      "phone_number": "9876543210",
      "email_address": "priya.sharma@example.com",
      "delivery_address": "123 Green Valley, Flat 4B",
      "city": "Bengaluru",
      "state": "Karnataka",
      "pincode": 560001,
      "items_total_amt": 7999.00,
      "delivery_amt": 150.00,
      "discount": 500.00,
      "total_amt": 7649.00,
      "delivery_status": 1,
      "payment_status": 0,
      "tracking_number": null,
      "created_date": "2026-11-01T17:35:00.000Z",
      "created_by": "Priya Sharma",
      "items": [
        {
          "id": 1,
          "order_id": 1,
          "product_id": 1,
          "variant_id": 1,
          "product_name": "Royal Banarasi Silk Saree",
          "items_amt": 7999.00,
          "quantity": 1,
          "created_date": "2026-11-01T17:35:00.000Z",
          "created_by": "Priya Sharma"
        }
      ]
    }
  }
}
```

---

### 6.2 Get All Orders
Retrieves orders with filtering, search, pagination, and attached items.

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders`
- **Query Parameters:**
  - `user_id`: Filter by user ID
  - `delivery_status`: `1` (Placed), `2` (Processing), `3` (Shipped), `4` (Delivered), `5` (Cancelled)
  - `payment_status`: `0` (Unpaid), `1` (Paid), `2` (Failed), `3` (Refunded)
  - `order_number`: Match order number
  - `search`: Search across order number, contact name, email, phone
  - `page`: Page number (default: `1`)
  - `limit`: Items per page (default: `50`)

---

### 6.3 Get Order by ID or Order Number
Lookup by database ID (`1`) or unique order number (`ORD-20261101-789012`).

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders/:id`  
  *(Example: `/orders/1` or `/orders/ORD-20261101-789012`)*

---

### 6.4 Get Orders by User ID
Retrieves order history for an authenticated customer.

- **Method:** `GET`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders/user/:userId`  
  *(Example: `/orders/user/1`)*

---

### 6.5 Update Order Status
Updates tracking number, fulfillment/delivery status, and payment status.

- **Method:** `PATCH` or `PUT`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders/:id/status`
- **Headers:** `Content-Type: application/json`

#### Request Body
```json
{
  "delivery_status": 3,
  "payment_status": 1,
  "tracking_number": "BLUEDART-IND-98721345"
}
```

---

### 6.6 Update Order Details
Updates shipping address or contact information before shipment.

- **Method:** `PUT`
- **URL:** `http://localhost:8025/api/priya/ecommerce/orders/:id`

---

### 6.7 Cancel / Delete Order
Cancels order (`delivery_status = 5`) or permanently deletes it.

- **Method:** `POST` or `DELETE`
- **URL (Cancel):** `http://localhost:8025/api/priya/ecommerce/orders/:id/cancel`
- **URL (Permanent Delete):** `http://localhost:8025/api/priya/ecommerce/orders/:id?permanent=true`

---

## 💻 cURL Quick Testing Cheat Sheet

### 1. Products API Testing

#### Create Product with Images & Variants (Single Request)
```bash
curl -X POST http://localhost:8025/api/priya/ecommerce/products \
  -H "Content-Type: application/json" \
  -d '{
    "products_code": "PRD-1001",
    "products_name": "Kanchipuram Pure Silk Saree",
    "description": "Handcrafted silk saree with zari border",
    "fabric": "Pure Silk",
    "images": [
      { "image_url": "https://example.com/saree1.jpg", "image_format": "jpg", "color": "Peacock Blue" }
    ],
    "variants": [
      { "size": "Free Size", "color": "Peacock Blue", "stock": 10, "amount": 5999.00, "compare_at_price": 7999.00 }
    ]
  }'
```

#### Get All Products
```bash
curl -X GET "http://localhost:8025/api/priya/ecommerce/products?limit=10"
```

#### Get Product by ID
```bash
curl -X GET http://localhost:8025/api/priya/ecommerce/products/1
```

---

### 2. Orders API Testing

#### Create Order with Line Items (Single Request)
```bash
curl -X POST http://localhost:8025/api/priya/ecommerce/orders \
  -H "Content-Type: application/json" \
  -d '{
    "contact_name": "Priya Sharma",
    "phone_number": "9876543210",
    "email_address": "priya@example.com",
    "delivery_address": "123 MG Road",
    "city": "Bengaluru",
    "state": "Karnataka",
    "pincode": 560001,
    "delivery_amt": 100.00,
    "items": [
      {
        "product_id": 1,
        "variant_id": 1,
        "product_name": "Kanchipuram Pure Silk Saree",
        "items_amt": 5999.00,
        "quantity": 1
      }
    ]
  }'
```

#### Get Order by Order Number or ID
```bash
curl -X GET http://localhost:8025/api/priya/ecommerce/orders/1
```

#### Update Order Status
```bash
curl -X PATCH http://localhost:8025/api/priya/ecommerce/orders/1/status \
  -H "Content-Type: application/json" \
  -d '{"delivery_status": 2, "payment_status": 1, "tracking_number": "TRK12345"}'
```

---

### 3. Constants API Testing
```bash
curl -X GET http://localhost:8025/api/priya/ecommerce/constants/category/ProductCategory
```
