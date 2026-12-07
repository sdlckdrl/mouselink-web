(() => {
  'use strict';
  const form = document.querySelector('#contact-draft');
  if (!form) return;
  const message = form.querySelector('#contact-message');
  const status = form.querySelector('[role=status]');
  const manual = form.querySelector('.contact-copy');
  const copyText = manual.querySelector('textarea');
  const subject = form.dataset.subject;
  const recipient = 'sdlckdrl@gmail.com';
  const encode = value => encodeURIComponent(value.toWellFormed ? value.toWellFormed() : value.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, match => match.length === 2 ? match : '\uFFFD'));
  const fields = [...form.querySelectorAll('[data-draft-field]')];
  function draftBody() {
    const lines = fields.flatMap(field => {
      const value = field.value.trim();
      return value ? [field.labels[0].textContent.trim() + '\r\n' + value.replace(/\r\n|\r|\n/g, '\r\n')] : [];
    });
    return lines.join('\r\n\r\n');
  }
  function valid() {
    message.setCustomValidity(message.value.trim() ? '' : form.dataset.empty);
    return form.reportValidity();
  }
  function provideText(body, hint) {
    status.textContent = hint;
    manual.hidden = false;
    copyText.value = body;
    copyText.focus();
    copyText.select();
  }
  form.addEventListener('input', () => {
    message.setCustomValidity('');
    status.textContent = '';
    manual.hidden = true;
    copyText.value = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!valid()) return;
    const body = draftBody();
    const url = 'mailto:' + recipient + '?subject=' + encode(subject) + '&body=' + encode(body);
    if (url.length > 1800) { provideText(body, form.dataset.long); return; }
    location.assign(url);
  });
  form.querySelector('[data-copy]').addEventListener('click', async () => {
    if (!valid()) return;
    const body = draftBody();
    try {
      await navigator.clipboard.writeText(body);
      manual.hidden = true;
      status.textContent = form.dataset.copied;
    } catch (_) {
      provideText(body, form.dataset.manual);
    }
  });
  form.hidden = false;
})();
