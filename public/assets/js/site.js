// Site-wide behaviour shared by every page that uses layouts/app.blade.php:
// mobile nav, toasts, the analytics helper, the PWA install banner and the
// service worker. It used to be inline in the layout, which put ~10 KB of
// script into every page's HTML; as a file it is cached once.
//
// Loaded with `defer` right after jQuery, so it runs after the document is
// parsed and before DOMContentLoaded, ahead of the other deferred scripts.
(function () {
    'use strict';

    if (window.jQuery) {
        jQuery.ajaxSetup({
            xhrFields: { withCredentials: true },
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
    }

    // Analytics helper: gtag is only loaded in production.
    window.safeGtag = function () {
        if (typeof gtag === 'function') {
            gtag.apply(null, arguments);
        } else {
            console.log.apply(console, ['[Analytics-Dev]'].concat(Array.prototype.slice.call(arguments)));
        }
    };

    // Toast notifications
    window.showToast = function (type, title, message, duration) {
        if (duration === undefined) duration = 4000;

        if ($('.toast-container').length === 0) {
            $('body').append('<div class="toast-container"></div>');
        }

        var iconMap = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            info: 'fas fa-info-circle',
            warning: 'fas fa-exclamation-triangle'
        };

        var toast = $(`
            <div class="toast ${type}">
                <div class="toast-icon">
                    <i class="${iconMap[type] || iconMap.info}"></i>
                </div>
                <div class="toast-content">
                    <div class="toast-title">${title}</div>
                    <div class="toast-message">${message}</div>
                </div>
                <button class="toast-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `);

        $('.toast-container').append(toast);

        setTimeout(function () { toast.addClass('show'); }, 100);

        setTimeout(function () {
            toast.removeClass('show');
            setTimeout(function () { toast.remove(); }, 300);
        }, duration);

        toast.find('.toast-close').click(function () {
            toast.removeClass('show');
            setTimeout(function () { toast.remove(); }, 300);
        });
    };

    // Mobile navigation
    var burger = document.querySelector('.navbar-burger');
    var menu = document.getElementById('siteNavMenu');

    function setNavOpen(open) {
        if (!burger || !menu) return;
        menu.classList.toggle('is-active', open);
        burger.classList.toggle('is-active', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('nav-open', open);
    }

    if (burger && menu) {
        burger.addEventListener('click', function () {
            setNavOpen(!menu.classList.contains('is-active'));
        });

        menu.querySelectorAll('.navbar-pill, .navbar-auth-btn').forEach(function (link) {
            link.addEventListener('click', function () { setNavOpen(false); });
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                setNavOpen(false);
            }
        });

        document.addEventListener('click', function (event) {
            if (!menu.classList.contains('is-active')) return;
            if (menu.contains(event.target) || burger.contains(event.target)) return;
            setNavOpen(false);
        });
    }

    // PWA install prompt
    var deferredPrompt = null;
    var pwaInstallBanner = document.getElementById('pwaInstallBanner');
    var pwaInstallBtn = document.getElementById('pwaInstallBtn');
    var pwaDismissBtn = document.getElementById('pwaDismissBtn');

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;

        if (pwaInstallBanner && !localStorage.getItem('pwaInstallDismissed')) {
            pwaInstallBanner.classList.add('show');
        }
    });

    if (pwaInstallBtn) {
        pwaInstallBtn.addEventListener('click', function () {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then(function (choice) {
                if (choice.outcome === 'accepted') {
                    window.showToast('success', 'Installed!', 'AirToShare added to your home screen');
                }
                deferredPrompt = null;
                if (pwaInstallBanner) pwaInstallBanner.classList.remove('show');
            });
        });
    }

    if (pwaDismissBtn) {
        pwaDismissBtn.addEventListener('click', function () {
            localStorage.setItem('pwaInstallDismissed', 'true');
            if (pwaInstallBanner) pwaInstallBanner.classList.remove('show');
        });
    }

    // Service worker
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('/sw.js').catch(function (err) {
                console.log('ServiceWorker registration failed: ', err);
            });
        });
    }
})();
