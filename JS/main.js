const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ---------- لو صورة/فيديو مش موجود، اخفيه ويظهر مكانه مربع EM ---------- */
$$('img,video').forEach(m => {
    const hide = () => m.style.display = 'none';
    m.addEventListener('error', hide);
    if (m.tagName === 'IMG' && m.complete && m.naturalWidth === 0) hide();
});

/* ---------- النافبار (موبايل) ---------- */
const burger = $('#burger'), menu = $('#menu');
const setMenuOpen = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
};
burger.onclick = e => {
    e.stopPropagation();
    setMenuOpen(!menu.classList.contains('open'));
};
$$('#menu a').forEach(a => a.onclick = () => setMenuOpen(false));
document.addEventListener('click', e => {
    if (menu.classList.contains('open') && !e.target.closest('nav')) setMenuOpen(false);
});

/* ---------- تبويبات الخدمات ---------- */
$$('[data-target]').forEach(btn => btn.onclick = () => {
    $$('[data-target]').forEach(b => {
        b.classList.remove('on');
        b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('on');
    btn.setAttribute('aria-selected', 'true');
    $$('#services .panel').forEach(p => p.hidden = p.id !== btn.dataset.target);
});

/* ---------- فلتر المعرض ---------- */
$$('[data-filter]').forEach(btn => btn.onclick = () => {
    $$('[data-filter]').forEach(b => {
        b.classList.remove('on');
        b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('on');
    btn.setAttribute('aria-pressed', 'true');
    const f = btn.dataset.filter;
    $$('#galGrid .gal').forEach(g => g.hidden = !(f === 'all' || g.dataset.cat === f));
});

/* ---------- Lightbox ---------- */
const lb = $('#lb'), lbIn = $('#lbIn'), lbClose = $('#lb button');
let lastFocused = null;
const openLightbox = card => {
    if (!card) return;
    const m = card.querySelector('img,video');
    if (!m || m.style.display === 'none') return;
    lastFocused = document.activeElement;
    if (m.tagName === 'VIDEO') {
        lbIn.innerHTML = `<video src="${m.getAttribute('src')}" controls autoplay playsinline></video>`;
    } else {
        const img = document.createElement('img');
        img.src = m.getAttribute('src');
        img.alt = m.alt || '';
        lbIn.innerHTML = '';
        lbIn.appendChild(img);
    }
    lb.classList.add('on');
    lbClose?.focus();
};
const closeLb = () => {
    if (!lb.classList.contains('on')) return;
    lb.classList.remove('on');
    lbIn.innerHTML = '';
    lastFocused?.focus?.();
    lastFocused = null;
};

$$('#galGrid .gal, #placeGrid .pl').forEach(card => {
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
    const cap = card.querySelector('figcaption');
    const img = card.querySelector('img');
    const label = cap?.textContent.trim() || img?.alt || 'عرض الوسائط';
    card.setAttribute('aria-label', label);
});

$('#galGrid').onclick = e => openLightbox(e.target.closest('.gal'));
$('#placeGrid').onclick = e => openLightbox(e.target.closest('.pl'));
$('#offersCard').onclick = () => openLightbox($('#offersCard'));
$('#highlights').addEventListener('click', e => openLightbox(e.target.closest('.hl')));

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeLb();
        setMenuOpen(false);
        return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.gal, .pl, #offersCard, .hl');
        if (card) {
            e.preventDefault();
            openLightbox(card);
        }
    }
});

lb.onclick = e => { if (e.target === lb || e.target === lbClose) closeLb(); };

/* ---------- مميزات EM: التبويبات ---------- */
$$('[data-hl]').forEach(btn => btn.onclick = () => {
    $$('[data-hl]').forEach(b => {
        b.classList.remove('on');
        b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('on');
    btn.setAttribute('aria-selected', 'true');
    $$('#highlights .panel').forEach(p => p.hidden = p.id !== btn.dataset.hl);
});

/* ---------- قائمة الحلاقين في الحجز (من كروت الفريق ما عدا المدير) ---------- */
$('#barberSel').innerHTML =
    '<option>أي حلاق متاح</option>' +
    $$('.team:not([data-barber="false"]) h3').map(h => `<option>${h.textContent.trim()}</option>`).join('');

/* =====================================================
   فورم الحجز: التحقق من البيانات ثم فتح واتساب
   ===================================================== */
const form = $('#bf');
const nameInput = form.elements['name'];
const phoneIn = form.elements['phone'];
const whenIn = form.elements['when'];
const submitBtn = form.querySelector('button[type="submit"]');

form.noValidate = true; // هنعرض رسائلنا بدل رسائل المتصفح
phoneIn.setAttribute('inputmode', 'tel');
phoneIn.setAttribute('maxlength', '16');
phoneIn.setAttribute('placeholder', '01xxxxxxxxx أو +9665xxxxxxxx');
nameInput.setAttribute('maxlength', '40');
nameInput.setAttribute('placeholder', 'اكتب اسمك');

/* تحويل الأرقام العربية/الفارسية إلى إنجليزية */
const toEnDigits = s => s
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

/* رسائل الخطأ */
function setError(input, msg) {
    const box = input.closest('div');
    let err = box.querySelector('.err');
    if (!err) {
        err = document.createElement('small');
        err.className = 'err';
        err.setAttribute('role', 'alert');
        err.style.cssText = 'display:block;color:#e57373;font-size:.8rem;margin-top:4px';
        box.appendChild(err);
    }
    err.textContent = msg;
    input.style.borderColor = msg ? '#e57373' : '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
}

/* الهاتف: أرقام و + في الأول بس، بحد أقصى 16 خانة */
phoneIn.addEventListener('input', () => {
    let v = toEnDigits(phoneIn.value).replace(/[^\d+]/g, '');   // أرقام و + بس
    v = (v.startsWith('+') ? '+' : '') + v.replace(/\+/g, '');  // + مسموحة في الأول بس
    phoneIn.value = v.slice(0, 16);
    if (phoneIn.dataset.touched) validatePhone();
});

/* الاسم: حروف ومسافات فقط (عربي/إنجليزي) */
nameInput.addEventListener('input', () => {
    nameInput.value = nameInput.value.replace(/[^\p{L}\s]/gu, '').replace(/\s{2,}/g, ' ');
    if (nameInput.dataset.touched) validateName();
});

/* الموعد: مينفعش يكون في الماضي */
const pad = n => String(n).padStart(2, '0');
const toLocalInput = d =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
function setMinDate() {
    const min = new Date(Date.now() + 30 * 60 * 1000); // بعد نص ساعة على الأقل
    whenIn.min = toLocalInput(min);
}
setMinDate();
setInterval(setMinDate, 60000);
whenIn.addEventListener('change', () => { whenIn.dataset.touched = 1; validateWhen(); });

/* دوال التحقق */
function validateName() {
    const v = nameInput.value.trim();
    if (v.length < 2) return setError(nameInput, 'اكتب اسمك (حرفين على الأقل)');
    return setError(nameInput, '');
}
function validatePhone() {
    const v = phoneIn.value;
    if (!v) return setError(phoneIn, 'اكتب رقم الهاتف');
    const digits = v.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15)
        return setError(phoneIn, 'رقم غير صحيح، لازم يكون من 7 لـ 15 رقم');
    return setError(phoneIn, '');
}
function validateWhen() {
    if (!whenIn.value) return setError(whenIn, 'اختار الموعد');
    const d = new Date(whenIn.value);
    if (isNaN(d)) return setError(whenIn, 'موعد غير صحيح');
    if (d.getTime() < Date.now()) return setError(whenIn, 'مينفعش تحجز في وقت عدّى');
    return setError(whenIn, '');
}

nameInput.addEventListener('blur', () => { nameInput.dataset.touched = 1; validateName(); });
phoneIn.addEventListener('blur', () => { phoneIn.dataset.touched = 1; validatePhone(); });

/* الإرسال */
form.onsubmit = e => {
    e.preventDefault();
    nameInput.dataset.touched = phoneIn.dataset.touched = 1;
    const ok = [validateName(), validatePhone(), validateWhen()].every(Boolean);
    if (!ok) {
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }

    const f = new FormData(form);
    const number = form.dataset.whatsapp;
    const when = new Date(f.get('when')).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short' });
    const msg =
        `السلام عليكم 👋
عايز أحجز موعد في EM Salon

👤 الاسم: ${nameInput.value.trim()}
📞 الهاتف: ${phoneIn.value}
✂️ القسم: ${f.get('cat')}
💈 الحلاق: ${f.get('barber')}
🗓️ الموعد: ${when}`;

    window.open(`https://wa.me/${number}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');

    /* منع الضغط المتكرر */
    submitBtn.disabled = true;
    const oldText = submitBtn.textContent;
    submitBtn.textContent = 'تم فتح واتساب ✓';
    setTimeout(() => { submitBtn.disabled = false; submitBtn.textContent = oldText; }, 3000);
};

/* ---------- نسخ النصوص (المحفظة وإنستا باي) ---------- */
function bindCopy(btnSelector, textSelector, defaultLabel) {
    const btn = $(btnSelector);
    if (!btn) return;
    let timer;
    btn.onclick = async () => {
        const txt = $(textSelector).textContent.trim();
        try { await navigator.clipboard.writeText(txt); }
        catch {
            const i = document.createElement('input');
            i.value = txt; document.body.appendChild(i); i.select();
            document.execCommand('copy'); i.remove();
        }
        clearTimeout(timer);
        btn.textContent = 'تم النسخ ✓';
        timer = setTimeout(() => btn.textContent = defaultLabel, 1800);
    };
}
bindCopy('#copyBtn', '#walNum', 'نسخ الرقم');
bindCopy('#ipCopy', '#ipUser', 'نسخ اليوزر');

/* ---------- إنستا باي: إظهار/إخفاء الـ QR ---------- */
$('#qrToggle').onclick = () => {
    const box = $('#qrReveal'), btn = $('#qrToggle');
    const open = box.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
    $('#qrToggleText').textContent = open ? 'إخفاء الـ QR Code' : 'اضغط لعرض الـ QR Code';
};

/* ---------- أنيميشن الصفحة: كل Refresh يبدأ من الأول، وكل عنصر يتحرك مرة واحدة ---------- */
const animTargets = [
    '.title', '.sub', '.tabs',
    '.hero>*:not(br)',
    '.card',
    '.pl',
    'form>*',
    '.info-list li', '.map',
    '.svc-note', '.trust-banner', '.team-note', '.offers-title', '.offers-sub',
    'footer'
].join(',');

const animItems = $$(animTargets);
const groupCount = new Map();

if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(x => {
        if (!x.isIntersecting) return;
        x.target.classList.add('in');   // يتحرك
        io.unobserve(x.target);         // وبعدها نوقف المراقبة: مش هيتكرر ولا يتقل على الموقع
    }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });

    animItems.forEach(el => {
        el.classList.add('rv');
        const n = groupCount.get(el.parentElement) || 0;
        groupCount.set(el.parentElement, n + 1);
        el.style.setProperty('--d', Math.min(n, 6) * 0.1 + 's');
        io.observe(el);
    });
}

/* ---------- الصوت: مرة واحدة فقط في الجلسة ---------- */
const audio = $('#bg'), snd = $('#snd');
const KEY = 'em_audio_played';
audio.volume = .5;
const refreshIcon = () => {
    const playing = !audio.paused;
    snd.textContent = playing ? '🔊' : '🔇';
    snd.setAttribute('aria-pressed', String(playing));
};
audio.addEventListener('play', refreshIcon);
audio.addEventListener('pause', refreshIcon);

const startAudio = () => audio.play()
    .then(() => sessionStorage.setItem(KEY, 'true'))
    .catch(() => { });

if (!sessionStorage.getItem(KEY)) {
    startAudio(); // محاولة تشغيل تلقائي
    const events = ['click', 'touchstart', 'keydown'];
    const onFirst = () => {
        if (audio.paused && !sessionStorage.getItem(KEY)) startAudio();
        events.forEach(ev => removeEventListener(ev, onFirst));
    };
    events.forEach(ev => addEventListener(ev, onFirst)); // أول تفاعل من المستخدم
}

snd.onclick = e => {
    e.stopPropagation();
    audio.paused ? startAudio() : audio.pause();
};
refreshIcon();

/* ---------- Hero: باراالاكس خفيف مع السكرول ---------- */
const heroSec = $('#home'), heroBg = $('.hero-bg');
if (heroSec && heroBg && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ticking = false;
    const parallax = () => {
        const y = Math.min(scrollY, heroSec.offsetHeight);
        heroBg.style.transform = `translate3d(0,${y * 0.3}px,0)`;
        ticking = false;
    };
    addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(parallax); ticking = true; }
    }, { passive: true });
    parallax();
}