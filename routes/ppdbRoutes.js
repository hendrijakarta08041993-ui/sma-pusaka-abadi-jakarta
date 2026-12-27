
const express = require('express');
const router = express.Router();

const ppdbController = require('../controllers/ppdbController');

// Menampilkan halaman PPDB
router.get('/', ppdbController.showForm);

// Memproses formulir pendaftaran
router.post('/daftar', ppdbController.daftar);

module.exports = router;
