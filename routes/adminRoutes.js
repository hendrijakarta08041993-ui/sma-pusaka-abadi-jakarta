
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const cardBackgroundController = require('../controllers/cardBackgroundController');
const contactInfoController = require('../controllers/contactInfoController');
const adminAuth = require('../middleware/adminAuth');
const upload = require('../config/upload');

// Halaman login
router.get('/login', adminController.showLogin);

// Proses login
router.post('/login', adminController.login);

// Dashboard administrator (wajib login)
router.get('/dashboard', adminAuth, adminController.showDashboard);
router.get('/ppdb/:id/pdf', adminAuth, adminController.downloadPPDB);

// Mengelola konten halaman Beranda
router.get('/beranda', adminAuth, adminController.showKelolaBeranda);

// Menyimpan perubahan konten Beranda
router.post('/beranda', adminAuth, adminController.updateBeranda);

// Menyimpan perubahan bagian Keunggulan Beranda
router.post('/beranda/trust', adminAuth, adminController.updateTrustBeranda);

// ==========================================
// MENGELOLA KONTEN HALAMAN PROFIL
// ==========================================
// Kelola halaman Akademik
router.get('/akademik', adminAuth, adminController.showKelolaAkademik);
router.post('/akademik', adminAuth, adminController.updateAkademik);
// Menampilkan halaman kelola Profil
router.get('/profil', adminAuth, adminController.showKelolaProfil);

// Menyimpan perubahan Profil
router.post('/profil', adminAuth, adminController.updateProfil);

// Halaman pesan masuk (wajib login)
router.get('/pesan', adminAuth, adminController.showPesan);
router.get('/berita', adminAuth, adminController.showBerita);
router.get('/ppdb', adminAuth, adminController.showPPDB);
// Form tambah berita
router.get('/berita/tambah', adminAuth, adminController.showTambahBerita);

// Proses penyimpanan berita
router.post('/berita/tambah', adminAuth, upload.single('gambar'), adminController.tambahBerita);
// Form edit berita
router.get('/berita/:id/edit', adminAuth, adminController.showEditBerita);

// Proses perubahan berita
router.post('/berita/:id/edit', adminAuth, upload.single('gambar'), adminController.updateBerita);
// Fitur hapus data
router.post('/ppdb/:id/hapus', adminAuth, adminController.deletePPDB);
router.post('/berita/:id/hapus', adminAuth, adminController.deleteBerita);
router.post('/pesan/:id/hapus', adminAuth, adminController.deletePesan);
// Logout
router.get('/logout', adminAuth, adminController.logout);
// ==========================================
// PENGATURAN TAMPILAN WEBSITE
// ==========================================

// Halaman pengaturan tampilan
router.get(
    '/pengaturan-tampilan',
    adminAuth,
    adminController.showPengaturanTampilan
);
// Menghapus foto latar website
router.post(
    '/pengaturan-tampilan/hapus-foto-latar',
    adminAuth,
    adminController.hapusFotoLatar
);
// Menghapus foto slideshow
router.post(
    '/pengaturan-tampilan/hapus-slideshow/:id',
    adminAuth,
    adminController.deleteBackgroundSlide
);
// Menyimpan pengaturan tampilan
router.post(
    '/pengaturan-tampilan',
    adminAuth,
    upload.single('foto_latar'),
    adminController.updatePengaturanTampilan
);
// Upload beberapa foto slideshow
router.post(
    '/pengaturan-tampilan/slideshow',
    adminAuth,
    upload.array('foto_slides', 10),
    adminController.uploadBackgroundSlides
);
// ==========================================
// KELOLA INFORMASI KONTAK SEKOLAH
// ==========================================

router.get(
    '/kontak-info',
    adminAuth,
    contactInfoController.showKelolaKontak
);

router.post(
    '/kontak-info',
    adminAuth,
    contactInfoController.updateKontak
);
// ==========================================
// KELOLA FOTO KARTU BERANDA
// ==========================================

router.get(
    '/foto-kartu',
    adminAuth,
    cardBackgroundController.showFotoKartu
);

router.post(
    '/foto-kartu/upload/:key',
    adminAuth,
    upload.single('foto'),
    cardBackgroundController.uploadFotoKartu
);

router.post(
    '/foto-kartu/hapus/:key',
    adminAuth,
    cardBackgroundController.hapusFotoKartu
);
module.exports = router;