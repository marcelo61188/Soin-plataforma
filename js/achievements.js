(() => {
  const { count, summarize, describeModule, formatLessons, observe } = window.SoinProgress;
  const byId = (id) => document.getElementById(id);
  const badgeTemplate = byId('badge-template');
  const moduleTemplate = byId('module-progress-template');
  const weekday = new Intl.DateTimeFormat('es-EC', { weekday: 'short' });
  const dayLabel = new Intl.DateTimeFormat('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
  const streakMilestones = [
    { target: 3, name: 'En ritmo', icon: 'flame' },
    { target: 7, name: 'Una semana', icon: 'flame' },
    { target: 14, name: 'Dos semanas', icon: 'flame' },
    { target: 30, name: 'Constancia diaria', icon: 'trophy' }
  ];
  let currentContext;

  function formatDays(days) {
    return days === null ? '—' : days + (days === 1 ? ' día' : ' días');
  }

  function renderBadge(milestone, current, nextAchievement, description) {
    const card = badgeTemplate.content.firstElementChild.cloneNode(true);
    const progress = milestone.earned ? milestone.target : Math.min(current ?? 0, milestone.target);
    const next = current !== null && milestone === nextAchievement;
    card.dataset.state = milestone.earned ? 'earned' : next ? 'next' : 'pending';
    card.querySelector('use').setAttribute('href', '#i-' + milestone.icon);
    card.querySelector('h3').textContent = milestone.name;
    card.querySelector('.badge-target').textContent = description;
    card.querySelector('.track span').style.width = (progress / milestone.target * 100) + '%';

    let status = current === null ? 'Seguimiento pendiente' : progress + ' de ' + milestone.target;
    if (milestone.earned) status = 'Insignia obtenida';
    else if (next) status = 'Siguiente meta · ' + status;
    card.querySelector('.badge-status').textContent = status;
    return card;
  }

  function renderModule(module) {
    const item = moduleTemplate.content.firstElementChild.cloneNode(true);
    const link = item.querySelector('a');
    link.href = './modulos/' + module.id + '.html';
    link.dataset.moduleId = module.id;
    item.querySelector('use').setAttribute('href', '#i-' + module.icon);
    item.querySelector('strong').textContent = module.title;
    item.querySelector('.module-progress-text').textContent = describeModule(module);
    item.querySelector('.module-chart-track').style.setProperty('--module-segments', Math.max(1, Math.min(module.total ?? 1, 16)));
    item.querySelector('.track span').style.width = (module.percent ?? 0) + '%';
    return item;
  }

  function formatDateKey(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + month + '-' + day;
  }

  function renderWeek(activeDates) {
    const today = new Date();
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
      const marked = activeDates === null ? null : activeDates.has(formatDateKey(date));
      const item = document.createElement('li');
      item.dataset.state = marked === null ? 'pending' : marked ? 'active' : 'inactive';
      if (index === 6) item.setAttribute('aria-current', 'date');
      item.title = dayLabel.format(date);
      const shortDay = document.createElement('span');
      shortDay.className = 'streak-day-label';
      shortDay.setAttribute('aria-hidden', 'true');
      shortDay.textContent = weekday.format(date).replace('.', '');
      const symbol = document.createElement('span');
      symbol.className = 'streak-day-mark';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = marked === null ? '–' : marked ? '✓' : '·';
      const description = document.createElement('span');
      description.className = 'achievements-sr-only';
      description.textContent = item.title + '. ' + (marked === null ? 'Sin datos' : marked ? 'Día de estudio' : 'Sin actividad');
      item.append(shortDay, symbol, description);
      return item;
    });
    byId('streak-activity').replaceChildren(...days);
  }

  function renderStreak(context) {
    const current = count(context?.streakDays);
    const best = count(context?.bestStreakDays);
    const record = Math.max(current ?? 0, best ?? 0);
    const activeDates = Array.isArray(context?.streakActiveDates) ? new Set(context.streakActiveDates) : null;
    byId('streak-current').textContent = formatDays(current);
    byId('streak-best').textContent = formatDays(best === null ? null : record);
    byId('streak-status').textContent = activeDates === null ? 'El historial aparecerá cuando se habiliten las rachas.' : '✓ Día de estudio registrado';
    renderWeek(activeDates);

    const badges = streakMilestones.map((milestone) => ({ ...milestone, earned: record >= milestone.target }));
    const next = badges.find((milestone) => !milestone.earned);
    byId('streak-badge-list').replaceChildren(...badges.map((milestone) => renderBadge(milestone, current, next,
      'Alcanza una racha de ' + formatDays(milestone.target) + '.')));
  }

  // La integración puede volver a llamar a render al recibir los datos del estudiante.
  function render(context) {
    currentContext = context;
    const progress = summarize(context?.moduleProgress);
    const { modules, total, completed, percent, achievements, earnedCount, nextAchievement } = progress;
    byId('achievement-ring').style.setProperty('--achievement-progress', (percent ?? 0) + '%');
    byId('achievement-percent').textContent = percent === null ? '—' : percent + '%';
    let totalLabel = describeModule(progress);
    if (total > 0) {
      totalLabel = completed === null ? formatLessons(total) + ' en el catálogo' : totalLabel + ' completadas';
    }
    byId('achievement-total').textContent = totalLabel;
    byId('achievements-status').textContent = completed === null
      ? 'El avance aparecerá cuando haya datos de todas tus lecciones.'
      : earnedCount + ' de ' + achievements.length + ' insignias obtenidas';
    byId('badge-list').replaceChildren(...achievements.map((milestone) => renderBadge(milestone, completed, nextAchievement,
      'Completa ' + formatLessons(milestone.target) + ' en total.')));
    byId('module-progress-list').replaceChildren(...modules.map(renderModule));
    renderStreak(context);
  }

  window.SoinAchievements = { render };
  currentContext = window.VufoxDashboardContext;
  observe(() => render(currentContext));
})();
