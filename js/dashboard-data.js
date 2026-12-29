// El orden de las lecciones define la ruta. Un id activa el archivo JSON de la lección.
window.VUFOX_MODULES = [
  {
    id: 'fundamentos-tic',
    title: 'Fundamentos de las Tecnologías de la Información y la Comunicación',
    icon: 'book',
    description: 'Componentes, periféricos y su función en un equipo.',
    lessons: [
      { id: 'de-las-primeras-computadoras-a-la-nube', title: "De las primeras computadoras a la nube" },
      { id: 'impacto-y-acceso-a-las-tic', title: "Impacto y acceso a las TIC" },
      { id: 'hardware-y-flujo-de-informacion', title: "Hardware y flujo de información" },
      { id: 'software-de-sistema-aplicacion-y-desarrollo', title: "Software de sistema, aplicación y desarrollo" },
      { id: 'elegir-un-equipo-segun-la-tarea', title: "Elegir un equipo según la tarea" },
      { id: 'archivos-y-administracion-basica', title: "Archivos y administración básica" },
      { id: 'electricidad-y-logica-en-el-equipo', title: "Electricidad y lógica en el equipo" },
      { id: 'redes-y-recorrido-de-los-datos', title: "Redes y recorrido de los datos" },
      { id: 'organizar-proteger-y-compartir-informacion', title: "Organizar, proteger y compartir información" },
      { id: 'caso-integrador-de-una-biblioteca-escolar', title: "Caso integrador de una biblioteca escolar" }
    ]
  },
  {
    id: 'pensamiento-computacional',
    title: 'Pensamiento Computacional y Resolución de Problemas',
    icon: 'brain',
    description: 'Métodos para dividir problemas y ordenar el diagnóstico.',
    lessons: [
      { id: 'descomponer-un-problema', title: "Descomponer un problema" },
      { id: 'proposiciones-y-tablas-de-verdad', title: "Proposiciones y tablas de verdad" },
      { id: 'conjuntos-para-organizar-incidencias', title: "Conjuntos para organizar incidencias" },
      { id: 'binario-decimal-octal-y-hexadecimal', title: "Binario, decimal, octal y hexadecimal" },
      { id: 'diagramas-de-flujo-y-pseudocodigo', title: "Diagramas de flujo y pseudocódigo" },
      { id: 'programar-condiciones-y-repeticiones', title: "Programar condiciones y repeticiones" },
      { id: 'listas-matrices-y-objetos', title: "Listas, matrices y objetos" },
      { id: 'casos-de-prueba-y-depuracion', title: "Casos de prueba y depuración" },
      { id: 'interfaces-con-validacion-y-accesibilidad', title: "Interfaces con validación y accesibilidad" },
      { id: 'proyecto-de-clasificacion-de-tickets', title: "Proyecto de clasificación de tickets" }
    ]
  },
  {
    id: 'ciudadania-digital',
    title: 'Ética, Legislación y Ciudadanía Digital',
    icon: 'scale',
    description: 'Privacidad, uso responsable y cuidado de los datos.',
    lessons: [
      { id: 'decisiones-eticas-en-soporte', title: "Decisiones éticas en soporte" },
      { id: 'huella-digital-y-convivencia', title: "Huella digital y convivencia" },
      { id: 'autoria-citas-y-atribucion', title: "Autoría, citas y atribución" },
      { id: 'licencias-de-contenidos-y-software', title: "Licencias de contenidos y software" },
      { id: 'datos-personales-y-datos-sensibles', title: "Datos personales y datos sensibles" },
      { id: 'formularios-permisos-e-incidentes-de-privacidad', title: "Formularios, permisos e incidentes de privacidad" },
      { id: 'proteccion-de-cuentas-y-dispositivos', title: "Protección de cuentas y dispositivos" },
      { id: 'mensajes-sospechosos-y-verificacion-de-fuentes', title: "Mensajes sospechosos y verificación de fuentes" },
      { id: 'inclusion-sesgos-y-participacion-digital', title: "Inclusión, sesgos y participación digital" },
      { id: 'caso-integrador-de-una-campana-escolar', title: "Caso integrador de una campaña escolar" }
    ]
  },
  {
    id: 'sistemas-operativos',
    title: 'Sistemas operativos y aplicaciones',
    icon: 'monitor',
    description: 'Instalación, configuración y solución de errores de software.',
    lessons: [
      { id: 'que-hace-un-sistema-operativo', title: "Qué hace un sistema operativo" },
      { id: 'requisitos-versiones-y-compatibilidad', title: "Requisitos, versiones y compatibilidad" },
      { id: 'usuarios-permisos-y-administracion-basica', title: "Usuarios, permisos y administración básica" },
      { id: 'preparar-una-instalacion-y-un-respaldo', title: "Preparar una instalación y un respaldo" },
      { id: 'particiones-y-sistemas-de-archivos', title: "Particiones y sistemas de archivos" },
      { id: 'instalar-y-validar-en-un-entorno-de-practica', title: "Instalar y validar en un entorno de práctica" },
      { id: 'aplicaciones-paquetes-y-controladores', title: "Aplicaciones, paquetes y controladores" },
      { id: 'actualizar-con-piloto-y-recuperacion', title: "Actualizar con piloto y recuperación" },
      { id: 'procesos-registros-y-rendimiento', title: "Procesos, registros y rendimiento" },
      { id: 'caso-integrador-de-migracion-del-aula', title: "Caso integrador de migración del aula" }
    ]
  },
  {
    id: 'electricidad-electronica',
    title: 'Fundamentos básicos de Electricidad y electrónica',
    icon: 'spark',
    description: 'Magnitudes eléctricas, componentes y principios de los circuitos.',
    lessons: [
      { title: "Reconocer riesgos eléctricos" },
      { title: "Voltaje, corriente y resistencia" },
      { title: "Circuitos, esquemas y tipos de corriente" },
      { title: "Serie y paralelo" },
      { title: "Resistores, diodos, capacitores y transistores" },
      { title: "Interpretar voltaje y continuidad" },
      { title: "Potencia, energía y carga de un UPS" },
      { title: "Protecciones, puesta a tierra e inspección" },
      { title: "Lógica digital y circuitos de señalización" },
      { title: "Caso integrador de revisión del laboratorio" }
    ]
  },
  {
    id: 'mantenimiento',
    title: 'Mantenimiento preventivo y correctivo',
    icon: 'tool',
    description: 'Cuidado de equipos, prevención y diagnóstico de fallas.',
    lessons: [
      { id: 'prevenir-fallas-y-corregir-problemas', title: "Prevenir fallas y corregir problemas" },
      { id: 'inspeccion-e-inventario-del-aula', title: "Inspección e inventario del aula" },
      { id: 'limpieza-externa-y-proteccion-antiestatica', title: "Limpieza externa y protección antiestática" },
      { id: 'ventilacion-y-calentamiento', title: "Ventilación y calentamiento" },
      { id: 'mantenimiento-de-software-y-respaldo', title: "Mantenimiento de software y respaldo" },
      { id: 'diagnostico-de-fallas-con-hipotesis', title: "Diagnóstico de fallas con hipótesis" },
      { id: 'energia-video-y-arranque', title: "Energía, video y arranque" },
      { id: 'almacenamiento-memoria-y-traslado', title: "Almacenamiento, memoria y traslado" },
      { id: 'reparar-sustituir-o-escalar', title: "Reparar, sustituir o escalar" },
      { id: 'caso-integrador-de-un-aula-con-fallas-repetidas', title: "Caso integrador de un aula con fallas repetidas" }
    ]
  },
  {
    id: 'redes',
    title: 'Redes y conectividad',
    icon: 'network',
    description: 'Conexiones, configuración y diagnóstico de problemas de red.',
    lessons: [
      { title: "Alcance y topología de una red" },
      { title: "Switch, router y punto de acceso" },
      { title: "Cableado, medios y estado del enlace" },
      { title: "IPv4, máscara y puerta de enlace" },
      { title: "DHCP y DNS en el aula" },
      { title: "Protocolos y recorrido de una solicitud" },
      { title: "Cobertura y acceso Wi‑Fi" },
      { title: "Segmentación y acceso seguro" },
      { title: "Diagnóstico de conectividad por alcance" },
      { title: "Caso integrador de red para un laboratorio" }
    ]
  },
  {
    id: 'soporte-tecnico',
    title: 'Soporte Técnico Informático',
    icon: 'headset',
    description: 'Registro de incidencias, atención y resolución de problemas.',
    lessons: [
      { title: "Recepción de una solicitud de soporte" },
      { title: "Registrar y clasificar un ticket" },
      { title: "Prioridad según impacto y urgencia" },
      { title: "Guía de diagnóstico y pruebas de bajo impacto" },
      { title: "Elegir atención presencial o remota" },
      { title: "Intervención controlada y alternativa temporal" },
      { title: "Escalar con evidencia y conservar el seguimiento" },
      { title: "Validar y cerrar con el usuario" },
      { title: "Documentación útil y prevención de recurrencias" },
      { title: "Caso integrador de mesa de ayuda escolar" }
    ]
  }
];
