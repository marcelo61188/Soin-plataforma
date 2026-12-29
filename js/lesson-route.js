(() => {
  const route = document.querySelector('[data-module]');
  const module = window.VUFOX_MODULES.find(({ id }) => id === route.dataset.module);
  const { completedAt, nextLesson, playerPath, pointsPerLesson, observe } = window.SoinProgress;

  function render(availableProgress) {
    const next = nextLesson(module);
    const rows = [];
    let count = 0;
    let lastCompleted;
    for (const lesson of module.lessons) {
      const done = completedAt(module, lesson) !== null;
      if (done) {
        count++;
        lastCompleted = lesson;
      }
      const row = document.createElement('li');
      const available = done || lesson === next;
      const title = document.createElement(available ? 'a' : 'strong');
      title.textContent = lesson.title;
      if (available) title.href = '../' + playerPath(lesson);
      if (lesson.id) {
        const group = document.createElement('div');
        const status = document.createElement('span');
        if (availableProgress) status.textContent = done ? 'Completada' : available ? 'Disponible' : 'Completa la lección anterior para desbloquearla';
        group.append(title, status);
        row.append(group);
      } else {
        row.append(title);
      }
      rows.push(row);
    }
    route.querySelector('.course-route').replaceChildren(...rows);
    const progress = route.querySelector('progress');
    progress.max = module.lessons.length;
    progress.value = count;
    route.querySelector('[data-course-count]').textContent = availableProgress
      ? count + ' de ' + module.lessons.length + ' lecciones completadas'
      : 'No se pudo cargar tu avance. Recarga la página para volver a intentarlo.';
    route.querySelector('[data-lesson-points]').textContent = !availableProgress ? '' : module.lessons.some((lesson) => lesson.id)
      ? count * pointsPerLesson + ' puntos' : 'Lecciones en preparación';
    const start = route.querySelector('[data-lesson-start]');
    const target = next || lastCompleted;
    start.href = target ? '../' + playerPath(target) : '#ruta';
    start.querySelector('span').textContent = !target ? 'Ver la ruta' : !next ? 'Repasar la lección'
      : count ? 'Continuar con la lección ' + (module.lessons.indexOf(next) + 1) : 'Empezar la lección';
  }

  observe(render);
})();
