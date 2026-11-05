/* Six-step photography inquiry. Formspree receives requests for manual review. */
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
  const nameInput = byId('b-name');
  const emailInput = byId('b-email');
  const peopleInput = byId('b-people');
  const timeInput = byId('ft-time');
  const locationInput = byId('ft-location');
  const stepHeading = step => steps[step - 1].querySelector('.step-heading');
  const lang = () => document.documentElement.lang === 'ja' ? 'jp' : 'en';
  const locale = () => lang() === 'jp' ? 'ja-JP' : 'en-US';
  const tr = (en, jp) => lang() === 'jp' ? jp : en;

  let step = 1;
  let service;
  let date;
  let time;
  let location;
  let status = 'idle';
  let receipt;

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
    if (step === 2) renderCalendar();
    if (step === 6) buildSummary();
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
      if (step === 2 && !validateDate()) return;
      if (step === 3 && !validateChoice(time, timeInput, 'time')) return;
      if (step === 4 && !validateChoice(location, locationInput, 'location')) return;
      if (step === 5 && !validateDetails()) return;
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
  wireCards('.time-card', card => { time = card; }, timeInput, 'time');
  wireCards('.location-card', card => { location = card; }, locationInput, 'location');

  // Represent Osaka civil dates at UTC midnight so a visitor's timezone
  // cannot shift the date they request or change which days count as past.
  const tokyoDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  function today() {
    const parts = Object.fromEntries(tokyoDate.formatToParts().map(({ type, value }) => [type, value]));
    return Date.UTC(+parts.year, +parts.month - 1, +parts.day);
  }

  let month = new Date(today());
  month.setUTCDate(1);
  const calDays = byId('calDays');
  const calPrev = byId('calPrev');
  const calNext = byId('calNext');
  const dateNext = steps[1].querySelector('[data-next]');

  function formatDate(value, options = { dateStyle: 'full' }) {
    return new Intl.DateTimeFormat(locale(), { ...options, timeZone: 'UTC' }).format(value);
  }

  function updateSelectedDate() {
    byId('calSelected').textContent = date ? tr(`Preferred date: ${formatDate(date)}`, `ご希望日：${formatDate(date)}`) : '';
    dateNext.disabled = !date;
  }

  function renderCalendar() {
    const min = today();
    const year = month.getUTCFullYear();
    const monthIndex = month.getUTCMonth();
    const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    byId('calMonth').textContent = formatDate(month, { year: 'numeric', month: 'long' });
    byId('calDow').replaceChildren(...Array.from({ length: 7 }, (_, day) => {
      const label = document.createElement('span');
      label.className = 'calendar-dow';
      label.textContent = formatDate(Date.UTC(2024, 0, 7 + day), { weekday: 'short' });
      return label;
    }));

    const days = document.createDocumentFragment();
    for (let i = 0; i < month.getUTCDay(); i++) {
      const blank = document.createElement('span');
      blank.className = 'calendar-day is-empty';
      days.append(blank);
    }
    for (let day = 1; day <= lastDay; day++) {
      const value = Date.UTC(year, monthIndex, day);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'calendar-day';
      button.textContent = day;
      button.setAttribute('aria-label', formatDate(value));
      button.disabled = value < min;
      setSelected(button, date === value);
      button.addEventListener('click', () => {
        calDays.querySelectorAll('[aria-pressed="true"]').forEach(selected => setSelected(selected, false));
        date = value;
        setSelected(button, true);
        updateSelectedDate();
      });
      days.append(button);
    }
    calDays.replaceChildren(days);
    calPrev.disabled = Date.UTC(year, monthIndex + 1, 1) <= min;
    updateSelectedDate();
  }

  function changeMonth(offset) {
    month.setUTCMonth(month.getUTCMonth() + offset);
    renderCalendar();
    if (calPrev.disabled && offset < 0) calNext.focus();
  }
  calPrev.addEventListener('click', () => changeMonth(-1));
  calNext.addEventListener('click', () => changeMonth(1));

  function validateDate() {
    if (date >= today()) return true;
    date = undefined;
    month = new Date(today());
    month.setUTCDate(1);
    showStep(2);
    byId('calSelected').textContent = tr('Please choose today or a future date.', '本日以降の日付をお選びください。');
    return false;
  }

  function getDetails() {
    const japanese = lang() === 'jp';
    const serviceName = japanese ? service.dataset.serviceJp : service.dataset.service;
    const price = service.querySelector('.service-card-price').textContent;
    const language = flow.querySelector('input[name="langpref"]:checked').value;
    return {
      session: `${serviceName} · ${price}`,
      date: formatDate(date),
      dateIso: new Date(date).toISOString().slice(0, 10),
      time: time ? `${japanese ? time.dataset.timeJp : time.dataset.time} (${time.dataset.range})` : timeInput.value.trim(),
      location: location ? (japanese ? location.dataset.locJp : location.dataset.loc) : locationInput.value.trim(),
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      people: peopleInput.value,
      language: language === '日本語' ? language : tr('English', '英語'),
      notes: byId('b-requests').value.trim(),
    };
  }

  function buildSummary() {
    const details = getDetails();
    const rows = [
      [tr('Session', '撮影内容'), details.session],
      [tr('Preferred date (JST)', '希望日（日本時間）'), details.date],
      [tr('Preferred time (JST)', '希望時間（日本時間）'), details.time],
      [tr('Location', '撮影場所'), details.location],
      [tr('Name', 'お名前'), details.name],
      [tr('Email', 'メール'), details.email],
      [tr('People', '人数'), details.people],
      [tr('Reply language', '返信言語'), details.language],
    ];
    if (details.notes) rows.push([tr('Notes', '備考'), details.notes]);

    byId('summaryCard').replaceChildren(...rows.map(([label, value]) => {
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
    steps[5].querySelector('[data-back]').disabled = sending;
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
        `Thanks, ${receipt.name}. I’ll reply to ${receipt.email} to discuss your preferred date, location and price before confirming the session.`,
        `${receipt.name} 様、ご相談ありがとうございます。${receipt.email} 宛に、日程・撮影場所・料金についてご連絡します。その後、ご予約を確定します。`,
      );
    }
  }

  submit.addEventListener('click', async () => {
    if (status === 'sending' || status === 'sent' || !validateDate()) return;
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
          Date: `${details.dateIso} (JST)`,
          Time: details.time,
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

  document.addEventListener('site:language', () => {
    updateProgress();
    if (step === 2) renderCalendar();
    if (step === 6 && !receipt) buildSummary();
    updateSubmission();
  });

  const preferredService = new URLSearchParams(window.location.search).get('service');
  [...flow.querySelectorAll('[data-service-key]')].find(card => card.dataset.serviceKey === preferredService)?.click();
  const preferredLanguage = flow.querySelector(`input[name="langpref"][value="${tr('English', '日本語')}"]`);
  preferredLanguage.checked = true;
  showStep(1, false);
  byId('bookingFlow').hidden = false;
})();
