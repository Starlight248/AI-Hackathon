export function appendSourceLinks(container, sources) {
  if (!sources?.length) return;
  const list = document.createElement('ul');
  list.className = 'source-links';
  for (const { title, url } of sources) {
    if (!/^https?:\/\//i.test(url)) continue;
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = title;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    item.append(link);
    list.append(item);
  }
  if (list.childElementCount) container.append(list);
}

export function attachBirdChat({ panel, toggle, close, log, form, input, send, getExhibit, onFocus }) {
  let staticGuide;
  let previousTopic;
  let pending = false;

  async function askGuide(question) {
    if (document.documentElement.dataset.hosting === 'static') {
      staticGuide ??= Promise.all([
        import('./guide-knowledge.js'),
        fetch(new URL('../knowledge.json', import.meta.url)).then(response => {
          if (!response.ok) throw new Error('Guide knowledge is unavailable');
          return response.json();
        }),
      ]).then(([{ createMuseumGuide }, knowledge]) => createMuseumGuide(knowledge)).catch(error => {
        staticGuide = undefined;
        throw error;
      });
      return (await staticGuide)(question);
    }
    const response = await fetch('/api/guide', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(question),
    });
    if (!response.ok) throw new Error('Guide request failed');
    return response.json();
  }

  function setOpen(open, focus = false) {
    panel.hidden = !open;
    toggle.hidden = open;
    toggle.setAttribute('aria-expanded', String(open));
    if (focus) (open ? input : toggle).focus({ preventScroll: true });
  }

  function addMessage(speaker, text, sources) {
    const entry = document.createElement('article');
    const who = document.createElement('strong');
    const message = document.createElement('p');
    who.textContent = speaker;
    message.textContent = text;
    entry.append(who, message);
    appendSourceLinks(entry, sources);
    log.append(entry);
    log.scrollTop = log.scrollHeight;
    return { entry, message };
  }

  toggle.addEventListener('click', () => setOpen(true, true));
  close.addEventListener('click', () => setOpen(false, true));
  panel.addEventListener('focusin', onFocus);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false, true);
    }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const question = input.value.trim();
    if (pending || !question) return;
    pending = true;
    send.disabled = true;
    const exhibitId = getExhibit();
    input.value = '';
    addMessage('You', question);
    const { entry, message } = addMessage('Bird Guide', 'Looking that up…');
    try {
      const answer = await askGuide({ question, exhibitId, previousTopic });
      previousTopic = answer.topicId ?? previousTopic;
      message.textContent = answer.answer;
      appendSourceLinks(entry, answer.sources);
    } catch {
      message.textContent = 'I could not connect. Please try again.';
    } finally {
      pending = false;
      send.disabled = false;
      log.scrollTop = log.scrollHeight;
    }
  });
  return { open: (focus = true) => setOpen(true, focus) };
}
