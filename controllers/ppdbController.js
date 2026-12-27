
const db = require('../config/database');

// Menampilkan halaman formulir PPDB
exports.showForm = (req, res) => {
    res.render('pages/ppdb', {
        title: 'Pendaftaran Peserta Didik Baru',
        success: req.session.ppdbSuccess || null,
        error: req.session.ppdbError || null
    });

    delete req.session.ppdbSuccess;
    delete req.session.ppdbError;
};

// Memproses pendaftaran PPDB
exports.daftar = async (req, res) => {
    try {
        const {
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
            email,
            persetujuan
        } = req.body;

        // Validasi kolom wajib
        if (
            !nama_lengkap?.trim() ||
            !tempat_lahir?.trim() ||
            !tanggal_lahir ||
            !jenis_kelamin ||
            !nik ||
            !alamat?.trim() ||
            !asal_sekolah?.trim() ||
            !tahun_lulus ||
            !nama_orang_tua?.trim() ||
            !no_whatsapp?.trim() ||
            !email?.trim() ||
            persetujuan !== 'setuju'
        ) {
            req.session.ppdbError =
                'Mohon lengkapi semua kolom dan centang persetujuan.';
            return res.redirect('/ppdb');
        }

        // Validasi NIK
        if (!/^[0-9]{16}$/.test(nik)) {
            req.session.ppdbError =
                'NIK harus terdiri dari 16 digit angka.';
            return res.redirect('/ppdb');
        }

        // Validasi jenis kelamin
        if (!['Laki-laki', 'Perempuan'].includes(jenis_kelamin)) {
            req.session.ppdbError = 'Jenis kelamin tidak valid.';
            return res.redirect('/ppdb');
        }

        // Validasi email
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            req.session.ppdbError = 'Format email tidak valid.';
            return res.redirect('/ppdb');
        }

        // Validasi tahun lulus
        const tahun = Number(tahun_lulus);

        if (!Number.isInteger(tahun) || tahun < 2000 || tahun > 2100) {
            req.session.ppdbError = 'Tahun lulus tidak valid.';
            return res.redirect('/ppdb');
        }

        // Simpan data ke database
        const sql = `
            INSERT INTO ppdb (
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
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await db.execute(sql, [
            nama_lengkap.trim(),
            tempat_lahir.trim(),
            tanggal_lahir,
            jenis_kelamin,
            nik,
            alamat.trim(),
            asal_sekolah.trim(),
            tahun,
            nama_orang_tua.trim(),
            no_whatsapp.trim(),
            email.trim()
        ]);

        req.session.ppdbSuccess =
            'Pendaftaran berhasil dikirim! Data Anda telah tersimpan. Silakan simpan informasi ini untuk keperluan verifikasi.';

        return res.redirect('/ppdb');

    } catch (error) {
        console.error('Kesalahan PPDB:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            req.session.ppdbError =
                'NIK tersebut sudah pernah digunakan untuk pendaftaran.';
        } else {
            req.session.ppdbError =
                'Pendaftaran belum berhasil diproses. Silakan coba kembali.';
        }

        return res.redirect('/ppdb');
    }
};
