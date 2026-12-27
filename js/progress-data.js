(() => {
  // Los hitos se comparten entre estudiantes y se calculan a partir de las lecciones.
  const milestones = [
    { target: 1, name: 'Primer paso', icon: 'spark' },
    { target: 5, name: 'Aprendiz constante', icon: 'book' },
    { target: 15, name: 'Práctica técnica', icon: 'tool' },
    { target: 30, name: 'Constancia técnica', icon: 'trophy' }
  ];

  const pointsPerLesson = 10;

  function completionKey(module, lesson) {
    return 'vufox.lesson.' + module.id + '.' + lesson.id;
  }

  function completedAt(module, lesson) {
    if (!lesson.id) return null;
    try {
      const value = localStorage.getItem(completionKey(module, lesson));
      if (value === 'complete') return 0; // La primera versión guardaba la marca sin fecha.
      return Number(value) > 0 ? Number(value) : null;
    } catch {
      return null;
    }
  }

  function complete(module, lesson) {
    if (completedAt(module, lesson) !== null) return true;
    try {
      localStorage.setItem(completionKey(module, lesson), String(Date.now()));
      return true;
    } catch {
      return false;
    }
  }

  function nextLesson(module) {
    const next = module.lessons.find((lesson) => completedAt(module, lesson) === null);
    return next?.id ? next : null;
  }

  function playerPath(lesson) {
    return 'lecciones/leccion.html?id=' + encodeURIComponent(lesson.id);
  }

  function count(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }

  function percentage(completed, total) {
    return total > 0 && completed !== null ? Math.floor(completed / total * 100) : null;
  }

  function aggregate(entries, key) {
    return entries.every((entry) => entry[key] !== null)
      ? entries.reduce((sum, entry) => sum + entry[key], 0)
      : null;
  }

  // Un recuento ausente representa información pendiente. Cero es un valor válido.
  function summarize(moduleProgress) {
    const modules = window.VUFOX_MODULES.map((module) => {
      const data = moduleProgress == null
        ? { lessonCount: module.lessons.length, completedCount: module.lessons.filter((lesson) => completedAt(module, lesson) !== null).length }
        : moduleProgress?.[module.id];
      const total = count(data?.lessonCount);
      const recorded = count(data?.completedCount);
      const completed = total === 0 ? 0 : total !== null && recorded !== null
        ? Math.min(recorded, total)
        : recorded;
      return {
        ...module, total, completed, minutes: count(data?.durationMinutes),
        percent: percentage(completed, total)
      };
    });
    const total = aggregate(modules, 'total');
    const completed = aggregate(modules, 'completed');
    const achievements = milestones.map((milestone) => ({
      ...milestone,
      earned: completed !== null && completed >= milestone.target
    }));
    return {
      modules, total, completed, percent: percentage(completed, total), achievements,
      earnedCount: completed === null ? null : achievements.filter((item) => item.earned).length,
      nextAchievement: achievements.find((item) => !item.earned)
    };
  }

  function describeModule({ total, completed }) {
    if (total === 0) return 'Sin lecciones disponibles';
    if (completed === null) return 'Avance sin datos';
    if (total === null) return completed === 1 ? '1 lección completada' : completed + ' lecciones completadas';
    return completed + ' de ' + total + ' lecciones';
  }

  function formatLessons(value) {
    return value === 1 ? '1 lección' : value + ' lecciones';
  }

  window.SoinProgress = { count, summarize, describeModule, formatLessons, pointsPerLesson, completedAt, complete, nextLesson, playerPath };
})();
