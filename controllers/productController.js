
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataFile = path.join(__dirname, "../data/products.json");

// Read products
const readProducts = async () => {
  const data = await fs.readFile(dataFile, "utf-8");
  return JSON.parse(data);
};

// Save products
const saveProducts = async (products) => {
  await fs.writeFile(dataFile, JSON.stringify(products, null, 2));
};

// GET ALL PRODUCTS
export const getProducts = async (req, res) => {
  try {
    let products = await readProducts();

    const { search, category, status } = req.query;

    if (search) {
      products = products.filter(p =>
        [p.name, p.sku, p.brand]
          .some(value => value?.toLowerCase().includes(search.toLowerCase()))
      );
    }

    if (category) {
      products = products.filter(p => p.category === category);
    }

    if (status) {
      products = products.filter(p => p.status === status);
    }

    res.json({
      success: true,
      total: products.length,
      data: products
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET SINGLE PRODUCT
export const getProductById = async (req, res) => {
  try {
    const products = await readProducts();

    const product = products.find(p => p.id === req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({ success: true, data: product });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// CREATE PRODUCT
export const createProduct = async (req, res) => {
  try {
    const products = await readProducts();

    const {
      name,
      sku,
      category,
      brand,
      description,
      purchasePrice,
      sellingPrice,
      stock,
      minStock,
      unit,
      status
    } = req.body;

    if (!name || !sku) {
      return res.status(400).json({
        success: false,
        message: "Product name and SKU are required"
      });
    }

    if (products.some(p => p.sku.toLowerCase() === sku.toLowerCase())) {
      return res.status(409).json({
        success: false,
        message: "SKU already exists"
      });
    }

    const now = new Date().toISOString();

    const newProduct = {
      id: crypto.randomUUID(),
      name,
      sku,
      category: category || "",
      brand: brand || "",
      description: description || "",
      purchasePrice: Number(purchasePrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 0,
      unit: unit || "piece",
      status: status || "Active",
      createdAt: now,
      updatedAt: now
    };

    products.push(newProduct);

    await saveProducts(products);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: newProduct
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE PRODUCT
export const updateProduct = async (req, res) => {
  try {
    const products = await readProducts();

    const index = products.findIndex(p => p.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    if (req.body.sku && products.some(
      p => p.id !== req.params.id &&
      p.sku.toLowerCase() === req.body.sku.toLowerCase()
    )) {
      return res.status(409).json({
        success: false,
        message: "SKU already exists"
      });
    }

    const allowedFields = [
      "name", "sku", "category", "brand", "description",
      "purchasePrice", "sellingPrice", "stock", "minStock",
      "unit", "status"
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) =>
        allowedFields.includes(key)
      )
    );

    const updatedProduct = {
      ...products[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    products[index] = updatedProduct;

    await saveProducts(products);

    res.json({
      success: true,
      message: "Product updated successfully",
      data: updatedProduct
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE PRODUCT
export const deleteProduct = async (req, res) => {
  try {
    const products = await readProducts();

    const filteredProducts = products.filter(
      p => p.id !== req.params.id
    );

    if (filteredProducts.length === products.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    await saveProducts(filteredProducts);

    res.json({
      success: true,
      message: "Product deleted successfully"
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
