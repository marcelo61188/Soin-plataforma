# Soin

Plataforma educativa para estudiantes de soporte informático en bachillerato. Sus módulos incluyen diagnóstico de equipos, mantenimiento, sistemas operativos y redes. La interfaz está hecha con HTML, CSS y JavaScript nativos; no requiere instalar dependencias.

## Estado actual

La página presenta la plataforma y ofrece formularios de inicio de sesión y registro. El formulario de inicio de sesión muestra un aviso. El de registro valida los campos y abre una vista previa del panel. La creación de cuentas, el inicio de sesión y el envío de credenciales siguen pendientes de la integración.

## Abrir la página

Abre index.html en un navegador. Mantén la estructura de carpetas para que funcionen las rutas relativas del logo, el favicon, los estilos y el JavaScript.

Para explorar el panel del estudiante, abre dashboard.html o elige **Crear cuenta** en index.html, completa el formulario con datos de prueba y pulsa **Continuar al panel**. En el menú del panel encontrarás **Ayuda**.

Para probar el guardado de Mi perfil y verlo reflejado en el panel, abre ambas páginas desde un mismo servidor estático local. Al abrir archivos HTML directamente, cada navegador decide cómo aislar el almacenamiento de esos archivos.

### Probar y añadir lecciones

Sirve la carpeta del proyecto por HTTP, por ejemplo con Live Server o con `python -m http.server 4174 --bind 127.0.0.1`. Abre `/pages/modulos/fundamentos-tic.html` desde ese servidor. La primera lección desbloquea «Impacto y acceso a las TIC». Cada lección otorga 10 puntos la primera vez que se completa en ese navegador.

Cada pregunta admite un envío. El navegador conserva la respuesta enviada al recargar o volver a abrir la lección. Durante la lección solo se indica si la respuesta fue correcta. Al finalizar se muestra el resultado y se explican las respuestas incorrectas. El avance se concede al completar la lección.

Los ocho módulos usan `pages/lecciones/leccion.html?id=…`. El catálogo define el título y el orden de cada lección. El reproductor descarga el JSON de la lección elegida al abrirla.

1. Crea `content/lecciones/<id-del-modulo>/<id-de-la-leccion>.json`. Los dos archivos de `fundamentos-tic` sirven de ejemplo. La propiedad `steps` contiene los pasos en orden. Usa `reading` para leer, `choice` para elegir una respuesta, `order` para ordenar y `match` para asociar. Cada actividad incluye su solución y una explicación.
2. En `js/dashboard-data.js`, añade ese `id` a la entrada correspondiente de `lessons`. El identificador debe ser único y estable porque también identifica el progreso guardado. Las entradas que solo tienen título aparecen en la ruta como lecciones en preparación.
3. Ejecuta `node scripts/check-site.cjs --sync-catalog` para actualizar la versión del catálogo y validar los archivos. La ruta y el reproductor usan el mismo orden para desbloquear la siguiente lección.

## Estructura

- index.html: contenido y estructura semántica de la página.
- css/styles.css: colores, componentes, distribución y adaptación a pantallas pequeñas.
- js/app.js: cambio entre formularios, visibilidad de contraseñas y validación local.
- dashboard.html: estructura del panel del estudiante.
- css/dashboard.css: diseño adaptable del panel.
- js/dashboard-data.js: catálogo de módulos académicos.
- scripts/check-site.cjs: comprobación de rutas y sincronización del catálogo con las pantallas internas.
- js/dashboard.js: presentación de módulos y progreso.
- js/progress-data.js: cálculo compartido del avance por lecciones y los hitos de logros.
- pages/mis-logros.html, css/achievements.css y js/achievements.js: colección de insignias y avance por módulo.
- js/student-layout.js: encabezado, menú, iconos y diálogos compartidos por las páginas internas.
- pages/mi-perfil.html, css/profile.css y js/profile.js: edición y vista previa del perfil.
- js/profile-data.js: catálogo de avatares y almacenamiento de preferencias del perfil.
- pages/ayuda.html y css/help.css: guía de uso y espacio para los contactos oficiales de soporte.
- pages/: secciones del panel, módulos y reproductor de lecciones.
- pages/modulos/: rutas de aprendizaje de los ocho módulos.
- assets/images/mascota.webp: ilustración de la mascota.
- assets/images/avatares.jpg: los cuatro avatares en una sola imagen optimizada.
- assets/images/logo.jpg: imagen original de la mascota usada como emblema de Soin.
- assets/icons/favicon.ico: icono de la pestaña del navegador.
- CONTRIBUTING.md: flujo de trabajo y formato de commits.
- .gitignore: archivos locales que Git debe omitir.

## Trabajar en equipo

1. Actualiza main antes de empezar.
2. Crea una rama breve para cada cambio, por ejemplo feat/registro o fix/favicon.
3. Haz un cambio acotado y revisa git status y git diff antes de confirmarlo.
4. Guarda cada avance terminado con un commit claro; evita acumular cambios de varios temas.
5. Integra los cambios revisados en main y actualiza tu rama antes de continuar.

Usa mensajes de commit en español o inglés, escritos como una acción y con un tema concreto. Ejemplos: feat: mejorar formulario de registro, fix: corregir ruta del favicon y docs: explicar el flujo de trabajo.

### Revisar el catálogo y las rutas

Ejecuta `node scripts/check-site.cjs` antes de integrar cambios. La revisión comprueba que las rutas locales existan, que cada módulo tenga su página y que todas las pantallas internas carguen la misma versión del catálogo.

Después de editar `js/dashboard-data.js`, ejecuta `node scripts/check-site.cjs --sync-catalog`. El comando actualiza las referencias del catálogo con una versión calculada a partir de su contenido, para que el navegador solicite el archivo actualizado.

## Buenas prácticas

- Conserva separados el contenido, los estilos, el comportamiento y los recursos.
- Usa nombres descriptivos y rutas relativas dentro del proyecto.
- No guardes contraseñas ni tokens en el repositorio, archivos del proyecto o navegador.
- Evita dependencias nuevas si HTML, CSS y JavaScript nativos resuelven la necesidad.
- Añade comentarios para explicar secciones o decisiones que no resulten obvias; mantén el código fácil de leer.
- Antes de integrar cambios visuales, abre la página y comprueba los formularios y el diseño en tamaños de escritorio y celular.

## Datos del panel

El panel y Mis logros usan los mismos datos de avance. La integración puede entregar `window.VufoxDashboardContext` antes de cargar la interfaz o llamar a `VufoxDashboard.render(contexto)` en el panel y `SoinAchievements.render(contexto)` en Mis logros. El contexto del panel también admite `studentName`, `streakDays` y `nextLesson`.

Cada entrada de `moduleProgress` usa el identificador del catálogo y admite `lessonCount`, `completedCount` y `durationMinutes`. Usa cero como recuento de lecciones completadas si el estudiante todavía no ha terminado ninguna en ese módulo. Si faltan recuentos, se sigue mostrando el avance de los módulos con datos y el resumen general queda pendiente.

Las insignias se desbloquean con 1, 5, 15 y 30 lecciones completadas. El catálogo de insignias está en el código y se comparte entre estudiantes. Cuando se conecte la base de datos, basta con registrar una vez cada lección completada por estudiante y contar esas lecciones por módulo. Las insignias, el porcentaje general y el próximo objetivo se calculan a partir de esos recuentos.

El panel y las páginas internas de `pages/` comparten el mismo encabezado y menú lateral. Para añadir una página interna, conserva los contenedores `dashboard-shell` y `workspace`. Carga `css/dashboard.css` y los scripts `dashboard-data.js`, `profile-data.js` y `student-layout.js` en ese orden. Usa `data-student-section` en `body` para marcar la opción activa y escribe el título con el formato «Nombre de página | Soin». La página de acceso usa su propio diseño.

Chatbot y Notificaciones se abren en barras laterales desde el menú del estudiante. Ambas barras se cierran con su botón, con la tecla Escape o con un clic fuera de ellas. Si el navegador carece de soporte para diálogos, muestra el mismo aviso en una ventana del navegador.

Las páginas de módulos están en `pages/modulos/` y comparten `css/lesson.css`. En la vista previa, **Cerrar sesión** vuelve a la pestaña **Crear cuenta**. **Seguir aprendiendo** abre la siguiente lección disponible según el progreso guardado en el navegador o lleva al catálogo cuando no queda una lección disponible.

Las páginas internas emiten el evento cancelable `vufox:navigate` al activar un enlace o un botón del menú. Una futura integración puede llamar a `preventDefault()` para gestionar la navegación. El evento incluye `destination`, `href`, `moduleId` y `nextLesson` cuando corresponda. El campo `href` queda en `null` al abrir una barra lateral.

## Preferencias del perfil

Mi perfil guarda en el navegador el nombre visible de hasta 32 caracteres, el identificador del avatar y el identificador opcional de un módulo de interés. Los avatares son recursos compartidos del proyecto. El formulario usa el adaptador de js/profile-data.js, que se puede sustituir al incorporar persistencia para cuentas.

## Conectar la autenticación

El punto de entrada del registro está en el envío de `register-panel` en js/app.js. Tras validar los campos, `openRegistrationPreview(form)` limpia el formulario y abre `dashboard.html?vista=registro`. Ese parámetro solo muestra el aviso de vista previa.

Cuando exista el servicio de autenticación, reemplaza esa llamada por el registro a través del servicio, conserva los avisos de validación y muestra los errores que devuelva. Abre el panel privado cuando el servicio confirme una sesión válida. La protección del panel y de sus datos debe comprobar la sesión en el servidor. El panel puede recibir los datos del estudiante mediante `VufoxDashboard.render(contexto)`.
