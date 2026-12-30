(() => {
  const byId = (id) => document.getElementById(id);
  const { completedAt, complete, nextLesson, playerPath, refresh } = window.SoinProgress;
  const { adapter, isLocal } = window.SoinLessonStorage;
  const id = new URLSearchParams(location.search).get('id');
  const module = window.VUFOX_MODULES.find((item) => item.lessons.some((lesson) => lesson.id === id));
  const lesson = module?.lessons.find((item) => item.id === id);
  const lessonRef = lesson && { moduleId: module.id, lessonId: lesson.id };
  const { render: renderActivity, expectedAnswers, isCorrect } = window.SoinLessonActivities;
  const form = byId('lesson-flow');
  const action = byId('lesson-action');
  const feedback = byId('step-feedback');
  const statusFeedback = byId('lesson-feedback');
  const progress = byId('lesson-progress');
  const resultScreen = byId('lesson-result');
  const retry = byId('repeat-lesson');
  const soundButton = byId('lesson-sound');
  const soundKey = 'vufox.lesson-sounds.v1';
  const soundBuffers = new Map();
  let soundEnabled = true;
  let audioContext;
  let steps;
  let index = 0;
  let run;
  let questions;
  let required;
  let submitted = false;
  let saving = false;
  let activity;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function updateSoundButton() {
    soundButton.setAttribute('aria-pressed', String(soundEnabled));
    byId('sound-icon').textContent = soundEnabled ? '♪' : '♪̸';
  }

  if (window.AudioContext) {
    try { soundEnabled = localStorage.getItem(soundKey) !== 'off'; } catch { /* Preferencia de esta página. */ }
    updateSoundButton();
    soundButton.hidden = false;
    soundButton.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      updateSoundButton();
      try { localStorage.setItem(soundKey, soundEnabled ? 'on' : 'off'); } catch { /* Preferencia de esta página. */ }
    });
  }

  function activateAudio() {
    if (!soundEnabled || !window.AudioContext) return;
    try {
      audioContext ??= new window.AudioContext();
      audioContext.resume().catch(() => {});
    } catch { /* La lección también funciona sin audio. */ }
  }

  async function playFeedback(correct, stepIndex) {
    if (!audioContext || !soundEnabled) return;
    try {
      const file = correct ? 'acierto.wav' : 'error.wav';
      if (!soundBuffers.has(file)) {
        const response = await fetch('../../assets/audio/lecciones/' + file);
        if (!response.ok) return;
        soundBuffers.set(file, await audioContext.decodeAudioData(await response.arrayBuffer()));
      }
      if (!soundEnabled || index !== stepIndex || form.hidden) return;
      const source = audioContext.createBufferSource();
      source.buffer = soundBuffers.get(file);
      source.connect(audioContext.destination);
      source.start();
    } catch { /* El mensaje visual sigue disponible. */ }
  }

  function checkpointKey() {
    return 'vufox.lesson-flow.' + module.id + '.' + id + '.v1';
  }

  function resume() {
    const limit = firstUnanswered();
    if (!isLocal) {
      if (completedAt(module, lesson) !== null) return 0;
      const last = steps.findLastIndex((_, stepIndex) => savedAnswer(stepIndex));
      return Math.min(last + 1, steps.length - 1, limit);
    }
    try {
      let saved = sessionStorage.getItem(checkpointKey());
      if (saved === null && run.round === 0 && id === 'de-las-primeras-computadoras-a-la-nube') {
        const legacy = 'vufox.lesson-flow.fundamentos-tic.v1';
        saved = sessionStorage.getItem(legacy);
        if (saved !== null) {
          sessionStorage.setItem(checkpointKey(), saved);
          sessionStorage.removeItem(legacy);
        }
      }
      const [storedRound, storedStep] = (saved ?? '').split(':');
      const roundMatches = storedStep === undefined ? run.round === 0 : Number(storedRound) === run.round;
      const step = Number(storedStep ?? storedRound);
      return roundMatches && Number.isInteger(step) && step >= 0 && step < steps.length ? Math.min(step, limit) : 0;
    } catch {
      return 0;
    }
  }

  function savePosition(finished) {
    if (!isLocal) return;
    try {
      if (finished) sessionStorage.removeItem(checkpointKey());
      else sessionStorage.setItem(checkpointKey(), run.round + ':' + index);
    } catch {
      // La sesión en curso también conserva el paso en memoria.
    }
  }

  function savedAnswer(stepIndex) {
    const step = steps[stepIndex];
    const attempt = run.answers[stepIndex];
    const values = attempt?.values;
    return step.type !== 'reading' && attempt?.title === step.title &&
      Array.isArray(values) && values.length === expectedAnswers(step).length && values.every((value) => step.options.includes(value)) &&
      (step.type !== 'order' || new Set(values).size === values.length)
      ? values : undefined;
  }

  function firstUnanswered() {
    const pending = steps.findIndex((step, stepIndex) => step.type !== 'reading' && !savedAnswer(stepIndex));
    return pending === -1 ? steps.length : pending;
  }

  function focusHeading(node) {
    node.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function updateAction() {
    const answering = Boolean(activity && !submitted);
    action.disabled = saving || (answering && !activity.ready());
    const nextLabel = index + 1 === steps.length ? 'Ver resultado' : 'Continuar';
    action.textContent = answering ? 'Enviar respuesta' : nextLabel;
    byId('attempt-note').hidden = !answering;
  }

  function showFeedback(step, values, phase, justSubmitted) {
    const correct = isCorrect(step, values);
    const result = correct ? 'correct' : 'incorrect';
    submitted = true;
    activity.lock();
    byId('screen').dataset.checked = result;
    feedback.dataset.kind = result;
    feedback.toggleAttribute('data-animate', justSubmitted);
    const heading = element('strong', 'flow-answer-heading');
    const mark = element('span', 'flow-answer-mark', correct ? '✓' : '×');
    mark.setAttribute('aria-hidden', 'true');
    heading.append(mark, correct ? '¡Respuesta correcta!' : 'Respuesta incorrecta');
    feedback.append(heading, element('p', '', phase === 'Práctica' ? step.explanation : 'Revisa la explicación al terminar la lección.'));
    progress.value = index + 1;
    updateAction();
    if (justSubmitted) {
      playFeedback(correct, index);
      feedback.scrollIntoView({ block: 'nearest' });
    }
  }

  function showStep(focus = true, justSubmitted = false) {
    const step = steps[index];
    const phase = step.label.split(' · ')[0];
    submitted = false;
    byId('step-kind').textContent = step.label;
    byId('step-kind').dataset.phase = phase;
    byId('step-title').textContent = step.title || lesson.title;
    byId('approval-note').hidden = index !== 0;
    const intro = byId('step-intro');
    intro.textContent = step.intro || '';
    intro.hidden = !step.intro;
    const screen = byId('screen');
    screen.classList.toggle('flow-screen-activity', step.type !== 'reading');
    screen.classList.toggle('flow-screen-question', ['choice', 'match'].includes(step.type));
    delete screen.dataset.checked;
    delete feedback.dataset.kind;
    feedback.replaceChildren();
    statusFeedback.textContent = '';
    progress.value = index;
    const values = savedAnswer(index);
    activity = renderActivity(step, byId('step-body'), updateAction, values);
    if (values) showFeedback(step, values, phase, justSubmitted);
    byId('lesson-step').textContent = 'Paso ' + (index + 1) + ' de ' + steps.length + ' · ' + phase;
    updateAction();
    if (focus) focusHeading(byId('step-title'));
  }

  function compareAnswers(value, expected) {
    const comparison = element('dl', 'flow-review-comparison');
    for (const [label, answer] of [['Tu respuesta', value], ['Respuesta correcta', expected]]) {
      const pair = element('div');
      pair.append(element('dt', '', label), element('dd', '', answer));
      comparison.append(pair);
    }
    return comparison;
  }

  function reviewAnswer(step, values, correct) {
    const row = element('li');
    const details = element('details');
    details.open = !correct;
    const summary = element('summary');
    const status = element('span', 'flow-review-status', correct ? '✓ Correcta' : '× Por revisar');
    status.dataset.correct = String(correct);
    summary.append(element('strong', '', step.title), status);
    details.append(summary);
    const expected = expectedAnswers(step);
    if (step.type === 'choice') {
      details.append(compareAnswers(values[0], expected[0]));
    } else {
      const pairs = element('ol', 'flow-review-pairs');
      expected.forEach((answer, position) => {
        const pair = element('li');
        const prompt = step.type === 'match' ? step.matches[position].prompt : 'Posición ' + (position + 1);
        const matches = values[position] === answer;
        pair.dataset.correct = String(matches);
        pair.append(element('strong', '', prompt), element('span', 'flow-pair-status', matches ? '✓ Correcta' : '× Por revisar'),
          compareAnswers(values[position], answer));
        pairs.append(pair);
      });
      details.append(pairs);
    }
    const explanation = element('p', 'flow-review-explanation');
    explanation.append(element('strong', '', 'Por qué'), ' ' + step.explanation);
    details.append(explanation);
    row.append(details);
    return row;
  }

  function reviewAttempt() {
    const rows = [];
    let correct = 0;
    steps.forEach((step, stepIndex) => {
      const values = savedAnswer(stepIndex);
      if (!values) return;
      const answeredCorrectly = isCorrect(step, values);
      if (answeredCorrectly) correct++;
      rows.push(reviewAnswer(step, values, answeredCorrectly));
    });
    return { correct, rows };
  }

  async function finish() {
    const pending = firstUnanswered();
    if (pending < steps.length) {
      index = pending;
      savePosition(false);
      showStep();
      return;
    }
    const { correct, rows } = reviewAttempt();
    const passed = correct >= required;
    if (passed) await complete(module, lesson, run.round);
    savePosition(passed);
    form.hidden = true;
    byId('lesson-controls').hidden = true;
    resultScreen.hidden = false;
    resultScreen.dataset.outcome = passed ? 'passed' : 'retry';
    byId('result-mark').textContent = passed ? '✓' : '↻';
    byId('result-title').textContent = passed ? '¡Lección aprobada!' : 'Necesitas repetir la lección';
    progress.value = steps.length;
    byId('lesson-step').textContent = passed ? 'Lección aprobada' : 'Por repetir';
    byId('result-score').textContent = 'Acertaste ' + correct + ' de ' + questions + ' respuestas.';
    byId('result-instruction').hidden = passed;
    byId('result-instruction').textContent = 'Necesitas al menos ' + required + ' aciertos. Revisa tus respuestas y vuelve a empezar.';
    byId('review-list').replaceChildren(...rows);
    retry.hidden = passed;
    byId('result-link').className = passed ? 'flow-action' : 'flow-exit';
    const following = module.lessons[module.lessons.indexOf(lesson) + 1];
    const next = byId('next-link');
    next.hidden = !passed || !following?.id;
    if (!next.hidden) next.href = '../' + playerPath(following);
    focusHeading(byId('result-title'));
  }

  function saveError(error) {
    return error?.code === 'STALE_LESSON_ROUND'
      ? 'Hay un intento más reciente. Recarga la lección para retomarlo.'
      : 'No se pudo guardar. Comprueba la conexión y vuelve a intentarlo.';
  }

  retry.addEventListener('click', async () => {
    if (saving) return;
    saving = true;
    retry.disabled = true;
    byId('retry-status').textContent = '';
    try {
      run = await adapter.restartAttempt(lessonRef, run.round);
      index = 0;
      savePosition(false);
      resultScreen.hidden = true;
      form.hidden = false;
      byId('lesson-controls').hidden = false;
      showStep();
    } catch (error) {
      byId('retry-status').textContent = saveError(error);
    } finally {
      saving = false;
      retry.disabled = false;
      updateAction();
    }
  });

  form.addEventListener('change', updateAction);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.hidden || saving) return;
    try {
      if (activity && !submitted) {
        if (!activity.ready()) return;
        const attempt = { title: steps[index].title, values: activity.answers() };
        activateAudio();
        saving = true;
        updateAction();
        run.answers[index] = await adapter.recordAttempt(lessonRef, run.round, index, attempt);
        if (!savedAnswer(index)) throw Error('Respuesta guardada incompatible');
        showStep(false, true);
        return;
      }
      if (index + 1 === steps.length) {
        saving = true;
        updateAction();
        await finish();
      } else {
        index++;
        savePosition(false);
        showStep();
      }
    } catch (error) {
      statusFeedback.textContent = saveError(error);
    } finally {
      if (saving) {
        saving = false;
        updateAction();
        if (!form.hidden) action.focus({ preventScroll: true });
      }
    }
  });

  async function load() {
    const status = byId('lesson-status');
    byId('reload').hidden = true;
    if (!lesson) {
      status.textContent = 'Esta lección no está en el catálogo. Elige una desde la ruta de tu módulo.';
      return;
    }
    const route = '../modulos/' + module.id + '.html#ruta';
    document.title = lesson.title + ' | Soin';
    byId('module-name').textContent = 'Módulo ' + (window.VUFOX_MODULES.indexOf(module) + 1);
    byId('module-link').href = route;
    byId('module-link').textContent = '← Volver al módulo';
    byId('result-link').href = route;
    status.textContent = 'Cargando la lección…';
    try {
      await refresh();
      if (completedAt(module, lesson) === null && nextLesson(module) !== lesson) {
        status.textContent = 'Aprueba la lección anterior en la ruta para desbloquear «' + lesson.title + '».';
        return;
      }
      const [response, savedAttempts] = await Promise.all([
        fetch('../../content/lecciones/' + module.id + '/' + id + '.json'),
        adapter.listAttempts(lessonRef)
      ]);
      if (!response.ok) throw Error('Contenido no disponible');
      steps = (await response.json()).steps;
      if (!Array.isArray(steps) || !steps.length) throw Error('Sin pasos');
      run = savedAttempts;
      questions = steps.filter((step) => step.type !== 'reading').length;
      required = Math.ceil(questions * 0.75);
      byId('approval-note').textContent = 'Para aprobar, necesitas al menos ' + required + ' de ' + questions + ' respuestas correctas.';
      index = resume();
      progress.max = steps.length;
      byId('lesson-number').textContent = 'Lección ' + (module.lessons.indexOf(lesson) + 1) + ' de ' + module.lessons.length;
      showStep(false);
      status.hidden = true;
      byId('flow-progress').hidden = false;
      form.hidden = false;
      byId('lesson-controls').hidden = false;
    } catch {
      status.textContent = location.protocol === 'file:'
        ? 'Abre la plataforma desde un servidor local para cargar el contenido de la lección.'
        : 'No se pudo cargar el contenido de la lección. Comprueba la conexión y vuelve a intentarlo.';
      byId('reload').hidden = false;
    }
  }

  byId('reload').addEventListener('click', load);
  load();
})();
