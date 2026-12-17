const byId = id => document.getElementById(id);

const icons = {
    camera: 'M3 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM16 10l6-4v12l-6-4',
    cameraOff: 'M2 2l20 20M9 5h5a2 2 0 0 1 2 2v3l6-4v11l-2-1M2.5 5.5A2 2 0 0 0 2 7v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2',
    mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4',
    micOff: 'M2 2l20 20M9.1 5a3 3 0 0 1 5.9 0v5M9 9v2a3 3 0 0 0 4.8 2.4M5 10v1a7 7 0 0 0 12 5M19 10v1q0 1-.3 2M12 18v4',
    up: 'M6 15l6-6 6 6',
    chart: 'M4 20v-6M10 20V4M16 20V9M22 20v-7',
    settings: 'M9 4l1-2h4l1 2 2 1 2.5-.2 2 3.5-1.4 2.2v3l1.4 2.2-2 3.5L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.2-2-3.5 1.4-2.2v-3L2.5 8.3l2-3.5L7 5zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
    expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    shrink: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
    sparkles: 'M10 4c1.3 6.2 2 7 8 8.5-6 1.2-7 2.6-8 8.5-1.2-6-2-7.2-8-8.5C8 11 9 10 10 4ZM19 2v6M16 5h6M19 17v4M17 19h4',
    radio: 'M5 5a10 10 0 0 0 0 14M8 8a6 6 0 0 0 0 8M19 5a10 10 0 0 1 0 14M16 8a6 6 0 0 1 0 8M13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
    paw: 'M5 18c0-2 1.5-3 2.7-4.5 1.3-1.8 2-3.1 4.3-3.1s3 1.3 4.3 3.1C17.5 15 19 16 19 18c0 5-4.7 2.5-7 2.5S5 23 5 18M6 10c1.4 4-3 5.5-4.5 1.6S4.5 6 6 10M18 10c-1.4 4 3 5.5 4.5 1.6S19.5 6 18 10M11 5c1 4.8-4 5.6-5 .8S10 .2 11 5M13 5c-1 4.8 4 5.6 5 .8S14 .2 13 5',
    key: 'M14 14a6 6 0 1 0-4-4L2 18v4h4v-3h3v-2h2l3-3ZM17 7h.01',
    hash: 'M10 3 6 21M18 3l-4 18M4 8h17M3 16h17',
    lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 10 0v3M12 14v3',
    user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2',
    eye: 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    eyeOff: 'M3 3l18 18M6 7q-3 2-4 5 6 9 15 6M10 5q7-2 12 7l-2 3M10 10a3 3 0 0 0 4 4',
    cloud: 'M7 19a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1-1 8Z',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
    pulse: 'M2 12h5l3-9 4 18 3-9h5',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
    upload: 'M12 16V3M6 9l6-6 6 6M4 16v4h16v-4',
    film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4',
    signal: 'M3 20v-2M9 20v-7M15 20V8M21 20V3',
    box: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M8 5l9 5',
    close: 'M6 6l12 12M18 6 6 18',
    leave: 'M10 4H4v16h6M9 12h13l-5-5m5 5-5 5'
};

function renderIcon(el, name) {
    el.dataset.icon = name;
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => renderIcon(el, el.dataset.icon));

function labelButton(btn, icon, label) {
    renderIcon(btn.querySelector('i'), icon);
    btn.title = label;
    btn.setAttribute('aria-label', label);
}

function showPage(page) {
    const analytics = page === 'analytics';
    const keepVideo = byId('studio').classList.contains('in-call') || byId('stage').classList.contains('camera-on');
    byId('studio').hidden = analytics && !keepVideo;
    byId('analytics').hidden = !analytics;
    document.querySelectorAll('nav [data-page]').forEach(btn => {
        if (btn.dataset.page === page) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
    });
    const link = byId('viewStats');
    link.dataset.page = analytics ? 'studio' : 'analytics';
    link.querySelector('span').textContent = analytics ? 'Back to studio' : 'View analytics';
    if (analytics && window.drawCharts) drawCharts();
    if (analytics && keepVideo) document.querySelector('.summary').scrollIntoView();
    else window.scrollTo(0, 0);
}
document.querySelectorAll('[data-page]').forEach(btn => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
});
document.querySelectorAll('[data-dialog]').forEach(btn => {
    btn.addEventListener('click', () => {
        byId(btn.dataset.dialog).showModal();
        if (btn.dataset.focus) byId(btn.dataset.focus).focus();
    });
});
document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', e => {
        if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
});
byId('reveal').addEventListener('click', () => {
    const show = byId('token').type === 'password';
    byId('token').type = show ? 'text' : 'password';
    labelButton(byId('reveal'), show ? 'eyeOff' : 'eye', show ? 'Hide token' : 'Show token');
});

const rooftop = document.querySelector('.scene');
const catnip = byId('catnip');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return;
    for (const buddy of rooftop.querySelectorAll('.buddy')) {
        buddy.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
        buddy.querySelectorAll('.heart').forEach(heart => heart.remove());
    }
});
let lineTimer;
function catSays(text, position = 'center') {
    const bubble = byId('catLine');
    clearTimeout(lineTimer);
    bubble.dataset.position = position;
    bubble.textContent = text;
    bubble.hidden = false;
    lineTimer = setTimeout(() => bubble.hidden = true, 2700);
}

// Only animate the illustrated standby scene, never the camera track.
catnip.addEventListener('click', () => {
    const party = rooftop.classList.toggle('party');
    catnip.setAttribute('aria-pressed', party);
    catnip.querySelector('span').textContent = party ? 'Chill' : 'Catnip';
    catnip.setAttribute('aria-label', party ? 'Chill: stop rooftop disco' : 'Catnip: start rooftop disco');
    catSays(party ? 'DJ Whiskers is LIVE.' : 'I was never here.');
    byId('cat').setAttribute('aria-label', party ? 'Pet DJ Whiskers' :
        byId('cat').ariaPressed === 'true' ? 'Let the cat sleep' : 'Wake the cat');
});

const confetti = rooftop.querySelector('.confetti');
for (let i = 0; i < 24; i++) {
    const piece = (i % 3 === 0 ? catnip.querySelector('svg') :
        i % 3 === 1 ? byId('cat').querySelector('.heart') : document.querySelector('.saucer img')).cloneNode(true);
    piece.removeAttribute('class');
    piece.style.left = `${(i * 37) % 98}%`;
    piece.style.animationDuration = `${3 + (i % 7) * .38}s`;
    piece.style.animationDelay = `${-i * .69}s`;
    piece.style.filter = `hue-rotate(${i * 61}deg)`;
    confetti.append(piece);
}

// Small pixel companions share a silhouette but have different coats.
const kittenPixels = [
    '   ##         ##   ',
    '   #c#       #c#   ',
    '   #cp#######pc#   ',
    '   #cpcscscscpc#   ',
    '  #ccccscscscccc#  ',
    '  #ccccccccccccc#  ',
    '  #ccc##ccccc##c#  ',
    '  #ccc##ccccc##c#  ',
    '  #cppccwwwwwcpp#  ',
    '   #cccwwpwwwcc#   ',
    '    #ccww#wwwc#    ',
    '    #sccwwwwwc#  ##',
    '   #cccccwwwccc##c#',
    '   #sscccwwwcccs#c#',
    '   #cccscwwwcscccs#',
    '   #sscdcwDwcdccs# ',
    '   #cccwcwwwcwcc#  ',
    '   #sswwwwwwwws#   ',
    '    ###########    '
];
for (const buddy of document.querySelectorAll('.buddy')) {
    const palette = { '#': '#1c1338', c: 'var(--coat)', s: 'var(--stripe)', p: '#ff879e', w: '#fff0d9', d: '#ac7893', D: '#ffd6c9' };
    const paths = Object.entries(palette).map(([key, fill]) => {
        let path = '';
        kittenPixels.forEach((row, y) => [...row].forEach((pixel, x) => {
            if (pixel === key) path += `M${x} ${y}h1v1h-1z`;
        }));
        return `<path fill="${fill}" d="${path}"/>`;
    });
    buddy.innerHTML = `<svg viewBox="0 0 19 19" aria-hidden="true" shape-rendering="crispEdges">${paths.join('')}</svg>`;
    const ginger = buddy.classList.contains('ginger');
    const lines = ginger
        ? ['I ate the bandwidth.', 'Orange is a mindset.', 'My turn on the keyboard!', 'One brain cell. Full bars.', 'Send tuna. Not packets.']
        : ['You’re on mewt.', 'This could’ve been a nap.', 'I am the cloud.', 'No paps, please.', 'I pushed it to purr-duction.'];
    let line = 0;
    buddy.addEventListener('click', () => {
        catSays(lines[line++ % lines.length], ginger ? 'left' : 'right');
        if (reducedMotion.matches) {
            buddy.classList.toggle('petted');
            return;
        }
        buddy.querySelector('svg').animate([
            { translate: '0 0' }, { translate: '0 -28%', rotate: '-9deg' }, { translate: '0 0' }
        ], { duration: 390, easing: 'ease-out' });
        const heart = document.querySelector('#cat .heart').cloneNode(true);
        buddy.append(heart);
        heart.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -38px' }], 850)
            .onfinish = () => heart.remove();
    });
}
byId('cat').addEventListener('click', e => {
    const cat = e.currentTarget;
    if (rooftop.classList.contains('party')) {
        catSays('Drop the bass. And the tuna.');
        return;
    }
    const awake = cat.getAttribute('aria-pressed') !== 'true';
    cat.setAttribute('aria-pressed', awake);
    cat.setAttribute('aria-label', awake ? 'Let the cat sleep' : 'Wake the cat');
    catSays(awake ? 'Is this thing meow-n?' : 'Going into sleep mode…');
});

function expandStage() {
    const target = byId('studio').classList.contains('in-call') ? byId('studio') : byId('stage');
    const expanded = target.classList.toggle('expanded');
    byId('setup').inert = expanded;
    byId('analytics').inert = expanded;
    document.querySelector('header').inert = document.querySelector('.summary').inert = expanded;
    labelButton(byId('expand'), expanded ? 'shrink' : 'expand', expanded ? 'Exit expanded view' : 'Expand preview');
}
byId('expand').addEventListener('click', expandStage);
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]') && document.querySelector('.expanded')) expandStage();
});

let noticeTimer;
function showPopup(message) {
    const notice = byId('notice');
    (document.querySelector('dialog[open]') || document.body).append(notice);
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.hidden = true, 4000);
}

function showMetrics(seconds = 0, bitrate, fps, latency, loss) {
    byId('duration').textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
    byId('bitrate').textContent = Number.isFinite(bitrate) ? (bitrate / 1e6).toFixed(2) : '—';
    byId('fps').textContent = fps ?? '—';
    byId('latency').textContent = latency ?? '—';
    byId('loss').textContent = Number.isFinite(loss) ? loss.toFixed(2) : '—';
}
