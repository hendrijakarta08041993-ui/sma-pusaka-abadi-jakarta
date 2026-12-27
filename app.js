const adminRoutes = require('./routes/adminRoutes');
const ppdbRoutes = require('./routes/ppdbRoutes');
const contactRoutes = require('./routes/contactRoutes');
const adminAuth = require('./middleware/adminAuth');
const contactInfoController = require('./controllers/contactInfoController');
const express = require('express');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const app = express();
const db = require('./config/database');
// Pengaturan template
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 2
    }
}));
app.use(express.static(path.join(__dirname, 'public')));
// ==========================================
// PENGATURAN TAMPILAN GLOBAL WEBSITE
// ==========================================


app.use(async (req, res, next) => {
    try {
        // Mengambil pengaturan warna dan foto latar
        const [rows] = await db.query(
            `SELECT foto_latar, warna_latar
             FROM pengaturan_tampilan
             ORDER BY id ASC
             LIMIT 1`
        );

        res.locals.pengaturanTampilan = rows.length > 0
            ? rows[0]
            : {
                foto_latar: null,
                warna_latar: '#f3f6fb'
            };

        // Mengambil seluruh foto slideshow yang aktif
        const [slideRows] = await db.query(
            `SELECT foto
             FROM background_slides
             WHERE aktif = 1
             ORDER BY urutan ASC, id ASC`
        );

        // Menyediakan foto slideshow untuk seluruh halaman
        res.locals.backgroundSlides = slideRows;

        next();

    } catch (error) {
        console.error('Gagal memuat pengaturan tampilan:', error);

        res.locals.pengaturanTampilan = {
            foto_latar: null,
            warna_latar: '#f3f6fb'
        };

        res.locals.backgroundSlides = [];

        next();
    }
});

// ROUTE ADMINISTRATOR DAN PPDB
app.use('/admin', adminRoutes);
app.use('/ppdb', ppdbRoutes);
app.use('/', contactRoutes);


// Halaman beranda
const homeController = require('./controllers/homeController');

console.log('ISI HOME CONTROLLER:', homeController);
console.log('FUNGSI SHOW HOME:', typeof homeController.showHome);

app.get('/', async (req, res) => {
    console.log('ROUTE BERANDA TERPANGGIL');

    try {
        await homeController.showHome(req, res);
    } catch (error) {
        console.error('KESALAHAN PEMANGGILAN BERANDA:', error);
        res.status(500).send('Terjadi kesalahan pada Beranda.');
    }
});

// HALAMAN PROFIL SEKOLAH
app.get('/profil', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_profil ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Profil belum tersedia.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        // Mengambil foto pengganti kartu Profil
        const [fotoRows] = await db.query(
            'SELECT card_key, image_file FROM card_backgrounds'
        );

        const fotoKartu = {};

        fotoRows.forEach(row => {
            if (row.image_file) {
                fotoKartu[row.card_key] =
                    '/images/' + path.basename(row.image_file);
            }
        });

        res.render('pages/profil', {
            title: 'Profil Sekolah - SMA Pusaka Abadi Jakarta',
            konten,
            fotoKartu
        });

    } catch (error) {
        console.error('Gagal mengambil Profil:', error);
        res.status(500).send(
            'Terjadi kesalahan saat mengambil data Profil Sekolah.'
        );
    }
});

// DETAIL FASILITAS LABORATORIUM
app.get('/profil/fasilitas/laboratorium', (req, res) => {
    res.render('pages/fasilitas-laboratorium', {
        title: 'Laboratorium - SMA Pusaka Abadi Jakarta'
    });
});

// DETAIL FASILITAS AREA OLAHRAGA
app.get('/profil/fasilitas/olahraga', (req, res) => {
    res.render('pages/fasilitas-olahraga', {
        title: 'Area Olahraga - SMA Pusaka Abadi Jakarta'
    });
});
// DETAIL FASILITAS PERPUSTAKAAN
app.get('/profil/fasilitas/perpustakaan', (req, res) => {
    res.render('pages/fasilitas-perpustakaan', {
        title: 'Perpustakaan - SMA Pusaka Abadi Jakarta'
    });
});
// DETAIL FASILITAS RUANG KEGIATAN SISWA
app.get('/profil/fasilitas/kegiatan-siswa', (req, res) => {
    res.render('pages/fasilitas-kegiatan-siswa', {
        title: 'Ruang Kegiatan Siswa - SMA Pusaka Abadi Jakarta'
    });
});


app.get('/akademik', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_akademik ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Akademik belum tersedia.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        // Mengambil foto pengganti kartu Akademik
        const [fotoRows] = await db.query(
            'SELECT card_key, image_file FROM card_backgrounds'
        );

        const fotoKartu = {};

        fotoRows.forEach(row => {
            if (row.image_file) {
                fotoKartu[row.card_key] =
                    '/images/' + path.basename(row.image_file);
            }
        });

        res.render('pages/akademik', {
            title: 'Akademik - SMA Pusaka Abadi Jakarta',
            konten,
            fotoKartu
        });

    } catch (error) {
        console.error('Gagal mengambil Akademik:', error);
        res.status(500).send(
            'Terjadi kesalahan saat mengambil data Akademik.'
        );
    }
});


// ROUTE BERITA
app.get('/berita', async (req, res) => {
    try {
        const [berita] = await db.query(`
            SELECT id, judul, slug, isi, gambar, tanggal_publikasi
            FROM berita
            WHERE status = 'terbit'
            ORDER BY tanggal_publikasi DESC
        `);

        res.render('pages/berita', {
            title: 'Berita dan Pengumuman - SMA Pusaka Abadi Jakarta',
            berita
        });

    } catch (error) {
        console.error('Gagal mengambil berita:', error);
        res.status(500).send('Terjadi kesalahan saat mengambil berita.');
    }
});

// DETAIL BERITA KEGIATAN PEMBELAJARAN
app.get('/berita/kegiatan-pembelajaran', (req, res) => {
    res.render('pages/berita/kegiatan-pembelajaran', {
        title: 'Kegiatan Pembelajaran - SMA Pusaka Abadi Jakarta'
    });
});
// DETAIL BERITA PRESTASI PESERTA DIDIK
app.get('/berita/prestasi', (req, res) => {
    res.render('pages/berita/prestasi', {
        title: 'Prestasi Peserta Didik - SMA Pusaka Abadi Jakarta'
    });
});
// DETAIL BERITA KEGIATAN SEKOLAH
app.get('/berita/kegiatan-sekolah', (req, res) => {
    res.render('pages/berita/kegiatan-sekolah', {
        title: 'Kegiatan Sekolah - SMA Pusaka Abadi Jakarta'
    });
});
// ROUTE DETAIL BERITA DINAMIS
app.get('/berita/:slug', async (req, res) => {
    try {
        const { slug } = req.params;

        const [rows] = await db.query(
            `SELECT * FROM berita
             WHERE slug = ? AND status = 'terbit'
             LIMIT 1`,
            [slug]
        );

        if (rows.length === 0) {
            return res.status(404).send('Berita tidak ditemukan.');
        }

        res.render('pages/berita-detail', {
            title: rows[0].judul + ' - SMA Pusaka Abadi Jakarta',
            item: rows[0]
        });

    } catch (error) {
        console.error('Gagal mengambil detail berita:', error);
        res.status(500).send('Terjadi kesalahan saat membuka berita.');
    }
});

// ROUTE GALERI KEGIATAN
app.get('/galeri', async (req, res) => {
    try {
        // Mengambil foto pengganti kartu Galeri
        const [fotoRows] = await db.query(
            'SELECT card_key, image_file FROM card_backgrounds'
        );

        const fotoKartu = {};

        fotoRows.forEach(row => {
            if (row.image_file) {
                fotoKartu[row.card_key] =
                    '/images/' + path.basename(row.image_file);
            }
        });

        res.render('pages/galeri', {
            title: 'Galeri Kegiatan - SMA Pusaka Abadi Jakarta',
            fotoKartu
        });

    } catch (error) {
        console.error('Gagal mengambil foto Galeri:', error);
        res.status(500).send(
            'Terjadi kesalahan saat mengambil data Galeri Kegiatan.'
        );
    }
});


// ROUTE GALERI EKSTRAKURIKULER
app.get('/galeri/ekstrakurikuler', async (req, res) => {
    try {
        const [fotoRows] = await db.query(
            'SELECT card_key, image_file FROM card_backgrounds'
        );

        const fotoKartu = {};

        fotoRows.forEach(row => {
            if (row.image_file) {
                fotoKartu[row.card_key] =
                    '/images/' + path.basename(row.image_file);
            }
        });

        res.render('pages/galeri/ekstrakurikuler', {
            title: 'Galeri Ekstrakurikuler - SMA Pusaka Abadi Jakarta',
            fotoKartu
        });

    } catch (error) {
        console.error('Gagal mengambil foto Ekstrakurikuler:', error);
        res.status(500).send(
            'Terjadi kesalahan saat mengambil foto Ekstrakurikuler.'
        );
    }
});

// ROUTE GALERI PRAKTIK PEMBELAJARAN
app.get('/galeri/praktik-pembelajaran', (req, res) => {
    res.render('pages/galeri/praktik-pembelajaran', {
        title: 'Galeri Praktik Pembelajaran - SMA Pusaka Abadi Jakarta'
    });
});

// ROUTE GALERI EDUFAIR
app.get('/galeri/edufair', (req, res) => {
    res.render('pages/galeri/edufair', {
        title: 'Galeri Edufair - SMA Pusaka Abadi Jakarta'
    });
});

// ROUTE GALERI KEAGAMAAN
app.get('/galeri/keagamaan', (req, res) => {
    res.render('pages/galeri/keagamaan', {
        title: 'Galeri Keagamaan - SMA Pusaka Abadi Jakarta'
    });
});

// ROUTE GALERI SOSIAL
app.get('/galeri/sosial', (req, res) => {
    res.render('pages/galeri/sosial', {
        title: 'Galeri Sosial - SMA Pusaka Abadi Jakarta'
    });
});

// ROUTE GALERI KEMITRAAN UNIVERSITAS
app.get('/galeri/kemitraan-universitas', (req, res) => {
    res.render('pages/galeri/kemitraan-universitas', {
        title: 'Galeri Kemitraan dan Kunjungan Universitas - SMA Pusaka Abadi Jakarta'
    });
});

// ROUTE KONTAK
app.get('/kontak', contactInfoController.showKontak);
app.get('/test-db', async (req, res) => {
    try {
        const [rows] = await db.query('SHOW TABLES');

        res.json({
            status: 'berhasil',
            database: 'sma_pusaka_abadi',
            jumlah_tabel: rows.length,
            tabel: rows
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            status: 'gagal',
            pesan: 'Database tidak dapat diakses'
        });
    }
});

// ==========================================
// MESIN PENCARIAN GLOBAL WEBSITE
// ==========================================

const searchIndex = [
    {
        title: 'Profil Sekolah',
        url: '/profil',
        category: 'Profil',
        description: 'Informasi profil, identitas, visi, dan misi sekolah.',
        keywords: 'sejarah sekolah identitas visi misi tentang sekolah'
    },
    {
        title: 'Laboratorium',
        url: '/profil/fasilitas/laboratorium',
        category: 'Fasilitas',
        description: 'Informasi fasilitas laboratorium sekolah.',
        keywords: 'praktikum eksperimen sains kimia fisika biologi'
    },
    {
        title: 'Area Olahraga',
        url: '/profil/fasilitas/olahraga',
        category: 'Fasilitas',
        description: 'Informasi area dan fasilitas olahraga sekolah.',
        keywords: 'olahraga lapangan kebugaran sport'
    },
    {
        title: 'Perpustakaan',
        url: '/profil/fasilitas/perpustakaan',
        category: 'Fasilitas',
        description: 'Informasi fasilitas perpustakaan dan literasi.',
        keywords: 'buku membaca literasi koleksi perpustakaan'
    },
    {
        title: 'Ruang Kegiatan Siswa',
        url: '/profil/fasilitas/kegiatan-siswa',
        category: 'Fasilitas',
        description: 'Ruang pengembangan kegiatan dan kreativitas siswa.',
        keywords: 'organisasi ekstrakurikuler kegiatan siswa kreativitas'
    },
    {
        title: 'Akademik',
        url: '/akademik',
        category: 'Akademik',
        description: 'Informasi program dan layanan akademik sekolah.',
        keywords: 'pendidikan belajar akademik program'
    },
    {
        title: 'Kurikulum dan Pembelajaran',
        url: '/akademik/kurikulum',
        category: 'Akademik',
        description: 'Informasi kurikulum dan proses pembelajaran.',
        keywords: 'kurikulum pembelajaran materi belajar'
    },
    {
        title: 'Program Unggulan Akademik',
        url: '/akademik/program-unggulan',
        category: 'Akademik',
        description: 'Informasi program unggulan akademik.',
        keywords: 'unggulan sains teknologi olimpiade riset literasi'
    },
    {
        title: 'Bimbingan Karier dan Perguruan Tinggi',
        url: '/akademik/bimbingan-karier',
        category: 'Akademik',
        description: 'Informasi bimbingan karier dan persiapan kuliah.',
        keywords: 'karier kuliah universitas kampus perguruan tinggi'
    },
    {
        title: 'Jadwal dan Kalender Akademik',
        url: '/akademik/kalender-akademik',
        category: 'Akademik',
        description: 'Informasi jadwal pelajaran dan kalender akademik.',
        keywords: 'jadwal kalender agenda ujian pelajaran'
    },
    {
        title: 'Pembelajaran Digital',
        url: '/akademik/pembelajaran-digital',
        category: 'Akademik',
        description: 'Informasi pembelajaran berbasis teknologi digital.',
        keywords: 'digital teknologi komputer internet e-learning'
    },
    {
        title: 'Penilaian dan Evaluasi',
        url: '/akademik/penilaian',
        category: 'Akademik',
        description: 'Informasi penilaian dan evaluasi pembelajaran.',
        keywords: 'penilaian evaluasi asesmen ujian nilai'
    },
    {
        title: 'Prestasi Akademik',
        url: '/akademik/prestasi',
        category: 'Akademik',
        description: 'Informasi prestasi dan pencapaian akademik.',
        keywords: 'prestasi penghargaan juara olimpiade kompetisi'
    },
    {
        title: 'Kerja Sama Akademik',
        url: '/akademik/kerja-sama',
        category: 'Akademik',
        description: 'Informasi kerja sama pendidikan dan perguruan tinggi.',
        keywords: 'kerja sama kemitraan universitas edufair kunjungan'
    },
    {
        title: 'Berita dan Pengumuman',
        url: '/berita',
        category: 'Berita',
        description: 'Berita dan informasi terbaru sekolah.',
        keywords: 'berita pengumuman informasi terbaru'
    },
    {
        title: 'Kegiatan Pembelajaran',
        url: '/berita/kegiatan-pembelajaran',
        category: 'Berita',
        description: 'Informasi kegiatan pembelajaran sekolah.',
        keywords: 'belajar kelas pembelajaran kegiatan'
    },
    {
        title: 'Prestasi Peserta Didik',
        url: '/berita/prestasi',
        category: 'Berita',
        description: 'Berita prestasi peserta didik.',
        keywords: 'prestasi siswa juara penghargaan'
    },
    {
        title: 'Kegiatan Sekolah',
        url: '/berita/kegiatan-sekolah',
        category: 'Berita',
        description: 'Berita berbagai kegiatan sekolah.',
        keywords: 'acara aktivitas kegiatan sekolah'
    },
    {
        title: 'Galeri Kegiatan',
        url: '/galeri',
        category: 'Galeri',
        description: 'Dokumentasi foto dan kegiatan sekolah.',
        keywords: 'galeri foto video dokumentasi'
    },
    {
        title: 'Ekstrakurikuler',
        url: '/galeri/ekstrakurikuler',
        category: 'Galeri',
        description: 'Dokumentasi kegiatan ekstrakurikuler.',
        keywords: 'ekstrakurikuler organisasi minat bakat siswa'
    },
    {
        title: 'Praktik Pembelajaran',
        url: '/galeri/praktik-pembelajaran',
        category: 'Galeri',
        description: 'Dokumentasi praktik pembelajaran.',
        keywords: 'praktik praktikum eksperimen belajar'
    },
    {
        title: 'Edufair',
        url: '/galeri/edufair',
        category: 'Galeri',
        description: 'Dokumentasi kegiatan Edufair.',
        keywords: 'edufair kampus universitas pendidikan'
    },
    {
        title: 'Kegiatan Keagamaan',
        url: '/galeri/keagamaan',
        category: 'Galeri',
        description: 'Dokumentasi kegiatan keagamaan sekolah.',
        keywords: 'keagamaan religi ibadah rohani'
    },
    {
        title: 'Kegiatan Sosial',
        url: '/galeri/sosial',
        category: 'Galeri',
        description: 'Dokumentasi kegiatan sosial sekolah.',
        keywords: 'sosial bakti sosial kepedulian masyarakat'
    },
    {
        title: 'Kemitraan dan Kunjungan Universitas',
        url: '/galeri/kemitraan-universitas',
        category: 'Galeri',
        description: 'Dokumentasi kemitraan dan kunjungan universitas.',
        keywords: 'kemitraan universitas kampus kunjungan perguruan tinggi'
    },
    {
        title: 'Penerimaan Peserta Didik Baru',
        url: '/ppdb',
        category: 'PPDB',
        description: 'Informasi penerimaan peserta didik baru.',
        keywords: 'ppdb pendaftaran siswa baru calon peserta didik'
    },
    {
        title: 'Kontak Sekolah',
        url: '/kontak',
        category: 'Informasi',
        description: 'Informasi kontak dan komunikasi sekolah.',
        keywords: 'kontak alamat telepon whatsapp email lokasi'
    }
];


// ROUTE HASIL PENCARIAN
app.get('/pencarian', (req, res) => {
    const originalKeyword = (req.query.q || '').trim();
    const keyword = originalKeyword.toLowerCase();

    const terms = keyword.split(/\s+/).filter(Boolean);

    const results = keyword
        ? searchIndex
            .map(item => {
                const searchableText = (
                    item.title + ' ' +
                    item.category + ' ' +
                    item.description + ' ' +
                    item.keywords
                ).toLowerCase();

                const matchedTerms = terms.filter(term =>
                    searchableText.includes(term)
                );

                return {
                    ...item,
                    score: matchedTerms.length
                };
            })
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
        : [];

    res.render('pages/pencarian', {
        title: 'Hasil Pencarian',
        keyword: originalKeyword,
        results: results
    });
});


// Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Website berjalan di http://localhost:${PORT}`);
});
