
const db = require('../config/database');

// Menampilkan halaman kontak untuk pengunjung
exports.showKontak = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM kontak_sekolah ORDER BY id ASC LIMIT 1'
        );

        res.render('pages/kontak', {
            title: 'Kontak - SMA Pusaka Abadi Jakarta',
            status: req.query.status,
            kontak: rows[0]
        });

    } catch (error) {
        console.error('Gagal mengambil informasi kontak:', error);
        res.status(500).send('Terjadi kesalahan saat menampilkan halaman kontak.');
    }
};

// Menampilkan halaman pengelolaan kontak untuk admin
exports.showKelolaKontak = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM kontak_sekolah ORDER BY id ASC LIMIT 1'
        );

        res.render('admin/kelola-kontak', {
            title: 'Kelola Informasi Kontak',
            kontak: rows[0],
            status: req.query.status
        });

    } catch (error) {
        console.error('Gagal mengambil informasi kontak:', error);
        res.status(500).send('Terjadi kesalahan saat mengambil informasi kontak.');
    }
};

// Menyimpan perubahan informasi kontak
exports.updateKontak = async (req, res) => {
    try {
        const { alamat, telepon, email, jam_operasional } = req.body;

        if (
            !alamat?.trim() ||
            !telepon?.trim() ||
            !email?.trim() ||
            !jam_operasional?.trim()
        ) {
            return res.redirect('/admin/kontak-info?status=gagal');
        }

        const [rows] = await db.execute(
            'SELECT id FROM kontak_sekolah ORDER BY id ASC LIMIT 1'
        );

        if (rows.length === 0) {
            return res.redirect('/admin/kontak-info?status=gagal');
        }

        await db.execute(
            `UPDATE kontak_sekolah
             SET alamat = ?, telepon = ?, email = ?, jam_operasional = ?
             WHERE id = ?`,
            [
                alamat.trim(),
                telepon.trim(),
                email.trim(),
                jam_operasional.trim(),
                rows[0].id
            ]
        );

        res.redirect('/admin/kontak-info?status=berhasil');

    } catch (error) {
        console.error('Gagal memperbarui informasi kontak:', error);
        res.redirect('/admin/kontak-info?status=gagal');
    }
};
