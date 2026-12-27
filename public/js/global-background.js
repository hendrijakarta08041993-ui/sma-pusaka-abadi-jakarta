
document.addEventListener('DOMContentLoaded', function () {
    const settings = document.getElementById(
        'global-background-settings'
    );

    if (!settings) {
        return;
    }

    const warnaLatar = settings.dataset.color || '#f3f6fb';
    const fotoLatar = settings.dataset.image;

    document.documentElement.style.setProperty(
        '--website-bg-color',
        warnaLatar
    );

    document.documentElement.style.setProperty(
        '--website-bg-image',
        fotoLatar ? `url("${fotoLatar}")` : 'none'
    );
});
