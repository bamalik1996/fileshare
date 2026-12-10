// Blog index: category filters and search.
(function () {
    'use strict';

    var cards = document.querySelectorAll('.blog-page-card');
    var filters = document.querySelectorAll('.blog-page-filter');
    var searchInput = document.getElementById('blogSearchInput');
    var meta = document.getElementById('blogResultsMeta');
    var empty = document.getElementById('blogEmpty');
    var activeCategory = 'all';

    function countByCategory() {
        var counts = { all: cards.length };
        cards.forEach(function (card) {
            var cat = card.getAttribute('data-category') || '';
            counts[cat] = (counts[cat] || 0) + 1;
        });
        document.querySelectorAll('.blog-page-filter-count').forEach(function (el) {
            var key = el.getAttribute('data-count-for');
            el.textContent = counts[key] !== undefined ? counts[key] : 0;
        });
    }

    function applyFilters() {
        var query = (searchInput && searchInput.value || '').trim().toLowerCase();
        var visible = 0;

        cards.forEach(function (card) {
            var cat = card.getAttribute('data-category') || '';
            var haystack = card.getAttribute('data-search') || '';
            var matchesSearch = !query || haystack.indexOf(query) !== -1;
            var matchesCat = activeCategory === 'all' || cat === activeCategory;
            var show = matchesSearch && matchesCat;

            card.classList.toggle('is-hidden', !show);
            card.hidden = !show;
            if (show) visible++;
        });

        if (empty) empty.hidden = visible > 0;
        if (meta) {
            meta.textContent = visible === 1 ? 'Showing 1 article' : 'Showing ' + visible + ' articles';
        }
    }

    countByCategory();

    filters.forEach(function (btn) {
        btn.addEventListener('click', function () {
            activeCategory = btn.getAttribute('data-category') || 'all';
            filters.forEach(function (b) {
                var on = b === btn;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            applyFilters();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
    }

    applyFilters();
})();
