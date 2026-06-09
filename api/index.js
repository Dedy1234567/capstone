import express from "express";

import inventoriRoutes from "./routes/inventori.js";
import transaksiRoutes from "./routes/transaksi.js";
import reorderRoutes from "./routes/reorder.js";
import laporanRoutes from "./routes/laporan.js";

const app = express();

app.use(express.json());

// API ROUTES
app.use("/api/produk", inventoriRoutes);
app.use("/api/transaksi", transaksiRoutes);
app.use("/api/reorder", reorderRoutes);
app.use("/api/laporan", laporanRoutes);

// SERVER
app.listen(3000, () => {
  console.log("Server jalan di port 3000");
});