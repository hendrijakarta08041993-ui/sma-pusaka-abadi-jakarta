
const express = require('express');
const router = express.Router();

const db = require('../config/database');

// Menyimpan pesan dari halaman kontak
router.post('/kirim-pesan', async (req, res) => {
    try {
        const { nama, email, subjek, pesan } = req.body;

        await db.execute(
            `INSERT INTO pesan
            (nama, email, subjek, isi_pesan)
            VALUES (?, ?, ?, ?)`,
            [nama, email, subjek, pesan]
        );

        res.redirect('/kontak?status=berhasil');

    } catch (error) {
        console.error('Gagal menyimpan pesan:', error);
        res.redirect('/kontak?status=gagal');
    }
});

module.exports = router;
