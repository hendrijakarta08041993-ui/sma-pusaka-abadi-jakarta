
const db = require('../config/database');
const bcrypt = require('bcrypt');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Menampilkan halaman login
exports.showLogin = (req, res) => {
    res.render('admin/login', {
        title: 'Login Administrator',
        error: null
    });
};

// Memproses login administrator
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const [rows] = await db.query(
            'SELECT * FROM admin WHERE username = ?',
            [username]
        );

        if (rows.length === 0) {
            return res.render('admin/login', {
                title: 'Login Administrator',
                error: 'Username atau password salah.'
            });
        }

        const admin = rows[0];
        const cocok = await bcrypt.compare(password, admin.password);

        if (!cocok) {
            return res.render('admin/login', {
                title: 'Login Administrator',
                error: 'Username atau password salah.'
            });
        }

        req.session.admin = {
            id: admin.id,
            nama: admin.nama,
            username: admin.username
        };

        res.redirect('/admin/dashboard');

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).send('Terjadi kesalahan pada server.');
    }
};

// Logout administrator
exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/admin/login');
    });
};


// Menampilkan dashboard administrator dan statistik website
exports.showDashboard = async (req, res) => {
    try {
        // Mengambil seluruh data pendaftar PPDB
        const [pendaftar] = await db.query(`
            SELECT
                id,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                jenis_kelamin,
                nik,
                alamat,
                asal_sekolah,
                tahun_lulus,
                nama_orang_tua,
                no_whatsapp,
                email
            FROM ppdb
            ORDER BY id DESC
        `);

        // Menghitung jumlah pesan pengunjung
        const [jumlahPesan] = await db.query(
            'SELECT COUNT(*) AS total FROM pesan'
        );

        // Menghitung jumlah berita sekolah
        const [jumlahBerita] = await db.query(
            'SELECT COUNT(*) AS total FROM berita'
        );

        // Menampilkan dashboard
        res.render('admin/dashboard', {
            title: 'Dashboard Administrator',
            admin: req.session.admin,
            pendaftar: pendaftar,
            totalPendaftar: pendaftar.length,
            totalPesan: jumlahPesan[0].total,
            totalBerita: jumlahBerita[0].total
        });

    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).send('Gagal mengambil data dashboard administrator.');
    }
};




// Mengunduh formulir pendaftaran PPDB dalam bentuk PDF
exports.downloadPPDB = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('ID pendaftar tidak valid.');
        }

        const [rows] = await db.query(
            'SELECT * FROM ppdb WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).send('Data pendaftar tidak ditemukan.');
        }

        const siswa = rows[0];

        // Lokasi gambar kop surat
        const kopSuratPath = path.join(
            __dirname,
            '../public/images/kop-surat.jpg'
        );

        if (!fs.existsSync(kopSuratPath)) {
            return res.status(500).send(
                'File kop surat tidak ditemukan di public/images.'
            );
        }

        const doc = new PDFDocument({
            size: 'A4',
            margins: {
                top: 35,
                bottom: 35,
                left: 50,
                right: 50
            }
        });

        const namaFile = `Formulir_PPDB_${siswa.id}.pdf`;

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${namaFile}"`
        );

        doc.pipe(res);

        // PENGATURAN HALAMAN
        const lebarHalaman = 495;
        const posisiLabel = 50;
        const lebarLabel = 175;
        const posisiTitikDua = 230;
        const posisiNilai = 245;
        const lebarNilai = 300;
        const ukuranFont = 12;
        const jarakBaris = 4;

        // Format tanggal Indonesia
        function formatTanggal(nilai) {
            if (!nilai) return '-';

            // Menangani tanggal database format YYYY-MM-DD
            if (typeof nilai === 'string') {
                const cocok = nilai.match(/^(\d{4})-(\d{2})-(\d{2})/);

                if (cocok) {
                    const tanggal = new Date(
                        Number(cocok[1]),
                        Number(cocok[2]) - 1,
                        Number(cocok[3])
                    );

                    return new Intl.DateTimeFormat('id-ID', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                    }).format(tanggal);
                }
            }

            const tanggal = new Date(nilai);

            if (Number.isNaN(tanggal.getTime())) {
                return String(nilai);
            }

            return new Intl.DateTimeFormat('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Jakarta'
            }).format(tanggal);
        }

        // TANGGAL CETAK OTOMATIS
        const tanggalCetak = new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Asia/Jakarta'
        }).format(new Date());

        // KOP SURAT
        doc.image(kopSuratPath, 50, 20, {
            width: lebarHalaman
        });

        // TEMPAT DAN TANGGAL
        doc.font('Helvetica')
            .fontSize(ukuranFont)
            .fillColor('#000000')
            .text(
                `Jakarta, ${tanggalCetak}`,
                50,
                122,
                {
                    width: lebarHalaman,
                    align: 'right'
                }
            );

        // JUDUL FORMULIR
        doc.font('Helvetica-Bold')
            .fontSize(ukuranFont)
            .fillColor('#000000')
            .text(
                'FORMULIR PENDAFTARAN CALON SISWA',
                50,
                160,
                {
                    width: lebarHalaman,
                    align: 'center'
                }
            );

        // AWAL ISI FORMULIR
        doc.y = 205;

        // JUDUL BAGIAN
        function bagian(judul) {
            doc.moveDown(0.5);

            doc.font('Helvetica-Bold')
                .fontSize(ukuranFont)
                .fillColor('#000000')
                .text(judul, 50, doc.y, {
                    width: lebarHalaman
                });

            doc.moveDown(0.35);
        }

        // DATA DENGAN LABEL DAN TITIK DUA SEJAJAR
        function barisData(label, nilai) {
            const isiNilai = String(nilai ?? '-');

            doc.font('Helvetica')
                .fontSize(ukuranFont);

            const tinggi = doc.heightOfString(isiNilai, {
                width: lebarNilai,
                lineGap: jarakBaris
            });

            const posisiY = doc.y;

            // Label
            doc.text(label, posisiLabel, posisiY, {
                width: lebarLabel
            });

            // Titik dua
            doc.text(':', posisiTitikDua, posisiY);

            // Isi data
            doc.text(isiNilai, posisiNilai, posisiY, {
                width: lebarNilai,
                align: 'left',
                lineGap: jarakBaris
            });

            // Jarak ke baris berikutnya
            doc.y = posisiY + tinggi + 5;
        }

        // A. IDENTITAS CALON SISWA
        bagian('IDENTITAS CALON SISWA');

        barisData('ID Pendaftaran', siswa.id);
        barisData('Nama Lengkap', siswa.nama_lengkap);
        barisData('Tempat Lahir', siswa.tempat_lahir);
        barisData('Tanggal Lahir', formatTanggal(siswa.tanggal_lahir));
        barisData('Jenis Kelamin', siswa.jenis_kelamin);
        barisData('Alamat', siswa.alamat);

        // B. DATA PENDIDIKAN
        bagian('DATA PENDIDIKAN');

        barisData('Asal Sekolah', siswa.asal_sekolah);
        barisData('Tahun Lulus', siswa.tahun_lulus);

        // C. DATA ORANG TUA / WALI
        bagian('DATA ORANG TUA / WALI');

        barisData('Nama Orang Tua', siswa.nama_orang_tua);
        barisData('NIK Orang Tua / Wali', siswa.nik);
        barisData('Nomor WhatsApp', siswa.no_whatsapp);
        barisData('Email', siswa.email);

        // TANDA TANGAN DI KANAN BAWAH
        const posisiTtd = Math.max(doc.y + 35, 585);

        doc.font('Helvetica')
            .fontSize(ukuranFont)
            .fillColor('#000000')
            .text(
                'Calon Siswa / Orang Tua',
                290,
                posisiTtd,
                {
                    width: 255,
                    align: 'center'
                }
            );

        // Garis tempat tanda tangan
        doc.text(
            '____________________________',
            290,
            posisiTtd + 75,
            {
                width: 255,
                align: 'center'
            }
        );

        // Nama calon siswa
        doc.text(
            siswa.nama_lengkap || '',
            290,
            posisiTtd + 94,
            {
                width: 255,
                align: 'center'
            }
        );

        doc.end();

    } catch (error) {
        console.error('PDF PPDB error:', error);

        if (!res.headersSent) {
            res.status(500).send('Gagal membuat PDF pendaftaran.');
        } else {
            res.destroy(error);
        }
    }
};


// Menampilkan pesan dari pengunjung
exports.showPesan = async (req, res) => {
    try {
        const [pesan] = await db.query(`
            SELECT *
            FROM pesan
            ORDER BY tanggal_kirim DESC
        `);

        res.render('admin/pesan', {
            title: 'Pesan Masuk - Administrator',
            admin: req.session.admin,
            pesan: pesan
        });

    } catch (error) {
        console.error('Pesan masuk error:', error);
        res.status(500).send('Gagal mengambil data pesan masuk.');
    }
};
// Menampilkan daftar berita untuk administrator
exports.showBerita = async (req, res) => {
    try {
        const [berita] = await db.query(`
            SELECT
                id,
                judul,
                slug,
                isi,
                gambar,
                tanggal_publikasi,
                status
            FROM berita
            ORDER BY tanggal_publikasi DESC
        `);

        res.render('admin/berita', {
            title: 'Berita Sekolah - Administrator',
            admin: req.session.admin,
            berita: berita
        });

    } catch (error) {
        console.error('Berita admin error:', error);
        res.status(500).send('Gagal mengambil data berita sekolah.');
    }
};

// Menampilkan formulir tambah berita
exports.showTambahBerita = (req, res) => {
    res.render('admin/tambah-berita', {
        title: 'Tambah Berita - Administrator',
        admin: req.session.admin,
        error: null
    });
};

// Menampilkan daftar pendaftar PPDB untuk administrator
exports.showPPDB = async (req, res) => {
    try {
        const [pendaftar] = await db.query(`
            SELECT
                id,
                nama_lengkap,
                tempat_lahir,
                tanggal_lahir,
                jenis_kelamin,
                nik,
                alamat,
                asal_sekolah,
                tahun_lulus,
                nama_orang_tua,
                no_whatsapp,
                email
            FROM ppdb
            ORDER BY id DESC
        `);

        res.render('admin/ppdb', {
            title: 'Pendaftar PPDB - Administrator',
            admin: req.session.admin,
            pendaftar: pendaftar
        });

    } catch (error) {
        console.error('PPDB admin error:', error);
        res.status(500).send('Gagal mengambil data pendaftar PPDB.');
    }
};
// ==========================================
// FITUR HAPUS DATA ADMINISTRATOR
// ==========================================

// Menghapus calon siswa PPDB
exports.deletePPDB = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('ID pendaftar tidak valid.');
        }

        await db.query(
            'DELETE FROM ppdb WHERE id = ?',
            [id]
        );

        res.redirect('/admin/ppdb');

    } catch (error) {
        console.error('Hapus PPDB error:', error);
        res.status(500).send('Gagal menghapus data pendaftar PPDB.');
    }
};


// Menghapus berita sekolah
exports.deleteBerita = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('ID berita tidak valid.');
        }

        await db.query(
            'DELETE FROM berita WHERE id = ?',
            [id]
        );

        res.redirect('/admin/berita');

    } catch (error) {
        console.error('Hapus berita error:', error);
        res.status(500).send('Gagal menghapus berita sekolah.');
    }
};


// Menghapus pesan pengunjung
exports.deletePesan = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('ID pesan tidak valid.');
        }

        await db.query(
            'DELETE FROM pesan WHERE id = ?',
            [id]
        );

        res.redirect('/admin/pesan');

    } catch (error) {
        console.error('Hapus pesan error:', error);
        res.status(500).send('Gagal menghapus pesan pengunjung.');
    }
};

const slugify = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
};

// Menyimpan berita baru
exports.tambahBerita = async (req, res) => {
    try {
        const { judul, isi, status } = req.body;

        if (!judul || !isi || !status || !req.file) {
            return res.status(400).send('Semua data berita dan foto wajib diisi.');
        }

        if (!['draft', 'terbit'].includes(status)) {
            return res.status(400).send('Status berita tidak valid.');
        }

        const slugDasar = slugify(judul);
        const slug = `${slugDasar}-${Date.now()}`;
        const gambar = req.file.filename;

        await db.query(
            `INSERT INTO berita
            (judul, slug, isi, gambar, tanggal_publikasi, status)
            VALUES (?, ?, ?, ?, NOW(), ?)`,
            [judul.trim(), slug, isi.trim(), gambar, status]
        );

        res.redirect('/admin/berita');

    } catch (error) {
        console.error('Tambah berita error:', error);
        res.status(500).send('Gagal menyimpan berita. Silakan periksa kembali.');
    }
};
// Menampilkan halaman edit berita
exports.showEditBerita = async (req, res) => {
    try {
        const { id } = req.params;

        const [rows] = await db.query(
            'SELECT * FROM berita WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).send('Berita tidak ditemukan.');
        }

        res.render('admin/edit-berita', {
            title: 'Edit Berita',
            berita: rows[0]
        });

    } catch (error) {
        console.error('Tampilkan edit berita error:', error);
        res.status(500).send('Gagal membuka halaman edit berita.');
    }
};
// Memproses perubahan berita
exports.updateBerita = async (req, res) => {
    try {
        const { id } = req.params;
        const { judul, isi, status } = req.body;

        if (!judul || !isi || !status) {
            return res.status(400).send('Judul, isi, dan status berita wajib diisi.');
        }

        if (!['draft', 'terbit'].includes(status)) {
            return res.status(400).send('Status berita tidak valid.');
        }

        const [rows] = await db.query(
            'SELECT * FROM berita WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).send('Berita tidak ditemukan.');
        }

        const beritaLama = rows[0];

        const slugDasar = slugify(judul);
        const slug = `${slugDasar}-${Date.now()}`;

        const gambar = req.file
            ? req.file.filename
            : beritaLama.gambar;

        await db.query(
            `UPDATE berita
             SET judul = ?, slug = ?, isi = ?, gambar = ?, status = ?
             WHERE id = ?`,
            [judul.trim(), slug, isi.trim(), gambar, status, id]
        );

        res.redirect('/admin/berita');

    } catch (error) {
        console.error('Update berita error:', error);
        res.status(500).send('Gagal memperbarui berita.');
    }
};

// ==========================================
// KELOLA KONTEN HALAMAN BERANDA
// ==========================================

exports.showKelolaBeranda = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_beranda ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Beranda belum tersedia di database.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        res.render('admin/kelola-beranda', {
            title: 'Kelola Beranda - Administrator',
            admin: req.session.admin,
            konten
        });

    } catch (error) {
        console.error('Kelola Beranda error:', error);
        res.status(500).send('Gagal mengambil konten halaman Beranda.');
    }
};

// ==========================================
// MENYIMPAN PERUBAHAN KONTEN BERANDA
// ==========================================

exports.updateBeranda = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, konten FROM halaman_beranda ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send('Konten Beranda tidak ditemukan.');
        }

        // Mengambil seluruh konten yang sudah tersimpan
        const konten = JSON.parse(rows[0].konten);

        // Memperbarui bagian Hero saja
        konten.hero.label = req.body.hero_label;
        konten.hero.title = req.body.hero_title;
        konten.hero.highlight = req.body.hero_highlight;
        konten.hero.titleEnd = req.body.hero_titleEnd;
        konten.hero.description = req.body.hero_description;

        konten.hero.button1 = req.body.hero_button1;
        konten.hero.button1Link = req.body.hero_button1Link;
        konten.hero.button2 = req.body.hero_button2;
        konten.hero.button2Link = req.body.hero_button2Link;

        konten.hero.note = req.body.hero_note;
        konten.hero.sideLabel = req.body.hero_sideLabel;
        konten.hero.sideTitle = req.body.hero_sideTitle;
        konten.hero.sideDescription = req.body.hero_sideDescription;

        // Menyimpan kembali seluruh konten
        await db.query(
            'UPDATE halaman_beranda SET konten = ? WHERE id = ?',
            [JSON.stringify(konten), rows[0].id]
        );

        res.redirect('/admin/beranda');

    } catch (error) {
        console.error('Update Beranda error:', error);
        res.status(500).send('Gagal menyimpan perubahan Beranda.');
    }
};
// Menyimpan perubahan bagian Keunggulan Beranda
exports.updateTrustBeranda = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, konten FROM halaman_beranda ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send('Konten Beranda tidak ditemukan.');
        }

        const konten = JSON.parse(rows[0].konten);

        const trustData = req.body.trust;

        if (!trustData) {
            return res.status(400).send('Data Keunggulan tidak valid.');
        }

        const trustItems = Array.isArray(trustData)
            ? trustData
            : Object.keys(trustData)
                .sort((a, b) => Number(a) - Number(b))
                .map(key => trustData[key]);

        if (trustItems.length !== konten.trust.length) {
            return res.status(400).send('Jumlah item Keunggulan tidak sesuai.');
        }

        konten.trust = trustItems.map(item => ({
            title: item.title || '',
            description: item.description || ''
        }));

        await db.query(
            'UPDATE halaman_beranda SET konten = ? WHERE id = ?',
            [JSON.stringify(konten), rows[0].id]
        );

        res.redirect('/admin/beranda#trust');

    } catch (error) {
        console.error('Update Keunggulan Beranda error:', error);
        res.status(500).send('Gagal menyimpan perubahan Keunggulan Beranda.');
    }
};

// ==========================================
// KELOLA KONTEN HALAMAN PROFIL
// ==========================================

// Menampilkan halaman kelola Profil
exports.showKelolaProfil = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_profil ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Profil belum tersedia di database.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        res.render('admin/kelola-profil', {
            title: 'Kelola Profil Sekolah - Administrator',
            admin: req.session.admin,
            konten
        });

    } catch (error) {
        console.error('Kelola Profil error:', error);
        res.status(500).send('Gagal mengambil konten halaman Profil.');
    }
};

// ==========================================
// MENYIMPAN PERUBAHAN KONTEN PROFIL
// ==========================================

exports.updateProfil = async (req, res) => {
    try {
              const [rows] = await db.query(
            'SELECT id, konten FROM halaman_profil ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Profil tidak ditemukan.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        // Memperbarui bagian Hero
        konten.hero.label = req.body.hero_label;
        konten.hero.title = req.body.hero_title;
        konten.hero.highlight = req.body.hero_highlight;
        konten.hero.description = req.body.hero_description;

        // Memperbarui Sejarah
        konten.sejarah.title = req.body.sejarah_title;
        konten.sejarah.description = req.body.sejarah_description;

        // Memperbarui Visi
        konten.visi = req.body.visi;

        // Memperbarui Misi
        if (Array.isArray(req.body.misi)) {
            konten.misi = req.body.misi;
        } else {
            konten.misi = [req.body.misi].filter(Boolean);
        }

        // Memperbarui Nilai Sekolah
        if (Array.isArray(req.body.nilai)) {
            konten.nilai = req.body.nilai;
        } else {
            konten.nilai = [req.body.nilai].filter(Boolean);
        }

        await db.query(
            'UPDATE halaman_profil SET konten = ? WHERE id = ?',
            [JSON.stringify(konten), rows[0].id]
        );

        res.redirect('/admin/profil');

    } catch (error) {
        console.error('Update Profil error:', error);
        res.status(500).send(
            'Gagal menyimpan perubahan Profil Sekolah.'
        );
    }
};
// ==========================================
// KELOLA KONTEN HALAMAN AKADEMIK
// ==========================================

// Menampilkan halaman kelola Akademik
exports.showKelolaAkademik = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_akademik ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Akademik belum tersedia di database.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        res.render('admin/kelola-akademik', {
            title: 'Kelola Akademik - Administrator',
            admin: req.session.admin,
            konten
        });

    } catch (error) {
        console.error('Kelola Akademik error:', error);
        res.status(500).send(
            'Gagal mengambil konten halaman Akademik.'
        );
    }
};
// ==========================================
// MENYIMPAN PERUBAHAN KONTEN AKADEMIK
// ==========================================

exports.updateAkademik = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, konten FROM halaman_akademik ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Konten Akademik tidak ditemukan.'
            );
        }

        const konten = JSON.parse(rows[0].konten);

        // Memperbarui Hero
        konten.hero.label = req.body.hero_label;
        konten.hero.title = req.body.hero_title;
        konten.hero.description = req.body.hero_description;

        // Memperbarui delapan Program Akademik
        const programLabel = [].concat(req.body.program_label || []);
        const programTitle = [].concat(req.body.program_title || []);
        const programDescription = [].concat(req.body.program_description || []);

        konten.program = konten.program.map((item, index) => ({
            ...item,
            label: programLabel[index] ?? item.label,
            title: programTitle[index] ?? item.title,
            description: programDescription[index] ?? item.description
        }));

        // Memperbarui lima Fasilitas
        const fasilitasTitle = [].concat(req.body.fasilitas_title || []);
        const fasilitasDescription = [].concat(req.body.fasilitas_description || []);

        konten.fasilitas = konten.fasilitas.map((item, index) => ({
            ...item,
            title: fasilitasTitle[index] ?? item.title,
            description: fasilitasDescription[index] ?? item.description
        }));

        // Memperbarui CTA
        konten.cta.label = req.body.cta_label;
        konten.cta.title = req.body.cta_title;
        konten.cta.description = req.body.cta_description;

        // Menyimpan perubahan ke database
        await db.query(
            'UPDATE halaman_akademik SET konten = ? WHERE id = ?',
            [JSON.stringify(konten), rows[0].id]
        );

        res.redirect('/admin/akademik');

    } catch (error) {
        console.error('Update Akademik error:', error);
        res.status(500).send(
            'Gagal menyimpan perubahan halaman Akademik.'
        );
    }
};
// ==========================================
// PENGATURAN TAMPILAN WEBSITE
// ==========================================

// Menampilkan halaman pengaturan tampilan

// Menampilkan halaman pengaturan tampilan
exports.showPengaturanTampilan = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM pengaturan_tampilan ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Pengaturan tampilan belum tersedia.'
            );
        }

        // Mengambil daftar foto slideshow
        const [slides] = await db.query(
            'SELECT * FROM background_slides ORDER BY urutan ASC, id ASC'
        );

        res.render('admin/pengaturan-tampilan', {
            title: 'Pengaturan Tampilan Website',
            pengaturan: rows[0],
            slides: slides
        });

    } catch (error) {
        console.error('Gagal membuka pengaturan tampilan:', error);
        res.status(500).send(
            'Terjadi kesalahan saat membuka pengaturan tampilan.'
        );
    }
};

// ==========================================
// UPLOAD FOTO SLIDESHOW
// ==========================================

exports.uploadBackgroundSlides = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).send(
                'Silakan pilih minimal satu foto slideshow.'
            );
        }

        for (const file of req.files) {
            await db.query(
                `INSERT INTO background_slides
                 (foto, urutan, aktif)
                 VALUES (?, ?, 1)`,
                [file.filename, 0]
            );
        }

        res.redirect('/admin/pengaturan-tampilan');

    } catch (error) {
        console.error('Gagal mengunggah foto slideshow:', error);

        res.status(500).send(
            'Terjadi kesalahan saat mengunggah foto slideshow.'
        );
    }
};
// ==========================================
// MENGHAPUS FOTO SLIDESHOW
// ==========================================

exports.deleteBackgroundSlide = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send('ID foto slideshow tidak valid.');
        }

        // Cari foto slideshow
        const [rows] = await db.query(
            'SELECT foto FROM background_slides WHERE id = ?',
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).send('Foto slideshow tidak ditemukan.');
        }

        const namaFoto = rows[0].foto;

        // Hapus data slideshow dari database
        await db.query(
            'DELETE FROM background_slides WHERE id = ?',
            [id]
        );

        // Periksa apakah foto masih digunakan di tempat lain
        const [penggunaan] = await db.query(
            `SELECT id FROM background_slides WHERE foto = ?
             UNION
             SELECT id FROM pengaturan_tampilan WHERE foto_latar = ?
             LIMIT 1`,
            [namaFoto, namaFoto]
        );

        // Hapus file jika tidak lagi digunakan
        const namaAman = path.basename(namaFoto);

        if (penggunaan.length === 0 && namaAman === namaFoto) {
            const lokasiFoto = path.join(
                __dirname,
                '../public/images',
                namaAman
            );

            if (fs.existsSync(lokasiFoto)) {
                fs.unlinkSync(lokasiFoto);
            }
        }

        res.redirect('/admin/pengaturan-tampilan');

    } catch (error) {
        console.error('Hapus foto slideshow error:', error);

        res.status(500).send(
            'Gagal menghapus foto slideshow.'
        );
    }
};
// Menyimpan pengaturan tampilan website
exports.updatePengaturanTampilan = async (req, res) => {
    try {
        const { warna_latar } = req.body;

        // Validasi warna
        if (!warna_latar || !/^#[0-9A-Fa-f]{6}$/.test(warna_latar)) {
            return res.status(400).send('Kode warna latar tidak valid.');
        }

        // Ambil pengaturan saat ini
        const [rows] = await db.query(
            'SELECT * FROM pengaturan_tampilan ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send('Pengaturan tampilan tidak ditemukan.');
        }

        // Pertahankan foto lama jika tidak ada foto baru
        const foto_latar = req.file
            ? req.file.filename
            : rows[0].foto_latar;

        // Simpan perubahan
        await db.query(
            `UPDATE pengaturan_tampilan
             SET foto_latar = ?, warna_latar = ?
             WHERE id = ?`,
            [foto_latar, warna_latar, rows[0].id]
        );

        res.redirect('/admin/pengaturan-tampilan');

    } catch (error) {
        console.error('Update pengaturan tampilan error:', error);
        res.status(500).send('Gagal menyimpan pengaturan tampilan.');
    }
};
// ==========================================
// MENGHAPUS FOTO LATAR WEBSITE
// ==========================================

exports.hapusFotoLatar = async (req, res) => {
    try {
        // Ambil pengaturan tampilan saat ini
        const [rows] = await db.query(
            'SELECT * FROM pengaturan_tampilan ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.status(404).send(
                'Pengaturan tampilan tidak ditemukan.'
            );
        }

        const fotoLama = rows[0].foto_latar;

        if (!fotoLama) {
            return res.redirect('/admin/pengaturan-tampilan');
        }

        // Hapus foto dari database, warna latar tetap dipertahankan
        await db.query(
            `UPDATE pengaturan_tampilan
             SET foto_latar = NULL
             WHERE id = ?`,
            [rows[0].id]
        );

        // Periksa apakah foto masih digunakan slideshow
        const [slides] = await db.query(
            'SELECT id FROM background_slides WHERE foto = ? LIMIT 1',
            [fotoLama]
        );

        // Hapus file hanya jika tidak digunakan slideshow
        if (slides.length === 0) {
            const namaAman = path.basename(fotoLama);

            if (namaAman === fotoLama) {
                const lokasiFoto = path.join(
                    __dirname,
                    '../public/images',
                    namaAman
                );

                if (fs.existsSync(lokasiFoto)) {
                    fs.unlinkSync(lokasiFoto);
                }
            }
        }

        res.redirect('/admin/pengaturan-tampilan');

    } catch (error) {
        console.error('Hapus foto latar error:', error);

        res.status(500).send(
            'Gagal menghapus foto latar website.'
        );
    }
};