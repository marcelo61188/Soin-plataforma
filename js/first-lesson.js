(() => {
  const { firstLesson } = window.SoinProgress;
  const route = document.querySelector('[data-first-lesson-route]');

  if (route) {
    function renderProgress() {
      const saved = firstLesson.isComplete();
      const count = Number(saved);
      const progress = route.querySelector('progress');
      progress.value = count;
      progress.max = firstLesson.lessonCount;
      route.querySelector('[data-course-count]').textContent = count + ' de ' + firstLesson.lessonCount + ' lecciones completadas';
      route.querySelector('[data-lesson-points]').textContent = count * firstLesson.points + ' puntos';
      route.querySelector('[data-lesson-start] span').textContent = saved ? 'Repasar la lección' : 'Empezar la lección';
      route.querySelector('[data-course-first-status]').textContent = saved ? 'Completada' : 'Disponible';
      route.querySelector('[data-course-next-status]').textContent = saved
        ? 'Desbloqueada · Contenido en preparación'
        : 'Se desbloquea al aprobar la primera lección';
    }

    renderProgress();
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) renderProgress();
    });
    return;
  }

  const form = document.getElementById('lesson-flow');
  const steps = Array.from(form.querySelectorAll('[data-step]'));
  const progress = document.getElementById('lesson-progress');
  const stepLabel = document.getElementById('lesson-step');
  const controls = document.getElementById('lesson-controls');
  const action = document.getElementById('lesson-action');
  const feedback = document.getElementById('lesson-feedback');
  const result = document.getElementById('lesson-result');
  const orderChoices = Array.from(form.querySelectorAll('[data-hardware]'));
  const orderSlots = Array.from(form.querySelectorAll('.flow-order-slots li'));
  const orderPrompts = orderSlots.map((slot) => slot.textContent);
  const orderUndo = document.getElementById('order-undo');
  const orderStatus = document.getElementById('order-status');
  const order = [];
  const questions = {
    orden: {
      answer: ['valvulas', 'transistores', 'circuitos', 'microprocesador'],
      explanation: 'Primero se usaron válvulas, luego transistores, circuitos integrados y microprocesadores. Cada paso permitió reunir más en menos espacio.'
    },
    nube: {
      answer: 'verdadero',
      explanation: 'La nube depende de servidores físicos. Esos equipos guardan los archivos y ejecutan aplicaciones a las que accedes por la red.'
    },
    museo: {
      answer: 'microprocesador',
      explanation: 'El microprocesador integra en un chip las funciones de la unidad central de procesamiento (CPU).'
    },
    informe: {
      answer: 'red',
      explanation: 'Un servicio en red permite que los dos estudiantes trabajen sobre la misma copia del informe desde equipos distintos.'
    }
  };

  // La pestaña guarda el siguiente paso pendiente cada vez que se supera uno.
  const checkpointKey = 'vufox.lesson-flow.fundamentos-tic.v1';
  let index = 0;
  let phase = 'answering';
  try {
    const saved = Number(sessionStorage.getItem(checkpointKey));
    if (Number.isInteger(saved) && saved >= 0 && saved < steps.length) index = saved;
  } catch {
    // La secuencia sigue disponible cuando el navegador bloquea el almacenamiento.
  }

  function moveFocus(heading) {
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function answerFor(step) {
    if (step.dataset.step === 'orden') return order.map((choice) => choice.dataset.hardware);
    return step.querySelector('input:checked')?.value;
  }

  function hasAnswer(answer) {
    return Array.isArray(answer) ? answer.length === orderSlots.length : Boolean(answer);
  }

  function renderAction() {
    const step = steps[index];
    const question = questions[step.dataset.step];
    action.disabled = Boolean(question && phase === 'answering' && !hasAnswer(answerFor(step)));
    if (phase === 'retry') action.textContent = 'Intentar de nuevo';
    else if (phase === 'correct') action.textContent = 'Continuar';
    else action.textContent = question ? 'Comprobar' : 'Continuar a la práctica';
  }

  function renderOrder() {
    orderSlots.forEach((slot, i) => {
      slot.querySelector('span').textContent = order[i]?.textContent.trim() ?? orderPrompts[i];
      slot.toggleAttribute('data-filled', Boolean(order[i]));
    });
    orderChoices.forEach((choice) => {
      choice.setAttribute('aria-disabled', String(phase !== 'answering' || order.includes(choice)));
    });
    orderUndo.disabled = phase !== 'answering' || !order.length;
  }

  function clearFeedback() {
    feedback.textContent = '';
    delete feedback.dataset.kind;
  }

  function showStep(focus = true) {
    const step = steps[index];
    steps.forEach((item) => { item.hidden = item !== step; });
    progress.value = index;
    stepLabel.textContent = 'Paso ' + (index + 1) + ' de ' + steps.length;
    clearFeedback();
    renderAction();
    if (focus) moveFocus(step.querySelector('h1'));
  }

  function finish(explanation) {
    const alreadyCompleted = firstLesson.isComplete();
    const saved = alreadyCompleted || firstLesson.complete();
    try {
      sessionStorage.removeItem(checkpointKey);
    } catch {
      // El avance definitivo se guarda con el adaptador de progreso.
    }

    index = steps.length;
    form.hidden = true;
    controls.hidden = true;
    result.hidden = false;
    progress.value = steps.length;
    stepLabel.textContent = 'Lección completada';
    document.getElementById('result-explanation').textContent = explanation;
    const points = firstLesson.points + ' puntos';
    let reward = 'Ganaste ' + points + '.';
    if (alreadyCompleted) reward = 'Tus ' + points + ' ya están registrados.';
    if (!saved) reward = 'El navegador no pudo guardar tu avance.';
    document.getElementById('result-points').textContent = reward;
    moveFocus(result.querySelector('h1'));
  }

  orderChoices.forEach((choice) => {
    choice.addEventListener('click', () => {
      if (steps[index]?.dataset.step !== 'orden' || choice.getAttribute('aria-disabled') === 'true') return;
      order.push(choice);
      orderStatus.textContent = choice.textContent.trim() + ' en la posición ' + order.length + '.';
      renderOrder();
      renderAction();
    });
  });

  orderUndo.addEventListener('click', () => {
    const removed = order.pop();
    if (!removed) return;
    orderStatus.textContent = 'Quitaste ' + removed.textContent.trim() + ' de la secuencia.';
    renderOrder();
    renderAction();
    removed.focus();
  });

  form.addEventListener('change', () => {
    if (index < steps.length) renderAction();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (index >= steps.length) return;
    const step = steps[index];
    const question = questions[step.dataset.step];
    const fieldset = step.querySelector('fieldset');

    if (phase === 'retry') {
      phase = 'answering';
      delete step.dataset.checked;
      if (fieldset) {
        fieldset.disabled = false;
        fieldset.querySelectorAll('input').forEach((input) => { input.checked = false; });
      } else {
        order.length = 0;
        orderStatus.textContent = '';
        renderOrder();
      }
      showStep();
      return;
    }

    if (!question || phase === 'correct') {
      phase = 'answering';
      index += 1;
      try {
        sessionStorage.setItem(checkpointKey, String(index));
      } catch {
        // El paso actual se conserva en memoria.
      }
      showStep();
      return;
    }

    const answer = answerFor(step);
    if (!hasAnswer(answer)) return;
    const correct = Array.isArray(answer)
      ? answer.every((value, i) => value === question.answer[i])
      : answer === question.answer;

    if (correct && index === steps.length - 1) {
      finish(question.explanation);
      return;
    }

    phase = correct ? 'correct' : 'retry';
    step.dataset.checked = phase;
    if (fieldset) fieldset.disabled = true;
    else renderOrder();
    feedback.dataset.kind = phase;
    feedback.textContent = (correct ? 'Correcto. ' : 'Revisa la respuesta. ') + question.explanation;
    progress.value = index + Number(correct);
    renderAction();
    action.focus();
  });

  form.reset();
  renderOrder();
  showStep(false);
  controls.hidden = false;
})();
