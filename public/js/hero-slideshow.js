
document.addEventListener('DOMContentLoaded', function () {

    // Mencari bagian HERO di setiap halaman
    const hero = document.querySelector(
        '.hero-modern, .profile-hero, .academic-hero, .news-hero, .hero-gallery, .contact-hero, .ppdb-hero'
    );

    const settings = document.getElementById(
        'global-background-settings'
    );

    if (!hero || !settings) {
        return;
    }

    // Mengambil daftar foto slideshow
    const slideElements = settings.querySelectorAll(
        '.background-slide'
    );

    const slides = Array.from(slideElements)
        .map(slide => slide.dataset.image)
        .filter(Boolean);

    if (slides.length === 0) {
        return;
    }

    let currentIndex = 0;

    // Menampilkan foto pertama
    hero.style.setProperty(
        '--hero-slide-image',
        `url("${slides[currentIndex]}")`
    );

    // Mengganti foto secara otomatis
    if (slides.length > 1) {

        setInterval(function () {

            hero.classList.add('slide-fade');

            setTimeout(function () {

                currentIndex = (currentIndex + 1) % slides.length;

                hero.style.setProperty(
                    '--hero-slide-image',
                    `url("${slides[currentIndex]}")`
                );

                hero.classList.remove('slide-fade');

            }, 1000);

        }, 6000);
    }

});
