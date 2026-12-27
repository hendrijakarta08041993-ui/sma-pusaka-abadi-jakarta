
const db = require('../config/database');
const defaultContent = require('../config/homeContent');
const fs = require('fs');
const path = require('path');

// Daftar kartu yang dapat dikelola
const daftarKartu = [
    {
        key: 'trust_akademik',
        name: 'Akademik',
        section: 'Nilai Utama Sekolah'
    },
    {
        key: 'trust_karakter',
        name: 'Karakter',
        section: 'Nilai Utama Sekolah'
    },
    {
        key: 'trust_kreativitas',
        name: 'Kreativitas',
        section: 'Nilai Utama Sekolah'
    },
    {
        key: 'trust_masa_depan',
        name: 'Masa Depan',
        section: 'Nilai Utama Sekolah'
    },
    ...defaultContent.programs.cards.map((item, index) => ({
        key: `program_${index + 1}`,
        name: item.title,
        section: 'Program Pembelajaran'
    })),
    ...defaultContent.strengths.cards.map((item, index) => ({
        key: `strength_${index + 1}`,
        name: item.title,
        section: 'Keunggulan Sekolah'
    })),
    ...defaultContent.campus.photos.map((item, index) => ({
    key: `campus_${index + 1}`,
    name: item.title,
    section: 'Lingkungan Belajar'
})),

// Kartu fasilitas pada halaman Profil
{
    key: 'profil_laboratorium',
    name: 'Laboratorium',
    section: 'Profil Sekolah - Fasilitas'
},
{
    key: 'profil_olahraga',
    name: 'Area Olahraga',
    section: 'Profil Sekolah - Fasilitas'
},
{
    key: 'profil_perpustakaan',
    name: 'Perpustakaan',
    section: 'Profil Sekolah - Fasilitas'
},
{
    key: 'profil_kegiatan_siswa',
    name: 'Ruang Kegiatan Siswa',
    section: 'Profil Sekolah - Fasilitas'
},

// Kartu Program Pendidikan - Halaman Akademik
{
    key: 'academic_program_1',
    name: 'Kurikulum dan Pembelajaran',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_2',
    name: 'Program Unggulan',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_3',
    name: 'Bimbingan Karier',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_4',
    name: 'Kalender Akademik',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_5',
    name: 'Pembelajaran Digital',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_6',
    name: 'Penilaian',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_7',
    name: 'Prestasi',
    section: 'Akademik - Program Pendidikan'
},
{
    key: 'academic_program_8',
    name: 'Kerja Sama',
    section: 'Akademik - Program Pendidikan'
},

// Kartu Fasilitas - Halaman Akademik
{
    key: 'academic_facility_1',
    name: 'Ruang Kelas',
    section: 'Akademik - Fasilitas'
},
{
    key: 'academic_facility_2',
    name: 'Perpustakaan',
    section: 'Akademik - Fasilitas'
},
{
    key: 'academic_facility_3',
    name: 'Laboratorium',
    section: 'Akademik - Fasilitas'
},
{
    key: 'academic_facility_4',
    name: 'Ruang Kegiatan Siswa',
    section: 'Akademik - Fasilitas'
},

{
    key: 'academic_facility_5',
    name: 'Area Olahraga',
    section: 'Akademik - Fasilitas'
},

// Kartu kategori - Halaman Galeri Kegiatan
{
    key: 'galeri_ekstrakurikuler',
    name: 'Ekstrakurikuler',
    section: 'Galeri Kegiatan'
},
{
    key: 'galeri_praktik_pembelajaran',
    name: 'Praktik Pembelajaran',
    section: 'Galeri Kegiatan'
},
{
    key: 'galeri_edufair',
    name: 'Edufair',
    section: 'Galeri Kegiatan'
},
{
    key: 'galeri_keagamaan',
    name: 'Keagamaan',
    section: 'Galeri Kegiatan'
},
{
    key: 'galeri_sosial',
    name: 'Sosial',
    section: 'Galeri Kegiatan'
},
{
    key: 'galeri_kemitraan_universitas',
    name: 'Kemitraan dan Kunjungan Universitas',
    section: 'Galeri Kegiatan'
},

// Kartu foto - Halaman Galeri Ekstrakurikuler
{
    key: 'ekstrakurikuler_1',
    name: 'Kegiatan Organisasi',
    section: 'Galeri - Ekstrakurikuler'
},
{
    key: 'ekstrakurikuler_2',
    name: 'Olahraga',
    section: 'Galeri - Ekstrakurikuler'
},
{
    key: 'ekstrakurikuler_3',
    name: 'Seni dan Kreativitas',
    section: 'Galeri - Ekstrakurikuler'
},
{
    key: 'ekstrakurikuler_4',
    name: 'Kepemimpinan',
    section: 'Galeri - Ekstrakurikuler'
},
{
    key: 'ekstrakurikuler_5',
    name: 'Teknologi dan Inovasi',
    section: 'Galeri - Ekstrakurikuler'
},
{
    key: 'ekstrakurikuler_6',
    name: 'Kebersamaan Siswa',
    section: 'Galeri - Ekstrakurikuler'
}
];


// Menghapus file hanya jika tidak digunakan kartu lain
async function hapusFileFotoJikaTidakDipakai(namaFile) {
    if (!namaFile) return;

    const namaAman = path.basename(namaFile);

    const [rows] = await db.query(
        'SELECT COUNT(*) AS jumlah FROM card_backgrounds WHERE image_file = ?',
        [namaAman]
    );

    if (Number(rows[0].jumlah) === 0) {
        const lokasiFile = path.join(
            __dirname,
            '../public/images',
            namaAman
        );

        if (fs.existsSync(lokasiFile)) {
            fs.unlinkSync(lokasiFile);
        }
    }
}

// Menampilkan halaman kelola foto kartu
exports.showFotoKartu = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT * FROM card_backgrounds'
        );

        const kartu = daftarKartu.map(item => {
            const dataFoto = rows.find(
                row => row.card_key === item.key
            );

            return {
                ...item,
                image: dataFoto && dataFoto.image_file
                    ? '/images/' + path.basename(dataFoto.image_file)
                    : null,
                hasUpload: Boolean(
                    dataFoto && dataFoto.image_file
                )
            };
        });

        let pesan = '';
        let jenisPesan = 'success';

        if (req.query.status === 'berhasil') {
            pesan = 'Background kartu berhasil diperbarui.';
        } else if (req.query.status === 'terhapus') {
            pesan = 'Background unggahan berhasil dihapus. Foto bawaan telah dipulihkan.';
        } else if (req.query.status === 'gagal') {
            pesan = 'Terjadi kesalahan saat memproses foto.';
            jenisPesan = 'danger';
        }

        res.render('admin/foto-kartu', {
            title: 'Kelola Foto Kartu',
            kartu,
            pesan,
            jenisPesan
        });

    } catch (error) {
        console.error('Gagal menampilkan foto kartu:', error);
        res.status(500).send(
            'Gagal membuka halaman kelola foto kartu.'
        );
    }
};

// Mengunggah atau mengganti background kartu
exports.uploadFotoKartu = async (req, res) => {
    const fileBaru = req.file ? req.file.filename : null;

    try {
        const { key } = req.params;

        const item = daftarKartu.find(
            kartu => kartu.key === key
        );

        if (!item || !req.file) {
            if (fileBaru) {
                fs.unlinkSync(path.join(
                    __dirname,
                    '../public/images',
                    path.basename(fileBaru)
                ));
            }

            return res.redirect('/admin/foto-kartu?status=gagal');
        }

        const [rows] = await db.query(
            'SELECT image_file FROM card_backgrounds WHERE card_key = ?',
            [key]
        );

        const fotoLama = rows.length > 0
            ? rows[0].image_file
            : null;

        await db.query(
            `INSERT INTO card_backgrounds
                (card_key, page_name, card_name, image_file)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                page_name = VALUES(page_name),
                card_name = VALUES(card_name),
                image_file = VALUES(image_file)`,
            [
                key,
                item.section,
                item.name,
                fileBaru
            ]
        );

        if (fotoLama && fotoLama !== fileBaru) {
            await hapusFileFotoJikaTidakDipakai(fotoLama);
        }

        res.redirect('/admin/foto-kartu?status=berhasil');

    } catch (error) {
        console.error('Gagal mengganti foto kartu:', error);

        if (fileBaru) {
            const lokasiFile = path.join(
                __dirname,
                '../public/images',
                path.basename(fileBaru)
            );

            if (fs.existsSync(lokasiFile)) {
                fs.unlinkSync(lokasiFile);
            }
        }

        res.redirect('/admin/foto-kartu?status=gagal');
    }
};

// Menghapus background dan mengembalikan tampilan bawaan
exports.hapusFotoKartu = async (req, res) => {
    try {
        const { key } = req.params;

        const item = daftarKartu.find(
            kartu => kartu.key === key
        );

        if (!item) {
            return res.redirect('/admin/foto-kartu?status=gagal');
        }

        const [rows] = await db.query(
            'SELECT image_file FROM card_backgrounds WHERE card_key = ?',
            [key]
        );

        if (rows.length > 0) {
            await db.query(
                'DELETE FROM card_backgrounds WHERE card_key = ?',
                [key]
            );

            await hapusFileFotoJikaTidakDipakai(
                rows[0].image_file
            );
        }

        res.redirect('/admin/foto-kartu?status=terhapus');

    } catch (error) {
        console.error('Gagal menghapus foto kartu:', error);
        res.redirect('/admin/foto-kartu?status=gagal');
    }
};
