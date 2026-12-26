(() => {
    const DISMISS_KEY = 'em-salon-pwa-dismissed';

    const isStandalone = () =>
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;

    const isDismissed = () => {
        try {
            return sessionStorage.getItem(DISMISS_KEY) === '1';
        } catch {
            return false;
        }
    };

    const setDismissed = () => {
        try {
            sessionStorage.setItem(DISMISS_KEY, '1');
        } catch {
            // ignore storage errors
        }
    };

    const isIOS = () => {
        const ua = window.navigator.userAgent || '';
        const touchMac = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
        return /iPhone|iPad|iPod/i.test(ua) || touchMac;
    };

    const isSafari = () => {
        const ua = window.navigator.userAgent || '';
        return /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Android/i.test(ua);
    };

    // Register Service Worker safely on page load
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
    }

    if (isStandalone()) return;

    let deferredPrompt = null;
    let bannerEl = null;
    let fabEl = null;
    let modalEl = null;

    const shareIconSvg = `
        <svg class="em-pwa-inline-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12" />
            <path d="m7 8 5-5 5 5" />
            <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
        </svg>
    `;

    const downloadIconSvg = `
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
        </svg>
    `;

    const injectStyles = () => {
        if (document.getElementById('em-pwa-styles')) return;
        const style = document.createElement('style');
        style.id = 'em-pwa-styles';
        style.textContent = `
            /* أيقونة التثبيت العائمة (متاحة في أي وقت فوق زر الصوت) */
            .em-pwa-fab {
                position: fixed;
                bottom: 76px;
                left: 20px;
                z-index: 60;
                width: 46px;
                height: 46px;
                border-radius: 50%;
                border: 1px solid var(--gold, #C5A880);
                background: rgba(28, 30, 33, .88);
                color: var(--gold, #C5A880);
                cursor: pointer;
                display: grid;
                place-items: center;
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                box-shadow: 0 6px 18px rgba(0, 0, 0, .4);
                transition: transform .25s ease, box-shadow .25s ease, background .25s ease, color .25s ease;
            }
            .em-pwa-fab:hover {
                background: var(--gold, #C5A880);
                color: #1C1E21;
                box-shadow: 0 0 18px rgba(197, 168, 128, .45);
                transform: translateY(-2px);
            }
            .em-pwa-fab:active {
                transform: scale(.94);
            }

            /* بنر التثبيت الفوري عند الدخول */
            .em-pwa-banner {
                position: fixed;
                bottom: 20px;
                right: 20px;
                left: 80px;
                max-width: 430px;
                z-index: 90;
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px 14px;
                border-radius: 14px;
                background: rgba(28, 30, 33, .96);
                border: 1px solid rgba(197, 168, 128, .55);
                box-shadow: 0 14px 36px rgba(0, 0, 0, .55);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                color: var(--text, #F5F5F5);
                font-family: 'Cairo', sans-serif;
                direction: rtl;
                opacity: 0;
                transform: translateY(18px);
                transition: opacity .3s ease, transform .3s ease;
            }
            .em-pwa-banner.show {
                opacity: 1;
                transform: translateY(0);
            }
            .em-pwa-icon {
                width: 46px;
                height: 46px;
                border-radius: 11px;
                object-fit: cover;
                border: 1px solid rgba(197, 168, 128, .4);
                flex-shrink: 0;
            }
            .em-pwa-body {
                flex: 1;
                min-width: 0;
            }
            .em-pwa-title {
                font-size: .94rem;
                font-weight: 700;
                color: var(--silver2, #E2E5E9);
                line-height: 1.3;
            }
            .em-pwa-text {
                font-size: .78rem;
                color: var(--muted, #9BA1A6);
                line-height: 1.45;
                margin-top: 2px;
            }
            .em-pwa-inline-ico {
                width: 15px;
                height: 15px;
                color: var(--gold, #C5A880);
                vertical-align: -3px;
                display: inline-block;
                margin: 0 2px;
            }
            .em-pwa-install {
                padding: 8px 16px;
                border-radius: 999px;
                border: 1px solid var(--gold, #C5A880);
                background: var(--gold, #C5A880);
                color: #1C1E21;
                font-family: inherit;
                font-size: .84rem;
                font-weight: 700;
                cursor: pointer;
                white-space: nowrap;
                transition: background .25s ease, transform .2s ease;
                flex-shrink: 0;
            }
            .em-pwa-install:hover {
                background: var(--gold2, #A88B63);
                border-color: var(--gold2, #A88B63);
            }
            .em-pwa-install:active {
                transform: scale(.96);
            }
            .em-pwa-close {
                width: 28px;
                height: 28px;
                border-radius: 50%;
                border: 1px solid rgba(192, 196, 200, .2);
                background: transparent;
                color: var(--muted, #9BA1A6);
                font-size: 1rem;
                line-height: 1;
                cursor: pointer;
                display: grid;
                place-items: center;
                flex-shrink: 0;
                transition: color .2s ease, border-color .2s ease;
            }
            .em-pwa-close:hover {
                color: var(--silver2, #E2E5E9);
                border-color: rgba(197, 168, 128, .55);
            }

            /* نافذة الإرشادات (iOS أو المتصفحات اللي محتاجة تثبيت من القائمة) */
            .em-pwa-modal-bg {
                position: fixed;
                inset: 0;
                z-index: 120;
                background: rgba(0, 0, 0, .72);
                backdrop-filter: blur(4px);
                -webkit-backdrop-filter: blur(4px);
                display: grid;
                place-items: center;
                padding: 16px;
                direction: rtl;
                font-family: 'Cairo', sans-serif;
            }
            .em-pwa-modal {
                width: 100%;
                max-width: 360px;
                background: var(--bg2, #25282C);
                border: 1px solid rgba(197, 168, 128, .5);
                border-radius: 16px;
                padding: 20px 18px 16px;
                color: var(--text, #F5F5F5);
                box-shadow: 0 20px 50px rgba(0, 0, 0, .6);
                text-align: center;
            }
            .em-pwa-modal img {
                width: 60px;
                height: 60px;
                border-radius: 14px;
                margin: 0 auto 10px;
                border: 1px solid rgba(197, 168, 128, .4);
            }
            .em-pwa-modal h3 {
                font-size: 1.05rem;
                color: var(--silver2, #E2E5E9);
                margin-bottom: 8px;
            }
            .em-pwa-modal p {
                font-size: .88rem;
                color: var(--muted, #9BA1A6);
                line-height: 1.65;
                margin-bottom: 14px;
            }
            .em-pwa-modal strong {
                color: var(--gold, #C5A880);
            }
            .em-pwa-modal .em-pwa-install {
                width: 100%;
                padding: 10px 16px;
            }

            @media (max-width: 520px) {
                .em-pwa-banner {
                    right: 12px;
                    left: 12px;
                    bottom: 132px;
                    max-width: none;
                    padding: 10px 12px;
                    gap: 10px;
                }
                .em-pwa-icon {
                    width: 40px;
                    height: 40px;
                }
                .em-pwa-install {
                    padding: 7px 14px;
                    font-size: .8rem;
                }
            }
        `;
        document.head.appendChild(style);
    };

    const closeModal = () => {
        if (!modalEl) return;
        modalEl.remove();
        modalEl = null;
    };

    const showGuideModal = (kind) => {
        closeModal();
        injectStyles();

        let bodyHtml = '';
        if (kind === 'ios') {
            bodyHtml = `
                <p>
                    اضغط على ${shareIconSvg} <strong>Share</strong> ثم <strong>Add to Home Screen</strong>.
                </p>
            `;
        } else if (location.protocol === 'file:') {
            bodyHtml = `
                <p>
                    لتثبيت التطبيق بنقرة واحدة، يجب فتح الموقع عبر <strong>HTTPS</strong>
                    (بعد رفعه على الاستضافة) أو عبر <strong>localhost</strong> أثناء التجربة،
                    وليس كملف محلي مباشر.
                </p>
            `;
        } else {
            bodyHtml = `
                <p>
                    لتثبيت <strong>EM Salon</strong> على جهازك، افتح قائمة المتصفح
                    <strong>⋮</strong> ثم اختر <strong>تثبيت التطبيق</strong> أو
                    <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </p>
            `;
        }

        const bg = document.createElement('div');
        bg.className = 'em-pwa-modal-bg';
        bg.setAttribute('role', 'dialog');
        bg.setAttribute('aria-modal', 'true');
        bg.innerHTML = `
            <div class="em-pwa-modal">
                <img src="assets/icon-192.png" alt="EM Salon">
                <h3>تثبيت تطبيق EM Salon</h3>
                ${bodyHtml}
                <button class="em-pwa-install" type="button">حسنًا</button>
            </div>
        `;
        bg.addEventListener('click', e => {
            if (e.target === bg) closeModal();
        });
        bg.querySelector('button').addEventListener('click', closeModal);
        document.body.appendChild(bg);
        modalEl = bg;
    };

    const removeBanner = () => {
        if (!bannerEl) return;
        const el = bannerEl;
        bannerEl = null;
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
    };

    const hideAllUI = () => {
        removeBanner();
        closeModal();
        if (fabEl) {
            fabEl.remove();
            fabEl = null;
        }
    };

    const triggerInstall = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            try {
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') hideAllUI();
            } catch {
                // ignore prompt errors
            } finally {
                deferredPrompt = null;
            }
            return;
        }

        if (isIOS() && isSafari()) {
            showGuideModal('ios');
        } else {
            showGuideModal('manual');
        }
    };

    const createFab = () => {
        if (isStandalone() || fabEl) return;
        injectStyles();

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'em-pwa-fab';
        btn.setAttribute('aria-label', 'تثبيت تطبيق EM Salon');
        btn.setAttribute('title', 'تثبيت التطبيق');
        btn.innerHTML = downloadIconSvg;
        btn.addEventListener('click', triggerInstall);

        document.body.appendChild(btn);
        fabEl = btn;
    };

    const createBanner = () => {
        if (isStandalone() || isDismissed() || bannerEl) return;
        injectStyles();

        const isIosSafari = isIOS() && isSafari();
        const el = document.createElement('div');
        el.className = 'em-pwa-banner';
        el.setAttribute('role', 'region');
        el.setAttribute('aria-label', 'تثبيت تطبيق EM Salon');

        el.innerHTML = `
            <img class="em-pwa-icon" src="assets/icon-192.png" alt="EM Salon">
            <div class="em-pwa-body">
                <div class="em-pwa-title">نزّل تطبيق EM Salon</div>
                <div class="em-pwa-text">${
                    isIosSafari
                        ? `اضغط على ${shareIconSvg} Share ثم Add to Home Screen`
                        : 'وصول سريع للحجز والعروض من شاشتك الرئيسية.'
                }</div>
            </div>
            ${isIosSafari
                ? '<button class="em-pwa-install" type="button">الطريقة</button>'
                : '<button class="em-pwa-install" type="button">تثبيت الآن</button>'
            }
            <button class="em-pwa-close" type="button" aria-label="إغلاق">×</button>
        `;

        el.querySelector('.em-pwa-install').addEventListener('click', triggerInstall);
        el.querySelector('.em-pwa-close').addEventListener('click', () => {
            setDismissed();
            removeBanner();
        });

        document.body.appendChild(el);
        bannerEl = el;
        requestAnimationFrame(() => el.classList.add('show'));
    };

    const init = () => {
        // Register Service Worker safely on page load
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        });
    }

    if (isStandalone()) return;
        createFab();
        createBanner();
    };

    // Android / Chromium native install prompt
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        deferredPrompt = event;
        if (!isStandalone()) {
            createFab();
            if (!isDismissed()) createBanner();
        }
    });

    // Hide everything once installed
    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideAllUI();
    });

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    if (standaloneMq.addEventListener) {
        standaloneMq.addEventListener('change', e => {
            if (e.matches) hideAllUI();
        });
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeModal();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
