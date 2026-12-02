// Shared behaviour for every page. Loaded with `defer`, so it runs after the
// page (and any page-specific scripts) have been parsed.

// Mobile menu: the hamburger checkbox opens the overlay; tapping a link or × closes it.
const hamburger = document.getElementById('hamburger');
const menu = document.querySelector('.menu');

function setMenu(open) {
  hamburger.checked = open;
  menu.style.display = open ? 'flex' : 'none';
}

hamburger.addEventListener('change', () => setMenu(hamburger.checked));
menu.addEventListener('click', (event) => {
  if (event.target.closest('a, .close')) setMenu(false);
});

// Fade sections in as they scroll into view. Pages opt out with <body data-no-fade>.
if (!document.body.hasAttribute('data-no-fade')) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove('fade-in-up-initial');
        entry.target.classList.add('fade-in-up');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.1, rootMargin: '0px 0px -100px 0px' },
  );
  document.querySelectorAll('section').forEach((section) => observer.observe(section));
}
