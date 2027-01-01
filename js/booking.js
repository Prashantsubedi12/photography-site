/* Four-step photography inquiry, sent by email (Formspree) or pasted into an Instagram DM. */
(() => {
  const flow = document.getElementById('bookingSteps');
  if (!flow) return;

  const endpoint = 'https://formspree.io/f/mzdnpaqr';
  const byId = id => document.getElementById(id);
  const steps = [...flow.querySelectorAll('.booking-step')];
  const progress = flow.parentElement.querySelector('.booking-progress');
  const submit = byId('submitBooking');
  const error = byId('bookingError');
  const success = byId('bookingSuccess');
  const successText = byId('successText');
  const instagram = byId('instagramBooking');
  const instagramStatus = byId('instagramStatus');
  const instagramMessage = byId('instagramMessage');
  const nameInput = byId('b-name');
  const emailInput = byId('b-email');
  const peopleInput = byId('b-people');
  const locationInput = byId('ft-location');
  const stepHeading = step => steps[step - 1].querySelector('.step-heading');
  const lang = () => document.documentElement.lang === 'ja' ? 'jp' : 'en';
  const tr = (en, jp) => lang() === 'jp' ? jp : en;

  let step = 1;
  let service;
  let location;
  let status = 'idle';
  let receipt;
  let copied;

  function updateProgress() {
    byId('progressLabel').textContent = tr(`Step ${step} of ${steps.length}`, `ステップ ${step} / ${steps.length}`);
    byId('progressStepName').textContent = stepHeading(step).textContent;
    byId('progressFill').style.width = `${step / steps.length * 100}%`;
  }

  function focusHeading(heading) {
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function showStep(nextStep, focus = true) {
    step = nextStep;
    steps.forEach((panel, index) => panel.classList.toggle('is-active', index === step - 1));
    updateProgress();
    if (step === steps.length) buildSummary();
    if (focus) focusHeading(stepHeading(step));
  }

  function showFieldError(input, invalid) {
    input.setAttribute('aria-invalid', String(invalid));
    input.classList.toggle('is-invalid', invalid);
    byId(input.getAttribute('aria-describedby')).classList.toggle('is-shown', invalid);
    return invalid;
  }

  function validateDetails() {
    const invalid = [
      [nameInput, !nameInput.value.trim() || !nameInput.validity.valid],
      [emailInput, !emailInput.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())],
      [peopleInput, !peopleInput.validity.valid || !Number.isSafeInteger(peopleInput.valueAsNumber)],
    ].filter(([input, invalid]) => showFieldError(input, invalid));
    invalid[0]?.[0].focus();
    return invalid.length === 0;
  }

  // Clear an error as soon as the visitor fixes the field.
  [nameInput, emailInput, peopleInput].forEach(input => input.addEventListener('input', () => {
    if (input.validity.valid && input.value.trim()) showFieldError(input, false);
  }));

  function validateChoice(value, input, key) {
    const invalid = !value && !input.value.trim();
    const message = flow.querySelector(`[data-err="${key}"]`);
    message.classList.toggle('is-shown', invalid);
    input.setAttribute('aria-invalid', String(invalid));
    if (invalid) input.focus();
    return !invalid;
  }

  flow.querySelectorAll('[data-next]').forEach(button => {
    button.addEventListener('click', () => {
      if (step === 2 && !validateChoice(location, locationInput, 'location')) return;
      if (step === 3 && !validateDetails()) return;
      showStep(step + 1);
    });
  });

  flow.querySelectorAll('[data-back]').forEach(button => {
    button.addEventListener('click', () => {
      if (status === 'sending') return;
      status = 'idle';
      updateSubmission();
      showStep(step - 1);
    });
  });

  function setSelected(button, selected) {
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  }

  function wireCards(selector, select, customInput, errorKey) {
    const cards = [...flow.querySelectorAll(selector)];
    cards.forEach(card => {
      setSelected(card, false);
      card.addEventListener('click', () => {
        cards.forEach(candidate => setSelected(candidate, candidate === card));
        select(card);
        if (customInput) {
          customInput.value = '';
          validateChoice(card, customInput, errorKey);
        }
      });
    });
    customInput?.addEventListener('input', () => {
      if (!customInput.value.trim()) return;
      cards.forEach(card => setSelected(card, false));
      select(null);
      validateChoice(null, customInput, errorKey);
    });
  }

  wireCards('.service-card', card => {
    service = card;
    steps[0].querySelector('[data-next]').disabled = false;
  });
  wireCards('.location-card', card => { location = card; }, locationInput, 'location');

  function getDetails() {
    const japanese = lang() === 'jp';
    const serviceName = japanese ? service.dataset.serviceJp : service.dataset.service;
    const price = service.querySelector('.service-card-price').textContent;
    const language = flow.querySelector('input[name="langpref"]:checked').value;
    return {
      session: `${serviceName} · ${price}`,
      location: location ? (japanese ? location.dataset.locJp : location.dataset.loc) : locationInput.value.trim(),
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      people: peopleInput.value,
      language: language === '日本語' ? language : tr('English', '英語'),
      notes: byId('b-requests').value.trim(),
    };
  }

  function getRows() {
    const details = getDetails();
    const rows = [
      [tr('Session', '撮影内容'), details.session],
      [tr('Location', '撮影場所'), details.location],
      [tr('Name', 'お名前'), details.name],
      [tr('Email', 'メール'), details.email],
      [tr('People', '人数'), details.people],
      [tr('Reply language', '返信言語'), details.language],
    ];
    if (details.notes) rows.push([tr('Notes', '備考'), details.notes]);
    return rows;
  }

  function buildSummary() {
    instagramStatus.hidden = true;
    byId('summaryCard').replaceChildren(...getRows().map(([label, value]) => {
      const row = document.createElement('div');
      row.className = 'summary-row';
      const term = document.createElement('dt');
      term.className = 'summary-label';
      term.textContent = label;
      const description = document.createElement('dd');
      description.className = 'summary-value';
      description.textContent = value;
      row.append(term, description);
      return row;
    }));
  }

  function updateSubmission() {
    const sending = status === 'sending';
    submit.disabled = sending || status === 'sent';
    steps[steps.length - 1].querySelector('[data-back]').disabled = sending;
    submit.textContent = sending ? tr('Sending…', '送信中…') : submit.dataset[lang()];
    const messages = {
      failed: tr('We couldn’t verify delivery. Check your email for a reply, retry, or contact me by email above.',
                 '送信を確認できませんでした。返信メールをご確認のうえ、再送信するか、上のリンクからメールでご連絡ください。'),
      limited: tr('The form is receiving too many requests. Please wait a minute or contact me by email above.',
                  '送信が集中しています。1分ほど待ってから再送信するか、上のリンクからメールでご連絡ください。'),
    };
    error.textContent = messages[status] || '';
    error.classList.toggle('is-shown', Boolean(error.textContent));
    if (receipt) {
      successText.textContent = tr(
        `Thanks, ${receipt.name}. I’ll reply to ${receipt.email} so we can talk through your session and choose a date together.`,
        `${receipt.name} 様、ご相談ありがとうございます。${receipt.email} 宛にご連絡しますので、撮影内容や日程を一緒に決めていきましょう。`,
      );
    }
  }

  submit.addEventListener('click', async () => {
    if (status === 'sending' || status === 'sent') return;
    const details = getDetails();
    status = 'sending';
    updateSubmission();

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          _subject: `Photography inquiry — ${service.dataset.service}`,
          Session: details.session,
          Location: details.location,
          Name: details.name,
          email: details.email,
          People: details.people,
          Language: details.language,
          'Special Requests': details.notes,
        }),
      });
      if (response.status === 429) {
        status = 'limited';
        updateSubmission();
        submit.focus();
        return;
      }

      const result = await response.json();
      const accepted = result?.ok === true || typeof result?.next === 'string';
      if (!response.ok || !accepted || result.ok === false || result.error || result.errors) {
        throw new Error('Unconfirmed delivery');
      }

      receipt = details;
      status = 'sent';
      updateSubmission();
      flow.hidden = true;
      progress.hidden = true;
      success.classList.add('is-active');
      focusHeading(success.querySelector('h2'));
    } catch {
      status = 'failed';
      updateSubmission();
      submit.focus();
    }
  });

  function updateInstagramStatus() {
    byId('instagramStatusText').textContent = copied
      ? tr('Copied! Paste this message into our Instagram chat and send it.', 'コピーしました。InstagramのDMに貼り付けて送信してください。')
      : tr('Please copy this message and paste it into our Instagram chat.', 'このメッセージをコピーし、InstagramのDMに貼り付けて送信してください。');
  }

  // The link itself opens the chat. Copy synchronously, before the new tab
  // takes focus, because the async clipboard API fails in an unfocused page.
  instagram.addEventListener('click', () => {
    instagramMessage.value = [
      tr('Hi Prashant! I’d like to ask about a photo session.', 'プラシャントさん、こんにちは。撮影について相談したいです。'),
      '',
      ...getRows().map(([label, value]) => tr(`${label}: ${value}`, `${label}：${value}`)),
    ].join('\n');
    instagramStatus.hidden = false;
    instagramMessage.focus({ preventScroll: true });
    instagramMessage.select();
    instagramMessage.setSelectionRange(0, instagramMessage.value.length);
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    updateInstagramStatus();
  });

  document.addEventListener('site:language', () => {
    updateProgress();
    if (step === steps.length && !receipt) buildSummary();
    updateSubmission();
  });

  const preferredService = new URLSearchParams(window.location.search).get('service');
  [...flow.querySelectorAll('[data-service-key]')].find(card => card.dataset.serviceKey === preferredService)?.click();
  const preferredLanguage = flow.querySelector(`input[name="langpref"][value="${tr('English', '日本語')}"]`);
  preferredLanguage.checked = true;
  showStep(1, false);
  byId('bookingFlow').hidden = false;
})();
