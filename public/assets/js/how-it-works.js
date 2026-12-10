// How it works: section nav with smooth scroll and scroll-spy.
(function () {
    'use strict';

    var navLinks = document.querySelectorAll('.hiw-page-nav-link');
    var sections = [];

    navLinks.forEach(function (link) {
        var id = (link.getAttribute('href') || '').replace('#', '');
        if (id) {
            var el = document.getElementById(id);
            if (el) sections.push({ id: id, el: el });
        }

        link.addEventListener('click', function (event) {
            var targetId = (link.getAttribute('href') || '').replace('#', '');
            var target = targetId ? document.getElementById(targetId) : null;
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            navLinks.forEach(function (l) { l.classList.remove('is-active'); });
            link.classList.add('is-active');
        });
    });

    if (!sections.length || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            navLinks.forEach(function (link) {
                link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
            });
        });
    }, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (s) { observer.observe(s.el); });
})();
