(() => {
  const form = document.querySelector('form.quote-form');
  if (!form || !window.AbortController || !window.fetch || !Object.fromEntries) return;

  const service = form.querySelector('#project-type');
  const siteType = form.querySelector('#site-type');
  const site = form.querySelector('#location');
  const hint = form.querySelector('#requirements-hint');
  const defaultHint = hint.textContent;
  const planner = form.querySelector('.load-planner');
  const watts = form.querySelector('#load-watts');
  const hours = form.querySelector('#load-hours');
  const result = form.querySelector('#load-result');
  const fullName = form.querySelector('#name');
  const phone = form.querySelector('#phone');
  const prefix = form.querySelector('#phone-prefix');
  const email = form.querySelector('#email');
  const preference = form.querySelector('#preference');
  const referral = form.querySelector('#referral-source');
  const detail = form.querySelector('#referral-detail');
  const whatsapp = form.querySelector('[data-whatsapp-enquiry]');
  const submit = form.querySelector('[type="submit"]');
  const buttonLabel = submit.querySelector('[data-submit-label]');
  const status = form.querySelector('.form-status');
  const statusMessage = status.querySelector('[data-form-message]');
  const fallback = status.querySelector('[data-form-fallback]');
  let pending = false;

  const params = new URLSearchParams(location.search);
  const requested = params.get('service');
  if ([...service.options].some(option => option.value === requested)) service.value = requested;
  const requestedSite = params.get('site');
  if (['Home', 'Business'].includes(requestedSite)) siteType.value = requestedSite;

  function updateService() {
    const selected = service.selectedOptions[0];
    hint.textContent = selected?.dataset.hint || defaultHint;
    planner.hidden = !selected?.closest('[data-energy]');
    if (planner.hidden) planner.open = false;

    // Only the selected catalogue item enters the WhatsApp link.
    const subject = service.value && service.value !== 'Help me choose'
      ? 'I would like a quote for ' + selected.textContent + '.'
      : 'Could you help me choose a service for my project?';
    whatsapp.href = 'https://wa.me/263715307222?text=' + encodeURIComponent('Hello Wrack Projects. ' + subject);
  }

  function updateReferral() {
    detail.disabled = referral.value !== 'Other';
    detail.closest('.field').hidden = detail.disabled;
    if (detail.disabled) detail.value = '';
  }

  function estimateEnergy() {
    const power = watts.valueAsNumber;
    const duration = hours.valueAsNumber;
    if (planner.hidden || !planner.open || !watts.validity.valid || !hours.validity.valid
        || !Number.isFinite(power) || !Number.isFinite(duration)) return '';
    const energy = Number((power * duration / 1000).toPrecision(6));
    return power + ' W × ' + duration + ' h = ' + energy + ' kWh per day';
  }

  function updateEstimate() {
    result.value = estimateEnergy();
  }

  planner.addEventListener('input', updateEstimate);
  planner.addEventListener('toggle', updateEstimate);
  service.addEventListener('change', updateService);
  referral.addEventListener('change', updateReferral);

  const countries = Array.from(form.querySelector('#calling-codes').options);
  const townNames = Array.from(form.querySelector('#towns').options, option => option.value);
  const towns = new Set(townNames.map(town => town.toLowerCase()));
  const townList = form.querySelector('#town-options');
  const townField = site.closest('.town-field');
  const header = document.querySelector('.site-header');
  const viewport = window.visualViewport;
  site.removeAttribute('list');
  site.setAttribute('role', 'combobox');
  site.setAttribute('aria-autocomplete', 'list');
  site.setAttribute('aria-controls', townList.id);
  site.setAttribute('aria-expanded', 'false');
  let activeTown = -1;

  function placeTowns() {
    const field = townField.getBoundingClientRect();
    const top = viewport?.offsetTop || 0;
    const bottom = top + (viewport?.height || window.innerHeight);
    const above = field.top - Math.max(top, header.getBoundingClientRect().bottom);
    const below = bottom - field.bottom;
    const useAbove = below < 180 && above > below;
    townList.toggleAttribute('data-above', useAbove);
    townList.style.setProperty('--town-room', Math.max(0, (useAbove ? above : below) - 8) + 'px');
  }

  function closeTowns() {
    activeTown = -1;
    townList.hidden = true;
    site.setAttribute('aria-expanded', 'false');
    site.removeAttribute('aria-activedescendant');
    window.removeEventListener('scroll', placeTowns);
    window.removeEventListener('resize', placeTowns);
    viewport?.removeEventListener('resize', placeTowns);
    viewport?.removeEventListener('scroll', placeTowns);
  }

  function showTowns() {
    closeTowns();
    const query = site.value.trim().toLowerCase();
    const matches = townNames.filter(town => town.toLowerCase().startsWith(query));
    townList.replaceChildren();
    if (!matches.length) return;
    matches.forEach((town, index) => {
      const item = document.createElement('li');
      item.id = 'town-' + index;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      item.textContent = town;
      townList.append(item);
    });
    placeTowns();
    townList.hidden = false;
    townList.scrollTop = 0;
    site.setAttribute('aria-expanded', 'true');
    window.addEventListener('scroll', placeTowns, { passive: true });
    window.addEventListener('resize', placeTowns);
    viewport?.addEventListener('resize', placeTowns);
    viewport?.addEventListener('scroll', placeTowns);
  }

  function selectTown(item) {
    site.value = item.textContent;
    suggestCode();
    closeTowns();
  }

  site.addEventListener('focus', showTowns);
  site.addEventListener('click', () => {
    if (townList.hidden) showTowns();
  });
  site.addEventListener('input', showTowns);
  site.addEventListener('blur', closeTowns);
  form.addEventListener('reset', closeTowns);
  townList.addEventListener('mousedown', event => event.preventDefault());
  townList.addEventListener('click', event => {
    const item = event.target.closest('[role="option"]');
    if (item) selectTown(item);
  });
  site.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (!townList.hidden && (event.key === 'Escape' || event.key === 'Enter')) {
      event.preventDefault();
      if (event.key === 'Enter' && activeTown >= 0) return selectTown(townList.children[activeTown]);
      return closeTowns();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    if (townList.hidden) showTowns();
    if (townList.hidden) return;
    event.preventDefault();
    const items = townList.children;
    items[activeTown]?.setAttribute('aria-selected', 'false');
    activeTown = event.key === 'ArrowDown'
      ? (activeTown + 1) % items.length
      : activeTown <= 0 ? items.length - 1 : activeTown - 1;
    const option = items[activeTown];
    option.setAttribute('aria-selected', 'true');
    site.setAttribute('aria-activedescendant', option.id);
    // Move the suggestion list without scrolling the text input out of view.
    const end = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < townList.scrollTop) townList.scrollTop = option.offsetTop;
    else if (end > townList.scrollTop + townList.clientHeight) townList.scrollTop = end - townList.clientHeight;
  });

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const initialCode = countries.find(option => option.dataset.zones?.split(' ').includes(zone))?.value || '+263';
  let manualCode = false;

  function suggestCode() {
    if (manualCode || phone.value.trim()) return;
    const parts = site.value.toLowerCase().split(',').map(part => part.trim());
    const country = countries.find(option => parts.includes(option.label.toLowerCase()));
    prefix.value = country?.value || (parts.some(part => towns.has(part)) ? '+263' : initialCode);
  }

  const phoneCharacters = /^\+?[\d\s().-]+$/;

  function updatePrefix() {
    const value = phone.value.trim();
    if (!phoneCharacters.test(value)) return;
    const digits = value.replace(/\D/g, '');
    const bareZimbabwe = (!manualCode || prefix.value === '+263') && /^263\d{9}$/.test(digits);
    if (!/^(?:\+|00)/.test(value) && !bareZimbabwe) return;
    const full = '+' + (value.startsWith('00') ? digits.slice(2) : digits);
    const match = countries.find(option => full.startsWith(option.value));
    if (match && full.length > match.value.length && full.length <= 16) {
      prefix.value = match.value;
      phone.value = full.slice(match.value.length);
      manualCode = true;
    }
  }

  function internationalPhone() {
    const value = phone.value.trim();
    if (!value) return '';
    if (!phoneCharacters.test(value)) return null;
    const digits = value.replace(/\D/g, '');
    // An international number can use a calling code outside the suggested list.
    if (/^(\+|00)/.test(value)) {
      const number = value.startsWith('00') ? digits.slice(2) : digits;
      return /^[1-9]\d{7,14}$/.test(number) ? '+' + number : null;
    }
    const code = prefix.value.trim().replace(/^\+/, '');
    if (!/^[1-9]\d{0,2}$/.test(code)) return null;
    const national = code === '39' ? digits : digits.replace(/^0/, '');
    if (national.length < 7 || code.length + national.length > 15 || !/[1-9]/.test(national)) return null;
    return '+' + code + national;
  }

  prefix.addEventListener('focus', () => prefix.select());
  prefix.addEventListener('input', () => { manualCode = true; });
  prefix.addEventListener('change', () => {
    if (/^\d{1,3}$/.test(prefix.value)) prefix.value = '+' + prefix.value;
  });
  site.addEventListener('input', suggestCode);
  phone.addEventListener('change', updatePrefix);

  function refreshFields() {
    suggestCode();
    updateService();
    updateReferral();
    updateEstimate();
  }

  refreshFields();
  window.addEventListener('pageshow', refreshFields);

  function showError(field, message) {
    if (!message) field.removeAttribute('aria-invalid');
    else if (!field.hasAttribute('aria-invalid')) field.setAttribute('aria-invalid', 'true');
    const error = field.closest('.field').querySelector('.field-error');
    if (error.textContent !== message) error.textContent = message;
  }

  function report(message, error = false, showFallback = false) {
    status.toggleAttribute('data-error', error);
    statusMessage.textContent = message;
    fallback.hidden = !showFallback;
  }

  function validate(number) {
    const errors = new Map();
    if (!service.value) errors.set(service, 'Select a service or choose “Help me choose”.');
    const hasLoad = watts.value || hours.value || watts.validity.badInput || hours.validity.badInput;
    if (!planner.hidden && planner.open && hasLoad) {
      if (!watts.value || !watts.validity.valid) errors.set(watts, 'Enter 1 to 10,000,000 watts.');
      if (!hours.value || !hours.validity.valid) errors.set(hours, 'Enter 0.01 to 24 hours.');
    }
    if (!fullName.value.trim()) errors.set(fullName, 'Enter your full name.');
    if (number === null) {
      if (!/^\+?[1-9]\d{0,2}$/.test(prefix.value.trim())) {
        errors.set(prefix, 'Enter a country calling code, such as +263.');
      } else {
        errors.set(phone, 'Check the number and country calling code.');
      }
    } else if (!number && ['Phone', 'WhatsApp'].includes(preference.value)) {
      errors.set(phone, 'Enter a number for your preferred reply.');
    } else if (!number && !email.value && preference.value !== 'Email') {
      errors.set(phone, 'Enter a phone number or email address.');
    }
    if (email.value && !email.validity.valid) errors.set(email, 'Enter a valid email address.');
    if (!email.value && preference.value === 'Email') errors.set(email, 'Enter an email address for your preferred reply.');
    form.querySelectorAll('[aria-invalid]').forEach(field => {
      if (!errors.has(field)) showError(field, '');
    });
    for (const [field, message] of errors) showError(field, message);
    return errors.keys().next().value;
  }

  function clearErrors() {
    form.querySelectorAll('[aria-invalid]').forEach(field => showError(field, ''));
  }

  function refreshErrors(event) {
    if (pending) return;
    // A reply preference can change which fields are required. Keep unrelated errors visible.
    if (form.querySelector('[aria-invalid]') && validate(internationalPhone())) return;
    if (status.hasAttribute('data-error') || (event.type === 'input' && statusMessage.textContent)) report('');
  }

  form.addEventListener('input', refreshErrors);
  service.addEventListener('change', refreshErrors);
  planner.addEventListener('toggle', refreshErrors);

  form.addEventListener('reset', () => {
    clearErrors();
    manualCode = false;
    planner.open = false;
    window.setTimeout(refreshFields, 0);
  });

  function buildPayload(number) {
    const payload = Object.fromEntries(new FormData(form));
    payload.name = fullName.value.trim();
    payload.phone = number;
    delete payload[prefix.name];
    delete payload[detail.name];
    if (!referral.value) {
      delete payload[referral.name];
    } else if (!detail.disabled && detail.value.trim()) {
      payload[referral.name] = 'Other (' + detail.value.trim() + ')';
    }
    if (!siteType.value) delete payload[siteType.name];
    const estimate = estimateEnergy();
    if (estimate) payload['Daily energy estimate for one load'] = estimate;
    return payload;
  }

  function setPending(value) {
    pending = value;
    submit.disabled = value;
    form.querySelectorAll('fieldset').forEach(fields => { fields.disabled = value; });
    if (value) submit.setAttribute('aria-busy', 'true');
    else submit.removeAttribute('aria-busy');
    buttonLabel.textContent = value ? 'Sending…' : 'Send quotation request';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    updatePrefix();
    const number = internationalPhone();
    const invalid = validate(number);
    if (invalid) {
      report('Check the highlighted fields and try again.', true);
      invalid.focus();
      return;
    }

    const payload = buildPayload(number);
    if (!payload.access_key?.trim() || payload.access_key === 'YOUR_ACCESS_KEY_HERE') {
      report('The form is unavailable.', true, true);
      status.focus();
      return;
    }
    report('Sending your quotation request…');
    // Preserve a useful tab position before disabling the active field or button.
    if (form.contains(document.activeElement)) status.focus();
    setPending(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'omit',
        redirect: 'error',
        signal: controller.signal
      });
      if (!response.ok || (await response.json()).success !== true) {
        throw new Error('Submission rejected');
      }
    } catch {
      report('We could not confirm receipt.', true, true);
      return;
    } finally {
      window.clearTimeout(timeout);
      setPending(false);
    }
    form.reset();
    report('Thank you. Your quotation request has been sent.');
    try {
      sessionStorage.setItem('wrack-enquiry-submitted', 'true');
      location.assign('thank-you.html');
    } catch {
      // The inline confirmation remains visible when storage is unavailable.
    }
  });

  // Keep browser validation and the email requirement until enhancement is ready.
  form.noValidate = true;
  email.required = false;
  form.querySelector('#contact-hint').textContent = 'Enter a phone number or an email address so we can reply.';
})();
