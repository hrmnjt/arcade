// The grown-ups' page. One setting so far: how long a game lasts.

import { DEFAULT_LIMIT, readLimit, saveLimit } from '../shared/session.js';

const choices = [...document.querySelectorAll('input[name="limit"]')];
const blocked = document.getElementById('limit-blocked');

function show(minutes) {
  for (const choice of choices) choice.checked = Number(choice.value) === minutes;
}

for (const choice of choices) {
  choice.addEventListener('change', () => {
    if (saveLimit(choice.value)) return;
    // The browser won't keep it, so no game would hear of it. Say so rather
    // than show a pick that does nothing.
    show(DEFAULT_LIMIT);
    blocked.hidden = false;
  });
}

show(readLimit());
