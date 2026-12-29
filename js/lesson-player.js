(() => {
  const byId = (id) => document.getElementById(id);
  const { completedAt, complete, nextLesson, playerPath, pointsPerLesson, refresh } = window.SoinProgress;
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
  const soundButton = byId('lesson-sound');
  const soundKey = 'vufox.lesson-sounds.v1';
  const soundBuffers = new Map();
  let soundEnabled = true;
  let audioContext;
  let steps;
  let index = 0;
  let attempts = {};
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
    if (!isLocal) {
      if (completedAt(module, lesson) !== null) return 0;
      const last = steps.findLastIndex((_, stepIndex) => savedAnswer(stepIndex));
      return Math.min(last + 1, steps.length - 1);
    }
    try {
      let saved = sessionStorage.getItem(checkpointKey());
      if (saved === null && id === 'de-las-primeras-computadoras-a-la-nube') {
        const legacy = 'vufox.lesson-flow.fundamentos-tic.v1';
        saved = sessionStorage.getItem(legacy);
        if (saved !== null) {
          sessionStorage.setItem(checkpointKey(), saved);
          sessionStorage.removeItem(legacy);
        }
      }
      const step = Number(saved);
      return Number.isInteger(step) && step >= 0 && step < steps.length ? step : 0;
    } catch {
      return 0;
    }
  }

  function savePosition(finished) {
    if (!isLocal) return;
    try {
      if (finished) sessionStorage.removeItem(checkpointKey());
      else sessionStorage.setItem(checkpointKey(), String(index));
    } catch {
      // La sesión en curso también conserva el paso en memoria.
    }
  }

  function savedAnswer(stepIndex) {
    const step = steps[stepIndex];
    const attempt = attempts[stepIndex];
    const values = attempt?.values;
    return step.type !== 'reading' && attempt?.title === step.title &&
      Array.isArray(values) && values.length && values.every((value) => step.options.includes(value))
      ? values : undefined;
  }

  function focusHeading(node) {
    node.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function updateAction() {
    const answering = Boolean(activity && !submitted);
    action.disabled = saving || (answering && !activity.ready());
    action.textContent = answering ? 'Enviar respuesta' : 'Continuar';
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

  function showReview() {
    const rows = [];
    let correct = 0;
    steps.forEach((step, stepIndex) => {
      const values = savedAnswer(stepIndex);
      if (!values) return;
      const answeredCorrectly = isCorrect(step, values);
      if (answeredCorrectly) correct++;
      rows.push(reviewAnswer(step, values, answeredCorrectly));
    });
    const answered = rows.length;
    byId('result-score').hidden = !answered;
    byId('result-score').textContent = correct + ' de ' + answered + ' respuestas registradas fueron correctas.';
    byId('lesson-review').hidden = !rows.length;
    byId('review-list').replaceChildren(...rows);
  }

  async function finish() {
    let result;
    try {
      result = await complete(module, lesson);
    } catch (error) {
      if (!isLocal) throw error;
    }
    savePosition(Boolean(result));
    form.hidden = true;
    byId('lesson-controls').hidden = true;
    byId('lesson-result').hidden = false;
    progress.value = steps.length;
    byId('lesson-step').textContent = 'Lección completada';
    showReview();
    byId('result-points').textContent = !result ? 'El navegador no pudo guardar tu avance.'
      : result.created ? 'Ganaste ' + pointsPerLesson + ' puntos.' : 'Tus ' + pointsPerLesson + ' puntos ya están registrados.';
    const following = module.lessons[module.lessons.indexOf(lesson) + 1];
    if (result && following?.id) {
      byId('next-link').href = '../' + playerPath(following);
      byId('next-link').hidden = false;
    }
    focusHeading(byId('result-title'));
  }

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
        attempts[index] = await adapter.recordAttempt(lessonRef, index, attempt);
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
    } catch {
      statusFeedback.textContent = 'No se pudo guardar. Comprueba la conexión y vuelve a intentarlo.';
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
        status.textContent = 'Completa la lección anterior en la ruta para desbloquear «' + lesson.title + '».';
        return;
      }
      const [response, savedAttempts] = await Promise.all([
        fetch('../../content/lecciones/' + module.id + '/' + id + '.json'),
        adapter.listAttempts(lessonRef)
      ]);
      if (!response.ok) throw Error('Contenido no disponible');
      steps = (await response.json()).steps;
      if (!Array.isArray(steps) || !steps.length) throw Error('Sin pasos');
      attempts = savedAttempts;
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
