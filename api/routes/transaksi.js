import express from "express";
import pool from "../db.js";

const router = express.Router();

// =========================
// GET ALL TRANSAKSI
// =========================
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM transaksi ORDER BY tanggal DESC`
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// =========================
// GET TRANSAKSI HARI INI (KPI DASHBOARD)
// =========================
router.get("/today", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) AS total_transaksi,
        COALESCE(SUM(CASE WHEN tipe = 'Penjualan' THEN total END),0) AS penjualan_hari_ini,
        COALESCE(SUM(CASE WHEN tipe = 'PO Diterima' THEN total END),0) AS po_diterima_hari_ini
      FROM transaksi
      WHERE DATE(tanggal) = CURRENT_DATE;
    `);

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// =========================
// TAMBAH TRANSAKSI
// =========================
router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const {
      tanggal,
      tipe,
      produk_id,
      produk_nama,
      qty,
      harga_satuan,
    } = req.body;

    const total = qty * harga_satuan;

    // insert transaksi
    const result = await client.query(
      `INSERT INTO transaksi
      (tanggal, tipe, produk_id, produk_nama, qty, harga_satuan, total)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *`,
      [
        tanggal,
        tipe,
        produk_id,
        produk_nama,
        qty,
        harga_satuan,
        total,
      ]
    );

    // =========================
    // UPDATE STOK PRODUK
    // =========================
    if (tipe === "Penjualan") {
      await client.query(
        `UPDATE produk SET stok = stok - $1 WHERE id = $2`,
        [qty, produk_id]
      );
    }

    if (tipe === "PO Diterima") {
      await client.query(
        `UPDATE produk SET stok = stok + $1 WHERE id = $2`,
        [qty, produk_id]
      );
    }

    await client.query("COMMIT");

    res.status(201).json(result.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ message: "Gagal menambah transaksi" });
  } finally {
    client.release();
  }
});

// =========================
// DELETE TRANSAKSI (opsional)
// =========================
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM transaksi WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }

    res.json({ message: "Transaksi berhasil dihapus" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal hapus transaksi" });
  }
});

export default router;