(() => {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function reading(step, body) {
    if (step.timeline) {
      const list = element('ol', 'flow-timeline');
      step.timeline.forEach(({ label, text }, index) => {
        const item = element('li');
        const number = element('span', 'flow-number', String(index + 1).padStart(2, '0'));
        number.setAttribute('aria-hidden', 'true');
        const copy = element('div');
        copy.append(element('h2', '', label), element('p', '', text));
        item.append(number, copy);
        list.append(item);
      });
      body.append(list);
    }
    if (step.diagram) {
      const list = element('ol', 'flow-diagram');
      step.diagram.forEach(({ label, text }) => {
        const item = element('li');
        item.append(element('strong', '', label), element('span', '', text));
        list.append(item);
      });
      body.append(list);
    }
    if (step.concepts) {
      const definitions = element('dl', 'flow-concepts');
      step.concepts.forEach(({ label, text }) => {
        const pair = element('div');
        pair.append(element('dt', '', label), element('dd', '', text));
        definitions.append(pair);
      });
      body.append(definitions);
    }
  }

  function choice(step, group, selections) {
    step.options.forEach((option) => {
      const label = element('label', 'flow-option');
      const input = element('input');
      input.type = 'radio';
      input.name = 'choice';
      input.value = option;
      input.checked = selections[0] === option;
      label.append(input, option);
      group.append(label);
    });
    return () => [group.querySelector('input:checked')?.value];
  }

  function match(step, group, selections) {
    const selects = step.matches.map(({ prompt }, index) => {
      const label = element('label', 'flow-match');
      const select = element('select');
      select.add(new Option('Elige una opción', ''));
      step.options.forEach((option) => select.add(new Option(option, option)));
      select.value = selections[index] ?? '';
      label.append(element('span', '', prompt), select);
      group.append(label);
      return select;
    });
    return () => selects.map((select) => select.value);
  }

  function order(step, group, selections, onChange) {
    const choices = element('div', 'flow-order-choices');
    const board = element('div', 'flow-order-board');
    const slots = element('ol', 'flow-order-slots');
    const undo = element('button', 'flow-undo', 'Deshacer último');
    const status = element('p', 'flow-visually-hidden');
    status.setAttribute('role', 'status');
    undo.type = 'button';
    const picked = [];
    const buttons = step.options.map((option) => {
      const button = element('button', 'flow-option', option);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (group.disabled || picked.includes(button)) return;
        picked.push(button);
        status.textContent = option + ' en la posición ' + picked.length + '.';
        update();
      });
      choices.append(button);
      return button;
    });
    picked.push(...selections.map((value) => buttons.find((button) => button.textContent === value)));
    function update() {
      slots.replaceChildren(...step.options.map((_, index) => {
        const slot = element('li');
        slot.append(element('span', '', picked[index]?.textContent ?? 'Posición ' + (index + 1)));
        slot.toggleAttribute('data-filled', Boolean(picked[index]));
        return slot;
      }));
      buttons.forEach((button) => button.setAttribute('aria-disabled', String(picked.includes(button))));
      undo.disabled = !picked.length;
      onChange();
    }
    undo.addEventListener('click', () => {
      const removed = picked.pop();
      status.textContent = 'Quitaste ' + removed.textContent + ' de la secuencia.';
      update();
      removed.focus();
    });
    board.append(element('h2', '', 'Tu secuencia'), slots, undo, status);
    group.append(choices, board);
    update();
    return () => picked.map((button) => button.textContent);
  }

  function expectedAnswers(step) {
    return step.type === 'match' ? step.matches.map((pair) => pair.answer) : [].concat(step.answer);
  }

  function isCorrect(step, answers) {
    const expected = expectedAnswers(step);
    return answers.length === expected.length && answers.every((value, index) => value === expected[index]);
  }

  function render(step, body, onChange, selections = []) {
    body.replaceChildren();
    if (step.type === 'reading') {
      reading(step, body);
      return null;
    }
    const group = element('fieldset', step.type === 'order' ? 'flow-order' : 'flow-options');
    group.setAttribute('aria-labelledby', step.intro ? 'step-title step-intro' : 'step-title');
    body.append(group);
    const activities = { choice, order, match };
    const answers = activities[step.type](step, group, selections, onChange);
    return {
      ready() {
        const current = answers();
        return current.length === expectedAnswers(step).length && current.every(Boolean);
      },
      answers,
      lock() { group.disabled = true; }
    };
  }

  window.SoinLessonActivities = { render, isCorrect };
})();
