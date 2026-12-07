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
  const bodyHeading = message.defaultValue.trimEnd().split('\n').at(-1);
  function draftBody() {
    return message.value;
  }
  function valid() {
    const body = draftBody();
    const lines = body.split('\n');
    const headingIndex = lines.findIndex(line => line.trim() === bodyHeading);
    const hasMessage = headingIndex < 0 ? body.trim() : lines.slice(headingIndex + 1).join('\n').trim();
    message.setCustomValidity(hasMessage ? '' : form.dataset.empty);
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
    const url = 'mailto:' + recipient + '?subject=' + encode(subject) + '&body=' + encode(body.replace(/\r\n|\r|\n/g, '\r\n'));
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
