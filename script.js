const menu = document.querySelector('.mobile-nav');
menu?.addEventListener('click', (event) => {
  if (event.target.closest('a')) menu.open = false;
});
menu?.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});
document.addEventListener('click', (event) => {
  if (menu?.open && !menu.contains(event.target)) menu.open = false;
});

const updateActiveLink = () => {
  const hash = location.hash || '#top';
  const active = hash === '#quote' ? '#contact' : hash;
  const normalizePath = (path) => path.replace(/\/index\.html$/i, '').replace(/\/+$/, '') || '/';
  const currentPath = normalizePath(location.pathname);
  document.querySelectorAll('.desktop-nav a, .mobile-nav a').forEach((link) => {
    const linkUrl = new URL(link.href, location.href);
    const linkPath = normalizePath(linkUrl.pathname);
    if (!linkUrl.hash && linkPath === currentPath) link.setAttribute('aria-current', 'page');
    else if (linkUrl.hash === active && linkPath === currentPath) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
};
window.addEventListener('hashchange', updateActiveLink);
updateActiveLink();

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const backToTop = document.querySelector('.back-to-top');
const footerLegalRow = document.querySelector('.footer-bottom');
if (backToTop) {
  let backToTopFrame = 0;
  let previousBackToTopInset = '';
  const updateBackToTop = () => {
    backToTopFrame = 0;
    const visible = window.scrollY > window.innerHeight;
    backToTop.hidden = !visible;
    backToTop.tabIndex = visible ? 0 : -1;

    let nextInset = '';
    if (visible && footerLegalRow && window.matchMedia('(max-width: 767px)').matches) {
      const legalBounds = footerLegalRow.getBoundingClientRect();
      if (legalBounds.top < window.innerHeight && legalBounds.bottom > 0) {
        const defaultOffset = Number.parseFloat(getComputedStyle(backToTop).insetBlockEnd) || 16;
        const legalClearance = window.innerHeight - legalBounds.top + 12;
        nextInset = `${Math.max(defaultOffset, legalClearance)}px`;
      }
    }

    if (nextInset !== previousBackToTopInset) {
      backToTop.style.insetBlockEnd = nextInset;
      previousBackToTopInset = nextInset;
    }
  };
  const scheduleBackToTopUpdate = () => {
    if (!backToTopFrame) backToTopFrame = window.requestAnimationFrame(updateBackToTop);
  };

  backToTop.addEventListener('click', () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  window.addEventListener('scroll', scheduleBackToTopUpdate, { passive: true });
  window.addEventListener('resize', scheduleBackToTopUpdate, { passive: true });
  updateBackToTop();
}

const enquiryResult = document.querySelector('[data-enquiry-result]');
if (enquiryResult) {
  const heading = enquiryResult.querySelector('#enquiry-heading');
  const copy = enquiryResult.querySelector('#enquiry-copy');
  let submitted = false;
  try {
    submitted = sessionStorage.getItem('wrack-enquiry-submitted') === 'true';
    sessionStorage.removeItem('wrack-enquiry-submitted');
  } catch {
    // The confirmation page remains useful when storage is unavailable.
  }
  if (submitted) {
    heading.textContent = 'Thanks for getting in touch.';
    copy.textContent = 'Your enquiry has been received. We’ll follow up using the contact details you shared.';
  } else {
    heading.textContent = 'Enquiry status';
    copy.textContent = 'This page appears after a quote form submission. To start a new enquiry, use the form on our website or contact us directly.';
  }
}

const form = document.querySelector('form.quote-form');
if (form) {
  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const email = form.elements.namedItem('email');
  const service = form.querySelector('#project-type');
  const referralSource = form.querySelector('#referral-source');
  const referralDetailField = form.querySelector('#referral-detail-field');
  const referralDetail = form.querySelector('#referral-detail');
  const whatsappEnquiryLinks = [...document.querySelectorAll('[data-whatsapp-enquiry]')];
  const whatsappCta = form.querySelector('.whatsapp-cta');
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.form-status');
  const statusMessage = status.querySelector('[data-form-message]');
  const fallback = status.querySelector('[data-form-fallback]');
  const buttonLabel = submit.firstChild;
  let pending = false;

  function updateWhatsAppEnquiryLinks() {
    const selectedService = service.value;
    const hour = new Date().getHours();
    const greeting = hour >= 5 && hour < 12
      ? 'Good morning'
      : hour >= 12 && hour < 17
        ? 'Good afternoon'
        : hour >= 17 && hour < 22
          ? 'Good evening'
          : 'Hello';
    const enquiryMessage = selectedService === 'Help me choose'
      ? `${greeting}, Wrack Projects. I would appreciate your guidance in choosing a suitable service for my project. Please let me know what information you need from me. Thank you.`
      : selectedService
        ? `${greeting}, Wrack Projects. I would like to request a quotation for ${selectedService}. Please let me know what information you need to prepare it. Thank you.`
        : `${greeting}, Wrack Projects. I would like to enquire about your installation services. Please let me know how you can assist. Thank you.`;
    const referralDetailValue = referralDetail.value.trim();
    const referralAnswer = referralSource.value === 'Other' && referralDetailValue
      ? `Other (${referralDetailValue})`
      : referralSource.value;
    const message = referralAnswer
      ? `${enquiryMessage}\n\nWhere did you hear about us? ${referralAnswer}`
      : enquiryMessage;
    const href = `https://wa.me/263715307222?text=${encodeURIComponent(message)}`;
    whatsappEnquiryLinks.forEach((link) => link.setAttribute('href', href));
  }
  const requestedService = new URLSearchParams(window.location.search).get('service');
  if (requestedService && [...service.options].some((option) => option.value === requestedService)) {
    service.value = requestedService;
  }
  updateWhatsAppEnquiryLinks();
  service.addEventListener('change', updateWhatsAppEnquiryLinks);

  function updateReferralDetailVisibility() {
    const showReferralDetail = referralSource.value === 'Other';
    referralDetailField.hidden = !showReferralDetail;
    referralDetail.disabled = !showReferralDetail;
    if (!showReferralDetail) referralDetail.value = '';
  }

  referralSource.addEventListener('change', () => {
    updateReferralDetailVisibility();
    showError(referralSource, '');
    updateWhatsAppEnquiryLinks();
  });
  referralDetail.addEventListener('input', updateWhatsAppEnquiryLinks);
  form.addEventListener('reset', () => {
    referralDetailField.hidden = true;
    referralDetail.disabled = true;
    referralDetail.value = '';
    showError(referralSource, '');
    window.setTimeout(updateWhatsAppEnquiryLinks, 0);
  });

  function showError(field, message) {
    field.toggleAttribute('aria-invalid', Boolean(message));
    if (message) field.setAttribute('aria-invalid', 'true');
    document.getElementById(field.id + '-error').textContent = message;
  }

  function report(message, isError = false) {
    status.toggleAttribute('data-error', isError);
    statusMessage.textContent = message;
    fallback.hidden = !isError;
  }

  whatsappEnquiryLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      updateWhatsAppEnquiryLinks();
      const missingService = link === whatsappCta && !service.value;
      if (!missingService) return;

      event.preventDefault();
      showError(service, 'Select a service or choose “Help me choose”.');
      report('Choose a service first; it will be included in your WhatsApp message.');
      service.focus();
    });
  });

  function validate() {
    const number = phone.value.trim();
    const digits = number.replace(/\D/g, '');
    const phoneValid = /^\+?[\d\s().-]+$/.test(number) && digits.length >= 7 && digits.length <= 15;
    const emailValid = email.value !== '' && email.validity.valid;
    const errors = new Map([
      [name, name.value.trim() ? '' : 'Enter your full name.'],
      [phone, number && !phoneValid ? 'Enter a valid telephone number, including the area or country code where applicable.' : ''],
      [email, email.value && !emailValid ? 'Enter a valid email address.' : ''],
      [service, service.value ? '' : 'Select a service or choose “Help me choose”.']
    ]);
    if (!number && !email.value) errors.set(phone, 'Enter a telephone number or an email address.');
    for (const [field, message] of errors) showError(field, message);
    return [...errors].find(([, message]) => message)?.[0];
  }

  form.noValidate = true;
  email.required = false;

  form.addEventListener('input', (event) => {
    const field = event.target;
    if ([name, phone, email, service, referralSource].includes(field)) showError(field, '');
    if (field === email && email.value && email.validity.valid) showError(phone, '');
    if (!pending && !status.hasAttribute('data-error')) report('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending) return;
    const invalidField = validate();
    if (invalidField) {
      report('Check the highlighted fields and try again.', true);
      invalidField.focus();
      return;
    }
    const accessKey = form.elements.namedItem('access_key')?.value.trim();
    if (!accessKey || accessKey === 'YOUR_ACCESS_KEY_HERE') {
      report('The enquiry form is not configured yet. Please call or email us directly.', true);
      return;
    }
    pending = true;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    buttonLabel.textContent = 'Sending quotation request ';
    report('Sending your quotation request…');
    try {
      const payload = Object.fromEntries(new FormData(form));
      const referralValue = referralSource.value;
      const referralDetailValue = referralDetail.value.trim();
      delete payload['Please specify'];
      if (!referralValue) {
        delete payload['Where did you hear about us?'];
      } else if (referralValue === 'Other' && referralDetailValue) {
        payload['Where did you hear about us?'] = `Other (${referralDetailValue})`;
      }
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000)
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        throw new Error('Submission rejected');
      }
      try {
        sessionStorage.setItem('wrack-enquiry-submitted', 'true');
      } catch {
        // Continue to the confirmation page if storage is unavailable.
      }
      location.assign('/thank-you.html');
    } catch {
      report('We could not confirm receipt. Your details are still here. Try again or contact us by phone or email.', true);
    } finally {
      pending = false;
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      buttonLabel.textContent = 'Send quotation request ';
    }
  });
}

const brandShowcase = document.querySelector('#equipment-brands');
if (brandShowcase) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const brandRows = [...brandShowcase.querySelectorAll('.brand-row')];
  let motionObserver;
  let resizeObserver;
  let resizeQueued = false;

  function removeBrandCopies() {
    brandRows.forEach((row) => {
      row.querySelectorAll('[data-brand-copy]').forEach((copy) => copy.remove());
      row.removeAttribute('data-measuring');
    });
    brandShowcase.removeAttribute('data-enhanced');
  }

  async function prepareBrandRows() {
    if (reducedMotion.matches) {
      removeBrandCopies();
      return;
    }

    const images = brandRows.flatMap((row) => [...row.querySelectorAll('[data-brand-sequence] img')]);
    await Promise.all(images.map((image) => image.decode().catch(() => {})));

    if (reducedMotion.matches) {
      removeBrandCopies();
      return;
    }

    brandRows.forEach((row) => {
      const viewport = row.querySelector('.brand-marquee');
      const track = row.querySelector('.brand-marquee__track');
      const sequence = row.querySelector('[data-brand-sequence]');
      row.querySelectorAll('[data-brand-copy]').forEach((copy) => copy.remove());
      row.dataset.measuring = 'true';

      const sequenceWidth = sequence.getBoundingClientRect().width;
      const viewportWidth = viewport.getBoundingClientRect().width;
      if (!sequenceWidth || !viewportWidth) {
        row.removeAttribute('data-measuring');
        return;
      }

      const copyCount = Math.max(1, Math.ceil(viewportWidth / sequenceWidth));
      for (let index = 0; index < copyCount; index += 1) {
        const copy = sequence.cloneNode(true);
        copy.removeAttribute('data-brand-sequence');
        copy.dataset.brandCopy = '';
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('img').forEach((image) => {
          image.alt = '';
          image.setAttribute('aria-hidden', 'true');
        });
        track.append(copy);
      }

      track.style.setProperty('--brand-sequence-shift', `-${sequenceWidth}px`);
      track.style.setProperty('--brand-marquee-duration', `${Math.max(32, sequenceWidth / 30)}s`);
      row.removeAttribute('data-measuring');
    });

    brandShowcase.dataset.enhanced = 'true';
  }

  function queueBrandLayout() {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(() => {
      resizeQueued = false;
      prepareBrandRows();
    });
  }

  document.addEventListener('visibilitychange', () => {
    brandShowcase.dataset.documentHidden = String(document.hidden);
  });

  if ('IntersectionObserver' in window) {
    motionObserver = new IntersectionObserver(([entry]) => {
      brandShowcase.dataset.offscreen = String(!entry.isIntersecting);
    }, { rootMargin: '120px 0px' });
    motionObserver.observe(brandShowcase);
  }

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(queueBrandLayout);
    brandRows.forEach((row) => resizeObserver.observe(row.querySelector('.brand-marquee')));
  } else {
    window.addEventListener('resize', queueBrandLayout, { passive: true });
  }

  reducedMotion.addEventListener('change', queueBrandLayout);
  prepareBrandRows();
}
