
import express from "express";
import cors from "cors";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import productRoutes from "./routes/productRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";

const app = express();
const PORT = 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());

const dataDir = path.join(__dirname, "data");

await fs.mkdir(dataDir, { recursive: true });

const productsFile = path.join(dataDir, "products.json");

try {
  await fs.access(productsFile);
} catch {
  await fs.writeFile(productsFile, "[]");
}

app.use("/api/products", productRoutes);
app.use("/api/customer", customerRoutes);

app.get("/", (req, res) => {
  res.json({ success: true, message: "Inventory API Running" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
