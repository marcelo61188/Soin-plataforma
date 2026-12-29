(() => {
  const moduleLessons = window.VUFOX_MODULES;
  const pendingAttempts = new Map();
  const completionKey = (moduleId, lessonId) => 'vufox.lesson.' + moduleId + '.' + lessonId;
  const attemptsKey = ({ moduleId, lessonId }) => 'vufox.lesson-attempts.' + moduleId + '.' + lessonId + '.v1';

  function readCompletion(moduleId, lessonId) {
    try {
      const value = localStorage.getItem(completionKey(moduleId, lessonId));
      if (value === 'complete') return 0; // Marca de la primera versión.
      const time = Number(value);
      return Number.isSafeInteger(time) && time > 0 ? time : null;
    } catch {
      return null;
    }
  }

  function listAttempts(lesson) {
    const key = attemptsKey(lesson);
    const memory = pendingAttempts.get(key);
    try {
      return { ...JSON.parse(localStorage.getItem(key)), ...memory };
    } catch {
      return { ...memory };
    }
  }

  const local = {
    listCompletions() {
      const rows = [];
      for (const module of moduleLessons) {
        for (const lesson of module.lessons) {
          if (!lesson.id) continue;
          const completedAt = readCompletion(module.id, lesson.id);
          if (completedAt !== null) rows.push({ lessonId: lesson.id, completedAt });
        }
      }
      return rows;
    },
    complete({ moduleId, lessonId }) {
      const saved = readCompletion(moduleId, lessonId);
      if (saved !== null) return { completedAt: saved, created: false };
      const completedAt = Date.now();
      localStorage.setItem(completionKey(moduleId, lessonId), String(completedAt));
      return { completedAt, created: true };
    },
    listAttempts,
    recordAttempt(lesson, stepIndex, attempt) {
      const attempts = listAttempts(lesson);
      if (attempts[stepIndex]?.title === attempt.title) return attempts[stepIndex];
      attempts[stepIndex] = attempt;
      const key = attemptsKey(lesson);
      try {
        localStorage.setItem(key, JSON.stringify(attempts));
        pendingAttempts.delete(key);
      } catch {
        pendingAttempts.set(key, attempts);
      }
      return attempt;
    }
  };

  // El adaptador autenticado se configura antes de cargar este script.
  const remote = window.SoinLessonAdapter;
  window.SoinLessonStorage = { adapter: remote ?? local, isLocal: !remote };
})();
