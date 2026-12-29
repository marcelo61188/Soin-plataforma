(() => {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function control(text) {
    const button = element('button', 'flow-visual-button', text);
    button.type = 'button';
    return button;
  }

  function panel(title) {
    const section = element('section', 'flow-visual');
    section.append(element('h2', '', title));
    return section;
  }

  function scanning(step, body) {
    const section = panel('Explora el recorrido del documento');
    const image = element('img', 'flow-scan-image');
    image.src = '../../assets/images/lecciones/escaneo-de-documentos.jpg';
    image.alt = 'Una hoja en el escáner y su vista previa en el monitor del equipo.';
    image.width = 680;
    image.height = 348;
    image.loading = 'lazy';
    image.decoding = 'async';
    const controls = element('div', 'flow-visual-controls');
    const description = element('p', 'flow-visual-note');
    description.setAttribute('role', 'status');
    const buttons = step.concepts.map(({ label }, index) => {
      const button = control(label);
      button.addEventListener('click', () => select(index));
      controls.append(button);
      return button;
    });
    function select(selected) {
      buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === selected)));
      description.replaceChildren(element('span', '', step.concepts[selected].text));
    }
    select(0);
    section.append(image, controls, description);
    body.append(section);
  }

  function circuit(body) {
    const section = panel('Compara los recorridos');
    section.classList.add('flow-circuit');
    const controls = element('div', 'flow-visual-controls');
    const series = control('Serie');
    const parallel = control('Paralelo');
    const switchLabel = element('label', 'flow-circuit-switch');
    const switchInput = element('input');
    switchInput.type = 'checkbox';
    switchLabel.append(switchInput, 'Abrir el interruptor');
    controls.append(series, parallel, switchLabel);

    const sketch = element('div', 'flow-circuit-sketch');
    sketch.innerHTML = `
      <svg viewBox="0 0 448 204" role="img" aria-label="Esquema con una fuente, un interruptor y dos resistores.">
        <path class="flow-circuit-common" d="M48 55V162H212 M236 162H400V55 M212 139V185 M236 148V176"/>
        <g class="flow-circuit-upper">
          <path d="M48 55H104 M153 55H204"/>
          <circle cx="104" cy="55" r="4"/><circle cx="153" cy="55" r="4"/>
          <path data-switch d="M104 55H153"/>
          <rect x="204" y="43" width="60" height="24" rx="3"/>
          <g data-layout="series">
            <path d="M264 55H310 M368 55H400"/>
            <rect x="310" y="43" width="58" height="24" rx="3"/>
          </g>
          <path data-layout="parallel" d="M264 55H400"/>
        </g>
        <g data-layout="parallel" class="flow-circuit-lower">
          <path d="M48 109H204 M264 109H400"/>
          <rect x="204" y="97" width="60" height="24" rx="3"/>
          <circle cx="48" cy="109" r="4"/><circle cx="400" cy="109" r="4"/>
        </g>
        <text x="184" y="156">+</text>
        <text x="249" y="156">−</text>
      </svg>`;
    const layouts = sketch.querySelectorAll('[data-layout]');
    const blade = sketch.querySelector('[data-switch]');
    const description = element('p', 'flow-visual-note');
    description.setAttribute('role', 'status');
    let mode = 'series';
    const notes = {
      series: ['Hay un solo camino cerrado. La corriente pasa por los dos resistores.',
        'El único camino quedó abierto. No circula corriente por ninguno de los resistores.'],
      parallel: ['Las dos ramas están cerradas. La corriente se reparte entre ellas.',
        'La rama superior quedó abierta. La inferior conserva su recorrido y sigue conduciendo.']
    };

    function update() {
      const open = switchInput.checked;
      section.dataset.mode = mode;
      section.toggleAttribute('data-open', open);
      series.setAttribute('aria-pressed', String(mode === 'series'));
      parallel.setAttribute('aria-pressed', String(mode === 'parallel'));
      layouts.forEach((layout) => layout.toggleAttribute('hidden', layout.dataset.layout !== mode));
      blade.setAttribute('d', open ? 'M104 55L150 32' : 'M104 55H153');
      description.replaceChildren(element('span', '', notes[mode][Number(open)]));
    }
    series.addEventListener('click', () => { mode = 'series'; update(); });
    parallel.addEventListener('click', () => { mode = 'parallel'; update(); });
    switchInput.addEventListener('change', update);
    update();
    section.append(controls, sketch, description);
    body.append(section);
  }

  window.SoinLessonVisuals = { scanning, circuit };
})();
