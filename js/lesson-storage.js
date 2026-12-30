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
      const stored = JSON.parse(localStorage.getItem(key));
      // Los intentos anteriores se guardaban directamente por paso.
      const saved = Number.isSafeInteger(stored?.round) ? stored : { round: 0, answers: stored ?? {} };
      if (!memory || memory.round < saved.round) return saved;
      if (memory.round > saved.round) return memory;
      return { round: saved.round, answers: { ...memory.answers, ...saved.answers } };
    } catch {
      return memory ?? { round: 0, answers: {} };
    }
  }

  function saveAttempts(lesson, run) {
    const key = attemptsKey(lesson);
    try {
      localStorage.setItem(key, JSON.stringify(run));
      pendingAttempts.delete(key);
    } catch {
      pendingAttempts.set(key, run);
    }
  }

  function requireRound(run, round) {
    if (run.round !== round) {
      const error = new Error('Hay un intento más reciente');
      error.code = 'STALE_LESSON_ROUND';
      throw error;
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
    complete({ moduleId, lessonId }, round) {
      requireRound(listAttempts({ moduleId, lessonId }), round);
      const saved = readCompletion(moduleId, lessonId);
      if (saved !== null) return { completedAt: saved, created: false };
      const completedAt = Date.now();
      localStorage.setItem(completionKey(moduleId, lessonId), String(completedAt));
      return { completedAt, created: true };
    },
    listAttempts,
    recordAttempt(lesson, round, stepIndex, attempt) {
      const run = listAttempts(lesson);
      requireRound(run, round);
      if (run.answers[stepIndex]?.title === attempt.title) return run.answers[stepIndex];
      saveAttempts(lesson, { round, answers: { ...run.answers, [stepIndex]: attempt } });
      return attempt;
    },
    restartAttempt(lesson, round) {
      const current = listAttempts(lesson);
      if (current.round > round) return current;
      requireRound(current, round);
      const next = { round: round + 1, answers: {} };
      saveAttempts(lesson, next);
      return next;
    }
  };

  // El adaptador autenticado se configura antes de cargar este script.
  const remote = window.SoinLessonAdapter;
  window.SoinLessonStorage = { adapter: remote ?? local, isLocal: !remote };
})();
