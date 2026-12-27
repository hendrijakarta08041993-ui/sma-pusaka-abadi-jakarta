
const db = require('../config/database');
const defaultContent = require('../config/homeContent');
const path = require('path');

// Mengambil foto background kartu dari database
async function ambilFotoKartu() {
    const [rows] = await db.query(
        'SELECT card_key, image_file FROM card_backgrounds'
    );

    const foto = {};

    rows.forEach(row => {
        if (row.image_file) {
            foto[row.card_key] =
                '/images/' + path.basename(row.image_file);
        }
    });

    return foto;
}

// Menampilkan halaman Beranda
exports.showHome = async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT konten FROM halaman_beranda ORDER BY id ASC LIMIT 1'
        );

        let konten = JSON.parse(JSON.stringify(defaultContent));

        if (rows.length > 0) {
            try {
                konten = JSON.parse(rows[0].konten);
            } catch (parseError) {
                console.error(
                    'Data konten Beranda tidak valid:',
                    parseError
                );
            }
        } else {
            await db.query(
                'INSERT INTO halaman_beranda (konten) VALUES (?)',
                [JSON.stringify(defaultContent)]
            );
        }

        // Ambil background kartu dari database
        const fotoKartu = await ambilFotoKartu();

        res.render('pages/home', {
            title: 'SMA Pusaka Abadi Jakarta',
            konten,
            fotoKartu
        });

    } catch (error) {
        console.error('Gagal mengambil konten Beranda:', error);
        res.status(500).send(
            'Gagal menampilkan halaman beranda.'
        );
    }
};
