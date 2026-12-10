{{--
    Guest feature discovery (marketing soft-sell).
    Only rendered for anonymous visitors. Skippable; state in localStorage.
--}}
@guest('account')
    <div class="whats-new-banner" id="whatsNewBanner" hidden role="region" aria-label="What's new on AirToShare">
        <div class="whats-new-banner-inner">
            <div class="whats-new-banner-copy">
                <span class="whats-new-banner-badge">
                    <i class="fas fa-star" aria-hidden="true"></i>
                    What’s new
                </span>
                <p class="whats-new-banner-text">
                    Free accounts unlock <strong>link analytics</strong>, <strong>revoke &amp; download limits</strong>,
                    <strong>file requests</strong>, <strong>custom branding</strong>, and higher limits —
                    while guest sharing still works as usual.
                </p>
            </div>
            <div class="whats-new-banner-actions">
                <a href="{{ route('auth.register') }}" class="modern-btn whats-new-primary">
                    <i class="fas fa-user-plus" aria-hidden="true"></i>
                    Free account
                </a>
                <a href="{{ route('blog.index') }}" class="modern-btn secondary whats-new-secondary">
                    See updates
                </a>
                <button type="button" class="whats-new-dismiss" id="whatsNewDismiss" aria-label="Dismiss what’s new">
                    <i class="fas fa-times" aria-hidden="true"></i>
                </button>
            </div>
        </div>
    </div>

    <div class="level-up-overlay" id="levelUpOverlay" hidden>
        <div class="level-up-card" role="dialog" aria-modal="true" aria-labelledby="levelUpTitle">
            <button type="button" class="level-up-close" id="levelUpClose" aria-label="Close">
                <i class="fas fa-times" aria-hidden="true"></i>
            </button>
            <div class="level-up-icon" aria-hidden="true">
                <i class="fas fa-rocket"></i>
            </div>
            <p class="level-up-title" id="levelUpTitle">Share ready — go further?</p>
            <p class="level-up-text">
                You can keep sharing as a guest. A free account adds power tools for the same workflow:
            </p>
            <ul class="level-up-list">
                <li><i class="fas fa-chart-line" aria-hidden="true"></i> See who viewed &amp; downloaded</li>
                <li><i class="fas fa-ban" aria-hidden="true"></i> Revoke links or burn after one download</li>
                <li><i class="fas fa-inbox" aria-hidden="true"></i> Collect files from clients (file requests)</li>
                <li><i class="fas fa-palette" aria-hidden="true"></i> Brand your public &amp; collect pages</li>
                <li><i class="fas fa-gauge-high" aria-hidden="true"></i> Higher limits (500 files · 10 GB · 30-day expiry)</li>
            </ul>
            <div class="level-up-actions">
                <a href="{{ route('auth.register') }}" class="modern-btn">
                    <i class="fas fa-user-plus" aria-hidden="true"></i>
                    Create free account
                </a>
                <button type="button" class="modern-btn secondary" id="levelUpLater">
                    Not now
                </button>
            </div>
            <p class="level-up-footnote">No credit card · Guest sharing stays free</p>
        </div>
    </div>

    <div class="limit-upsell" id="limitUpsell" hidden role="status">
        <div class="limit-upsell-inner">
            <i class="fas fa-gauge-high" aria-hidden="true"></i>
            <div class="limit-upsell-copy">
                <strong id="limitUpsellTitle">Guest limit reached</strong>
                <span id="limitUpsellText">Free accounts get 500 active files, 10 GB storage, and 30-day expiry.</span>
            </div>
            <a href="{{ route('auth.register') }}" class="modern-btn limit-upsell-cta">
                Unlock free
            </a>
            <button type="button" class="limit-upsell-dismiss" id="limitUpsellDismiss" aria-label="Dismiss">
                <i class="fas fa-times" aria-hidden="true"></i>
            </button>
        </div>
    </div>

    <script src="{{ \App\Support\Asset::url('assets/js/guest-discovery.min.js') }}" defer></script>
@endguest
