// Contact form.
// With a Web3Forms key in content/site.json the message is sent straight to
// Ayden's inbox. Without a key, the form opens the visitor's own email app
// with the message filled in, so it still works.
import { $, $$ } from './util.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NEEDED = { name: 'your name', email: 'your email', message: 'a short message' };

/** "a", "a and b", "a, b, and c" */
const list = (items) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`);

export default function initContact() {
  const form = $('[data-form]');
  if (!form) return;
  const status = $('[data-form-status]', form);
  const button = $('button[type="submit"]', form);
  const loadedAt = Date.now();

  // "Ask about commercials" on the Services page arrives with Commercials picked. Otherwise nothing is.
  const asked = new URLSearchParams(location.search).get('service');
  const picked = asked && $$('[data-service]', form).find((input) => input.dataset.service === asked);
  if (picked) picked.checked = true;

  const mark = (input, bad) => {
    input.closest('.field').classList.toggle('is-invalid', bad);
    if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  const say = (text, isError = false) => {
    status.textContent = text;
    status.classList.toggle('is-error', isError);
  };

  form.addEventListener('input', (event) => {
    if (!event.target.closest('.is-invalid')) return;
    mark(event.target, false);
    if (!$('.is-invalid', form)) say('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Check the three required fields. Only the ones that need fixing are marked and named.
    const missing = [];
    let firstBad = null;
    let typo = false;
    Object.keys(NEEDED).forEach((name) => {
      const input = form.elements[name];
      const value = input.value.trim();
      const wrong = name === 'email' && value.length > 0 && !EMAIL.test(value);
      if (!value) missing.push(NEEDED[name]);
      if (wrong) typo = true;
      mark(input, !value || wrong);
      if ((!value || wrong) && !firstBad) firstBad = input;
    });
    if (firstBad) {
      firstBad.focus();
      say([missing.length && `Please add ${list(missing)}.`, typo && 'Please check your email address.'].filter(Boolean).join(' '), true);
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    // Spam traps: a hidden checkbox only bots tick, and forms sent within two seconds of loading.
    if (data.botcheck || Date.now() - loadedAt < 2000) { say('Thanks. Your message is on its way.'); return; }
    delete data.botcheck;

    if (form.dataset.fallback === 'mailto' || !data.access_key) {
      const lines = [
        data.message,
        '',
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        data.company ? `Business: ${data.company}` : '',
        data.project_type ? `Project: ${data.project_type}` : '',
      ].filter((line, i) => line || i === 1);
      const subject = data.project_type ? `Project inquiry: ${data.project_type}` : 'Project inquiry';
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      say('Opening your email app with the message filled in. If nothing opens, email me directly.');
      return;
    }

    if (!data.project_type) data.project_type = 'Not chosen'; // so the email says so, instead of leaving the line out
    button.disabled = true;
    say('Sending…');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) throw new Error(result.message || `Request failed (${response.status})`);
      form.reset();
      form.classList.add('is-sent');
      say('Thanks. Your message is on its way and I will be in touch soon.');
    } catch (error) {
      button.disabled = false;
      say(`That didn't send. Please email ${form.dataset.email} instead.`, true);
      console.error(error);
    }
  });
}
