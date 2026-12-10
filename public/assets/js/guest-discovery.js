// Guest feature discovery: "What's new" banner, level-up card and limit upsell.
// Only loaded for anonymous visitors (see partials/guest-discovery.blade.php).
(function () {
    var WHAT_NEW_KEY = 'airtoshare_whats_new_v2026_10_saas';
    var LEVEL_UP_KEY = 'airtoshare_level_up_dismissed_v1';
    var LEVEL_UP_COOLDOWN_KEY = 'airtoshare_level_up_last_shown';
    var LEVEL_UP_COOLDOWN_MS = 48 * 60 * 60 * 1000; // 48h between auto shows

    function lsGet(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function lsSet(key, val) {
        try { localStorage.setItem(key, val); } catch (e) { /* ignore */ }
    }

    // —— What’s new banner ——
    var banner = document.getElementById('whatsNewBanner');
    var dismissBtn = document.getElementById('whatsNewDismiss');
    if (banner && !lsGet(WHAT_NEW_KEY)) {
        banner.hidden = false;
    }
    if (dismissBtn) {
        dismissBtn.addEventListener('click', function () {
            lsSet(WHAT_NEW_KEY, '1');
            if (banner) banner.hidden = true;
        });
    }

    // —— Level-up card ——
    var overlay = document.getElementById('levelUpOverlay');
    var closeBtn = document.getElementById('levelUpClose');
    var laterBtn = document.getElementById('levelUpLater');

    function hideLevelUp() {
        if (!overlay) return;
        overlay.hidden = true;
        document.body.classList.remove('level-up-open');
    }

    function dismissLevelUpForever() {
        lsSet(LEVEL_UP_KEY, '1');
        hideLevelUp();
    }

    function showLevelUp(force) {
        if (!overlay) return;
        if (!force && lsGet(LEVEL_UP_KEY)) return;
        if (!force) {
            var last = parseInt(lsGet(LEVEL_UP_COOLDOWN_KEY) || '0', 10);
            if (last && (Date.now() - last) < LEVEL_UP_COOLDOWN_MS) return;
        }
        overlay.hidden = false;
        document.body.classList.add('level-up-open');
        lsSet(LEVEL_UP_COOLDOWN_KEY, String(Date.now()));
    }

    if (closeBtn) closeBtn.addEventListener('click', dismissLevelUpForever);
    if (laterBtn) laterBtn.addEventListener('click', dismissLevelUpForever);
    if (overlay) {
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) hideLevelUp();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !overlay.hidden) hideLevelUp();
        });
    }

    // —— Limit upsell strip ——
    var limitBox = document.getElementById('limitUpsell');
    var limitDismiss = document.getElementById('limitUpsellDismiss');
    var limitTitle = document.getElementById('limitUpsellTitle');
    var limitText = document.getElementById('limitUpsellText');

    function showLimitUpsell(title, text) {
        if (!limitBox) return;
        if (limitTitle && title) limitTitle.textContent = title;
        if (limitText && text) limitText.textContent = text;
        limitBox.hidden = false;
    }

    if (limitDismiss) {
        limitDismiss.addEventListener('click', function () {
            if (limitBox) limitBox.hidden = true;
        });
    }

    function looksLikeLimitError(message) {
        if (!message) return false;
        var m = String(message).toLowerCase();
        return m.indexOf('limit') !== -1
            || m.indexOf('maximum file') !== -1
            || m.indexOf('storage') !== -1
            || m.indexOf('too many') !== -1;
    }

    // Public API for home page / upload managers
    window.__airtoshareGuestDiscovery = {
        showLevelUp: showLevelUp,
        showLimitUpsell: showLimitUpsell,
        looksLikeLimitError: looksLikeLimitError,
        maybeLevelUpAfterSuccess: function () {
            showLevelUp(false);
        },
        maybeLimitFromError: function (message) {
            if (!looksLikeLimitError(message)) return;
            showLimitUpsell(
                'Guest limit reached',
                'Free accounts get 500 active files, 10 GB storage, and up to 30-day expiry.'
            );
        }
    };
})();
