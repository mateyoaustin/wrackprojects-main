const menu = document.querySelector('.mobile-nav');
const toggle = menu.querySelector('summary');
const closeMenu = () => { menu.open = false; };

menu.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    closeMenu();
    toggle.focus();
  }
});
function closeOutside(event) {
  if (menu.open && !menu.contains(event.target)) closeMenu();
}
document.addEventListener('click', closeOutside);
document.addEventListener('focusin', closeOutside);
// Text enlargement can switch the navigation through a container query.
if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    if (menu.open && !menu.getClientRects().length) closeMenu();
  }).observe(menu);
} else {
  window.matchMedia('(min-width: 62rem)').addEventListener('change', closeMenu);
}

document.getElementById('year').textContent = new Date().getFullYear();

const backToTop = document.querySelector('.back-to-top');
if (backToTop) {
  backToTop.classList.add('is-floating');
  const actions = [...document.querySelectorAll(
    '.section-heading > :is(a, button), .form-actions, .faq-list summary, .load-planner summary'
  )];
  function updateBackToTop() {
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    let visible = distance > 0 && window.scrollY > Math.min(320, distance / 2);
    const focused = document.activeElement;
    const checkFocus = focused !== backToTop && focused?.matches('a, button, input, select, textarea, summary');
    if (visible && (actions.length || checkFocus)) {
      const arrow = backToTop.getBoundingClientRect();
      const overlaps = action => {
        const box = action.getBoundingClientRect();
        return box.right > arrow.left && box.left < arrow.right &&
          box.bottom > arrow.top && box.top < arrow.bottom;
      };
      visible = !(checkFocus && overlaps(focused)) && !actions.some(overlaps);
    }
    backToTop.toggleAttribute('data-visible', visible);
  }
  window.addEventListener('pageshow', updateBackToTop);
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  window.addEventListener('resize', updateBackToTop);
  document.addEventListener('focusin', updateBackToTop);
  updateBackToTop();
}

if (document.querySelector('[data-enquiry-result]')) {
  try {
    if (sessionStorage.getItem('wrack-enquiry-submitted') === 'true') {
      document.getElementById('enquiry-heading').textContent = 'Thank you';
      document.getElementById('enquiry-copy').textContent =
        'Your quotation request has been sent. We’ll follow up using the contact details you provided.';
      sessionStorage.removeItem('wrack-enquiry-submitted');
    }
  } catch {
    // The default message also works without browser storage.
  }
}

// Keep a local fallback if the remote solar photo is unavailable.
const cover = document.querySelector('.hero img');
if (cover) {
  function useLocalCover() {
    cover.srcset = 'assets/photos/rooftop-pv-720.webp 720w, assets/photos/rooftop-pv-1440.webp 1440w, assets/photos/rooftop-pv-1920.webp 1920w';
    cover.src = 'assets/photos/rooftop-pv-1440.webp';
  }
  if (cover.complete && !cover.naturalWidth) useLocalCover();
  else cover.addEventListener('error', useLocalCover, { once: true });
}

const brands = document.querySelector('.brand-showcase');
if (brands) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = brands.querySelector('button');
  const list = brands.querySelector('[data-brand-sequence]');
  const track = list.parentElement;

  function fillTrack() {
    // Leave a full sequence beyond the right edge, even on ultrawide screens.
    const width = list.offsetWidth;
    const count = motion.matches || !width ? 1 : Math.ceil(brands.clientWidth / width) + 1;
    if (track.childElementCount === count) return;
    while (track.childElementCount > count) track.lastElementChild.remove();
    while (track.childElementCount < count) {
      const copy = list.cloneNode(true);
      copy.removeAttribute('data-brand-sequence');
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    }
    track.style.setProperty('--sequence-count', count);
  }

  function setMotion() {
    button.hidden = motion.matches;
    brands.toggleAttribute('data-moving', !motion.matches);
    fillTrack();
  }

  button.addEventListener('click', () => {
    const paused = brands.toggleAttribute('data-paused');
    button.setAttribute('aria-label', paused ? 'Resume logo scrolling' : 'Pause logo scrolling');
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      brands.toggleAttribute('data-offscreen', !entry.isIntersecting);
      if (entry.isIntersecting) {
        // The second copy starts outside the lazy-loading window on phones.
        for (const logo of brands.querySelectorAll('img[loading="lazy"]')) logo.loading = 'eager';
      }
    }, { rootMargin: '160px' }).observe(brands);
  }
  motion.addEventListener('change', setMotion);
  setMotion();
  if ('ResizeObserver' in window) new ResizeObserver(fillTrack).observe(brands);
}

const viewer = document.querySelector('.viewer');
if (viewer?.showModal) {
  const photos = [...document.querySelectorAll('.open-photo')];
  const frame = viewer.querySelector('.viewer-frame');
  const caption = viewer.querySelector('p');
  let current = 0;

  function display(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    const image = photo.querySelector('img').cloneNode();
    image.loading = 'eager';
    frame.replaceChildren(image);
    caption.textContent = (current + 1) + ' of ' + photos.length + ' — ' +
      photo.nextElementSibling.querySelector('h2').textContent;
    // Keep the preview visible while the original file loads.
    const original = new Image();
    original.alt = image.alt;
    original.addEventListener('load', () => image.replaceWith(original));
    original.src = photo.href;
  }

  photos.forEach((photo, index) => {
    photo.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      display(index);
      viewer.showModal();
    });
  });
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.querySelector('[data-prev]').addEventListener('click', () => display(current - 1));
  viewer.querySelector('[data-next]').addEventListener('click', () => display(current + 1));
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') display(current - 1);
    if (event.key === 'ArrowRight') display(current + 1);
  });
}
