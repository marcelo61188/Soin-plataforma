(() => {
  const byId = (id) => document.getElementById(id);
  const { completedAt, complete, nextLesson, playerPath, pointsPerLesson } = window.SoinProgress;
  const id = new URLSearchParams(location.search).get('id');
  const module = window.VUFOX_MODULES.find((item) => item.lessons.some((lesson) => lesson.id === id));
  const lesson = module?.lessons.find((item) => item.id === id);
  const { render: renderActivity, isCorrect } = window.SoinLessonActivities;
  const form = byId('lesson-flow');
  const action = byId('lesson-action');
  const feedback = byId('lesson-feedback');
  const progress = byId('lesson-progress');
  let steps;
  let index = 0;
  let attempts = {};
  let submitted = false;
  let activity;

  function checkpointKey() {
    return 'vufox.lesson-flow.' + module.id + '.' + id + '.v1';
  }

  function resume() {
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
    try {
      if (finished) sessionStorage.removeItem(checkpointKey());
      else sessionStorage.setItem(checkpointKey(), String(index));
    } catch {
      // La sesión en curso también conserva el paso en memoria.
    }
  }

  // Conserva el primer envío aunque se recargue o se vuelva a abrir la lección.
  function attemptsKey() {
    return 'vufox.lesson-attempts.' + module.id + '.' + id + '.v1';
  }

  function loadAttempts() {
    try {
      attempts = { ...attempts, ...JSON.parse(localStorage.getItem(attemptsKey())) };
    } catch {
      // Si el almacenamiento está bloqueado, se conserva el intento de esta visita.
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

  function saveAnswer(values) {
    attempts[index] = { title: steps[index].title, values };
    try {
      localStorage.setItem(attemptsKey(), JSON.stringify(attempts));
    } catch {
      // La respuesta también queda registrada en memoria.
    }
  }

  function focusHeading(node) {
    node.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function updateAction() {
    const answering = Boolean(activity && !submitted);
    action.disabled = answering && !activity.ready();
    action.textContent = answering ? 'Enviar respuesta' : 'Continuar';
    byId('attempt-note').hidden = !answering;
  }

  function showFeedback(step, values) {
    const correct = isCorrect(step, values);
    const result = correct ? 'correct' : 'incorrect';
    submitted = true;
    activity.lock();
    byId('screen').dataset.checked = result;
    feedback.dataset.kind = result;
    feedback.textContent = correct ? 'Respuesta correcta.' : 'Respuesta incorrecta. Verás la explicación al finalizar.';
    progress.value = index + 1;
    updateAction();
  }

  function showStep(focus = true) {
    const step = steps[index];
    submitted = false;
    byId('step-kind').textContent = step.label;
    byId('step-title').textContent = step.title || lesson.title;
    const intro = byId('step-intro');
    intro.textContent = step.intro || '';
    intro.hidden = !step.intro;
    byId('screen').classList.toggle('flow-screen-question', ['choice', 'match'].includes(step.type));
    delete byId('screen').dataset.checked;
    delete feedback.dataset.kind;
    feedback.textContent = '';
    progress.value = index;
    const values = savedAnswer(index);
    activity = renderActivity(step, byId('step-body'), updateAction, values);
    if (values) showFeedback(step, values);
    byId('lesson-step').textContent = 'Paso ' + (index + 1) + ' de ' + steps.length;
    updateAction();
    if (focus) focusHeading(byId('step-title'));
  }

  // Las correcciones se muestran después del último paso para evitar pistas durante la lección.
  function showReview() {
    const rows = [];
    let correct = 0;
    steps.forEach((step, stepIndex) => {
      const values = savedAnswer(stepIndex);
      if (!values) return;
      if (isCorrect(step, values)) {
        correct++;
        return;
      }
      const row = document.createElement('li');
      const title = document.createElement('strong');
      const explanation = document.createElement('p');
      title.textContent = step.title;
      explanation.textContent = step.explanation;
      row.append(title, explanation);
      rows.push(row);
    });
    const answered = correct + rows.length;
    byId('result-score').hidden = !answered;
    byId('result-score').textContent = correct + ' de ' + answered + ' respuestas registradas fueron correctas.';
    byId('lesson-review').hidden = !rows.length;
    byId('review-list').replaceChildren(...rows);
  }

  function finish() {
    const alreadyDone = completedAt(module, lesson) !== null;
    const saved = alreadyDone || complete(module, lesson);
    savePosition(saved);
    form.hidden = true;
    byId('lesson-controls').hidden = true;
    byId('lesson-result').hidden = false;
    progress.value = steps.length;
    byId('lesson-step').textContent = 'Lección completada';
    showReview();
    byId('result-points').textContent = !saved ? 'El navegador no pudo guardar tu avance.'
      : alreadyDone ? 'Tus ' + pointsPerLesson + ' puntos ya están registrados.' : 'Ganaste ' + pointsPerLesson + ' puntos.';
    const following = module.lessons[module.lessons.indexOf(lesson) + 1];
    if (saved && following?.id) {
      byId('next-link').href = '../' + playerPath(following);
      byId('next-link').hidden = false;
    }
    focusHeading(byId('result-title'));
  }

  form.addEventListener('change', updateAction);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (form.hidden) return;
    if (activity && !submitted) {
      loadAttempts();
      if (savedAnswer(index)) {
        showStep(false);
        action.focus();
        return;
      }
      if (!activity.ready()) return;
      const values = activity.answers();
      saveAnswer(values);
      showFeedback(steps[index], values);
      action.focus();
      return;
    }
    if (index + 1 === steps.length) {
      finish();
    } else {
      index++;
      savePosition(false);
      showStep();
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
    if (completedAt(module, lesson) === null && nextLesson(module) !== lesson) {
      status.textContent = 'Completa la lección anterior en la ruta para desbloquear «' + lesson.title + '».';
      return;
    }
    status.textContent = 'Cargando la lección…';
    try {
      const response = await fetch('../../content/lecciones/' + module.id + '/' + id + '.json');
      if (!response.ok) throw Error('Contenido no disponible');
      steps = (await response.json()).steps;
      if (!Array.isArray(steps) || !steps.length) throw Error('Sin pasos');
      loadAttempts();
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
