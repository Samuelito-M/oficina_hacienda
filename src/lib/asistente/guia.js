export const GUIA = [
  {
    id: 'armar',
    titulo: 'Armar el horario del mes',
    claves: { armar: 3, hacer: 1, crear: 2, llenar: 2, generar: 2, horario: 2, mes: 1, reglas: 1, automatico: 2, nuevo: 1, empezar: 1 },
    pasos: ['Abre la pestaña **Horario**.', 'Con las flechas ‹ › elige el mes.', 'Primero (paso 1) toca **Poner vacaciones y feriados** si hay alguno ese mes, así la app no pone a nadie esos días.', 'Toca **Armar el horario con las reglas**. La app pone a todos según las reglas (fines de semana, descansos y on call).', 'Revisa lo marcado en verde y cambia lo que haga falta tocando cada casa.', 'Al final toca **Guardar horario** (abajo).'],
    ir: 'horario',
    tambien: ['copiar', 'cambiar', 'guardar']
  },
  {
    id: 'copiar',
    titulo: 'Copiar el horario del mes anterior',
    claves: { copiar: 3, copia: 2, anterior: 3, pasado: 2, mismo: 1, plantilla: 2, igual: 1, repetir: 2 },
    pasos: ['Abre **Horario** y ve al mes nuevo con las flechas ‹ ›.', 'Toca **Copiar el de** (el mes anterior). La app copia semana por semana y se salta los feriados.', 'Cambia lo que sea distinto y toca **Guardar horario**.'],
    ir: 'horario',
    tambien: ['armar', 'guardar']
  },
  {
    id: 'samjr',
    titulo: 'Qué puede hacer Sam Jr.',
    claves: { sam: 3, jr: 3, ayudante: 2, puedes: 2, sabes: 2, haces: 3, hace: 1, chat: 2, asistente: 2, bot: 2, ordenes: 2, ordenar: 2, pedirle: 2 },
    pasos: ['También cambia el horario por ti. Escríbele como se lo dirías a alguien: **“Pon a Wendy AM todos los días que le toca”**, **“Quita a Mayra del 15”**, **“Cambia a Mayra por Wendy el 20”**, **“Pon a Wendy en Casa 2 del 14 al 17”**, **“Intercambia a Mayra con Marlene el fin de semana del 12”**, **“Pon a Jauna de on call el 22”**, **“Deja el on call automático”**, **“Marca el 25 como feriado”**, **“Pon una nota el 24: cena de Navidad”**, **“Mayra está de vacaciones del 21 al 24”**, **“Arma el horario de enero”**, **“Guarda el horario”**. Lo hace en el mes abierto en Horario (o el mes que nombres) y te muestra qué cambió, con botones para **Guardar** o **Deshacer**.', 'Pídele los documentos de la oficina y te los arma con los mismos datos de la app: **“Dame 2 equipos de niños de 5 a 10 años”**, **“Pásame los acuerdos de trabajo”**, **“Excel de pagos”**, **“Pásame los cambios de casa de este fin de semana”**, **“Hojas de regalos en inglés”**, **“Directorio de Casa 2”**, **“Cumpleaños de diciembre en PDF”**, **“Dame el horario de diciembre”**, **“Lista de las niñas”**, **“Reporte de ausencias del año”**.', 'Toca **⬇ Descargar** en su respuesta y el archivo queda en Descargas.', 'Para los acuerdos en Word necesita el Word del mes pasado, y para el menú el Excel de la quincena: súbelos con el clip 📎 del chat.', 'Los acuerdos usan lo que marcaste en Acuerdos (extras) y el cambio de casa las hojas marcadas en Cambio de casa.', 'También contesta con datos: quién trabaja, fines de semana de alguien, ausencias, cumpleaños, tallas y cómo va una encuesta (**“¿Quién falta por responder la encuesta?”**). Las preguntas con datos piden la clave.', 'Para cambiar cosas (armar o guardar el horario, poner ausencias) te lleva a la pantalla correcta.'],
    ir: 'inicio'
  },
  {
    id: 'continuar',
    titulo: 'Completar la última semana con el mes siguiente',
    claves: { completar: 2, semana: 2, siguiente: 3, continuacion: 3, continuar: 3, resto: 2, enero: 1, termina: 3, ultima: 2, sigue: 2 },
    pasos: ['En **Horario**, abre el mes (ya armado).', 'Marca **Completar la semana con [el mes siguiente]**. Solo sale si el mes no termina en domingo.', 'Aparecen los días del mes siguiente hasta el domingo (por ejemplo del 1 al 3 de enero), en la última semana y en la vista Mes.', 'Toca **Completar lo que falta** para que la app los llene, o elige a mano. Si pones lo mismo todo el fin de semana, se pone en los dos meses.', 'Toca **Guardar horario**: esos días se guardan en el mes siguiente, así ya están cuando lo armes. También salen en el PDF y el Excel.', 'Si no lo quieres, desmárcalo. La app recuerda lo que elegiste.'],
    ir: 'horario',
    tambien: ['armar', 'descargar']
  },
  {
    id: 'cambiar',
    titulo: 'Cambiar a una persona en un día',
    claves: { cambiar: 3, poner: 2, mover: 2, reemplazar: 3, quitar: 1, persona: 1, dia: 1, casa: 1, turno: 2, cubrir: 2, asignar: 2, elegir: 1, otro: 2, otra: 2, externo: 3, externa: 3, voluntario: 3, voluntaria: 3, escribir: 2, nombre: 1 },
    pasos: ['En **Horario**, toca la casa de ese día (en la vista **Semana** o **Mes**).', 'Marca o desmarca a las personas. Solo salen las que trabajan en esa casa.', 'Si es alguien que no está en el personal (un voluntario, un reemplazo), toca **+ Otra persona**, escribe su nombre y toca **Agregar**. Sale ese día en el horario, el PDF y el Excel, pero no cuenta para acuerdos ni reglas.', 'Si es fin de semana, deja marcado **Poner lo mismo todo el fin de semana** para no repetirlo en cada día.', 'Toca **Listo** y después **Guardar horario** (o **Actualizar horario** si ya estaba guardado).'],
    ir: 'horario',
    tambien: ['guardar', 'trabajadores']
  },
  {
    id: 'guardar',
    titulo: 'Guardar o actualizar el horario',
    claves: { guardar: 3, actualizar: 3, grabar: 2, cambios: 1, salvar: 2, perder: 1, deshacer: 2 },
    pasos: ['Cuando cambias algo en **Horario**, abajo aparece una barra.', 'Toca **Guardar horario** (o **Actualizar horario** si ya estaba guardado). Así lo ven todos.', 'Si te equivocaste, toca **Deshacer cambios** y vuelve a como estaba guardado.'],
    ir: 'horario',
    tambien: ['descargar']
  },
  {
    id: 'descargar',
    titulo: 'Descargar o imprimir el horario',
    claves: { descargar: 3, imprimir: 3, pdf: 3, excel: 2, bajar: 2, mandar: 1, enviar: 1, compartir: 1, whatsapp: 1, papel: 1 },
    pasos: ['En **Horario**, toca **Descargar**.', 'Elige **PDF para imprimir** (todo el mes en una hoja, con colores) o **Excel** (con el formato de siempre).', 'Ese mismo PDF o Excel sirve para Acuerdos y Cambio de casa.'],
    ir: 'horario',
    tambien: ['acuerdos']
  },
  {
    id: 'borrar',
    titulo: 'Borrar el horario y empezar de nuevo',
    claves: { borrar: 3, eliminar: 3, cero: 2, nuevo: 1, limpiar: 2, desde: 1, empezar: 1, rehacer: 2 },
    pasos: ['En **Horario**, toca **Borrar** (arriba).', 'Toca **Sí, borrar** para confirmar. Vuelve la pantalla de inicio con **Armar con las reglas**, **Copiar el anterior** o **Empezar en blanco**.', 'Las vacaciones y feriados que ya pusiste se quedan.'],
    ir: 'horario',
    tambien: ['armar', 'copiar']
  },
  {
    id: 'vacaciones',
    titulo: 'Poner vacaciones, ausencias o feriados',
    claves: { vacacion: 3, vacaciones: 3, feriado: 3, feriados: 3, permiso: 2, libre: 1, ausente: 2, ausencia: 3, ausencias: 3, falta: 1, enfermo: 1, festivo: 2, licencia: 3, maternidad: 3, embarazada: 2, emergencia: 2 },
    pasos: ['Si el mes todavía está vacío, ponlas en el paso 1 con **Poner ausencias y feriados**, antes de armar. Si ya está armado, toca **Ausencias y feriados** (arriba, al lado del mes).', 'Elige la persona, el **motivo** (vacaciones, médica, familiar, licencia u otro), la fecha de inicio y la última, y toca **Agregar**. Si dura varios meses (maternidad, por ejemplo) pon la fecha final real: queda fuera del horario de todos esos meses.', 'Para feriado: escribe el día y toca **Marcar**. Se guarda enseguida.', 'Para quitar una, toca **Quitar** a su lado. Si hay varias en el mes, puedes usar **Quitar todas las ausencias** del mes.', 'La app ya no pone a esa persona esos días. En el horario impreso solo sale “Vacación”; las otras ausencias no se imprimen. El motivo se ve en **Control de personal**.'],
    ir: 'horario',
    tambien: ['armar']
  },
  {
    id: 'control',
    titulo: 'Control de personal (reporte de ausencias)',
    claves: { control: 3, reporte: 3, reportes: 3, personal: 1, dias: 1, tomaron: 2, faltaron: 3, faltas: 2, anual: 2, mensual: 2, vacaciones: 1, ausencias: 2, motivo: 2, licencia: 2, maternidad: 2 },
    pasos: ['Abre la pestaña **Control de personal** (pide la clave, la misma de Niños).', 'Elige el **año** y el **periodo** (un mes o todo el año).', 'La tabla dice, por persona, cuántos días tomó de vacaciones y cuántos faltó por enfermedad o emergencia médica, familiar, licencia u otro motivo. Los días se cuentan completos, con fines de semana.', 'Toca el nombre de una persona para ver las fechas, el motivo y la nota; ahí también puedes quitar una ausencia mal anotada.', 'Para anotar algo que ya pasó, usa **Anotar una ausencia** (abajo). Lo que pones en Horario como ausencia también aparece aquí solo.', 'Toca **Descargar para Excel** o **Imprimir**.'],
    ir: 'control'
  },
  {
    id: 'notas',
    titulo: 'Poner notas u observaciones',
    claves: { nota: 3, notas: 3, observacion: 3, observaciones: 3, comentario: 2, escribir: 1, apunte: 2, aviso: 1 },
    pasos: ['Nota de un día: en **Horario** vista **Mes**, toca el lápiz ✏️ de ese día y escribe.', 'Observaciones del mes: toca **Agregar observaciones del mes** (abajo del calendario).', 'Toca **Guardar horario**. Las notas salen en el PDF y en el Excel.'],
    ir: 'horario'
  },
  {
    id: 'trabajadores',
    titulo: 'Agregar o quitar trabajadores',
    claves: { agregar: 2, nuevo: 2, nueva: 2, trabajador: 3, trabajadora: 3, empleado: 3, empleada: 3, personal: 2, quitar: 2, renuncio: 3, salio: 2, contratar: 3, auxiliar: 2, persona: 1 },
    pasos: ['En **Horario**, toca **Personal y reglas**.', 'Para agregar: escribe el nombre abajo, elige si es **Padre o madre de casa**, **Auxiliar** o **Auxiliar solo de fin de semana**, y toca **Agregar**. Después marca sus casas y su día de descanso.', 'Para quitar: toca **Quitar** en esa persona. Pasa a "Ya no trabajan" (se puede volver a poner).', 'Los cambios se pasan solos a Acuerdos y Cambio de casa. En Acuerdos → Personal solo falta poner apellidos y cédula.'],
    ir: 'horario',
    tambien: ['casasTrabajador', 'cedulas']
  },
  {
    id: 'casasTrabajador',
    titulo: 'Elegir en qué casas trabaja cada persona',
    claves: { casas: 2, casa: 1, trabaja: 1, donde: 1, puede: 1, descanso: 3, dia: 1, preferencia: 3, prefiere: 3, oncall: 1, fines: 2, finde: 2, semana: 1, entre: 1, solo: 2, alguien: 1, cuantos: 1, revez: 2, reves: 2 },
    pasos: ['En **Horario** → **Personal y reglas** → **Trabajadores**.', 'En cada persona, toca las casas donde sí trabaja (las marcadas quedan en color).', 'Elige su día de descanso, la casa que prefiere y si hace on call.', 'Si alguien trabaja distinto a los demás, usa **Fines de semana al mes** (por ejemplo 1, ninguno o todos) y **Días entre semana al mes** (todos sus días o un número, como 4; la app los reparte en el mes). Así se arma, por ejemplo, alguien que trabaja entre semana y solo 1 fin de semana, o al revés.', 'Toca **Listo**. La próxima vez que armes el horario se usa esto.'],
    ir: 'horario',
    tambien: ['reglas']
  },
  {
    id: 'reglas',
    titulo: 'Cambiar las reglas del horario',
    claves: { regla: 3, reglas: 3, cuantos: 1, findes: 2, padres: 1, auxiliares: 2, minimo: 2, cuarto: 2, extra: 1 },
    pasos: ['En **Horario** → **Personal y reglas** → pestaña **Reglas**.', 'Ahí cambias cuántos fines de semana trabajan los padres y los auxiliares, cuántos auxiliares van en cada casa y si alguien puede hacer un fin de semana más cuando falta gente.', 'Toca **Listo**.'],
    ir: 'horario',
    tambien: ['verde']
  },
  {
    id: 'oncall',
    titulo: 'Cómo funciona el on call',
    claves: { oncall: 4, llamada: 2, guardia: 2, jauna: 3, viviana: 2, defecto: 2, regla: 1 },
    pasos: ['La app pone el on call sola: si **Viviana** trabaja el viernes, queda de on call de ese viernes hasta el jueves siguiente. Las semanas que no trabaja ese viernes, queda **Jauna** (el on call por defecto).', 'Para poner a otra persona un día, toca la fila **On call** de ese día y elige. Lo que pongas a mano la app lo respeta y no lo vuelve a cambiar.', 'Para que un día vuelva a la regla, toca el on call de ese día y **Volver a lo automático**, o dile a Sam Jr.: **“deja el on call automático el 20”**.', 'El nombre del on call por defecto se cambia en **Personal y reglas** → **Reglas** → **On call por defecto**.'],
    ir: 'horario',
    tambien: ['turno']
  },
  {
    id: 'turno',
    titulo: 'Poner AM o PM al lado de un nombre',
    claves: { am: 4, pm: 4, turno: 3, manana: 2, tarde: 2, medio: 1 },
    pasos: ['En **Horario**, toca el día y la casa.', 'Al lado de cada persona marcada salen **AM** y **PM**. Toca el que corresponde.', 'Es opcional: si no marcas nada, queda como siempre. Para quitarlo, tócalo otra vez.', 'Toca **Listo** y **Guardar**. Sale una etiqueta al lado del nombre, y en el PDF y el Excel dice “Nombre (AM)”.'],
    ir: 'horario',
    tambien: ['cambiar']
  },
  {
    id: 'encuestas',
    titulo: 'Hacer una encuesta para los trabajadores',
    claves: { encuesta: 4, encuestas: 4, formulario: 4, forms: 3, cuestionario: 3, seccion: 2, votacion: 3, votar: 2, opinion: 2, preguntar: 2, preguntas: 2, respuestas: 2, resultados: 2, qr: 3, link: 1, almuerzo: 1 },
    pasos: ['Ve a **Control de personal** y toca **Encuestas** (pide la clave).', 'Escoge **Almuerzo navideño** (de ejemplo) o **En blanco**. Toca una pregunta para editarla: hay respuesta corta, párrafo, opción múltiple, casillas, desplegable, escala, estrellas, cuadrículas, fecha y hora.', 'Con **+ Pregunta**, **+ Título y descripción** y **+ Sección** armas la encuesta. Con secciones puedes mandar a cada uno a una parte distinta según lo que responda (“Ir a sección según respuesta”). Usa **Vista previa** para probarla.', 'En **Configuración** escoges **Con nombre** o **Anónima**, la fecha límite, el mensaje al terminar, el color, y si es un **cuestionario** con puntos.', 'Toca **Guardar y abrir**. Sale el link y un QR: toca **Mandar por WhatsApp**, **Copiar link** o **Imprimir QR** para pegarlo en la pared.', 'Los trabajadores responden desde su celular sin clave. Los resultados los ves aquí, con barras, quién falta y **Descargar Excel**.', 'Cuando ya no quieras más respuestas toca **Cerrar encuesta**. También puedes preguntarme: **“¿Cómo va la encuesta?”** o **“¿Quién falta por responder la encuesta?”**.', 'No pidas datos delicados (cédulas, diagnósticos, temas de los niños): el link lo puede abrir cualquiera que lo tenga.'],
    ir: 'control'
  },
  {
    id: 'reportes',
    titulo: 'Reporte diario de los niños (puntos y colores)',
    claves: { reporte: 3, reportes: 4, diario: 3, puntos: 3, color: 2, colores: 2, psicologos: 4, psicologo: 4, ficha: 3, fichas: 3, positivo: 2, negativo: 2, conducta: 3, comportamiento: 3, informe: 2 },
    pasos: ['Ve a **Reportes** (pide la clave).', 'Abre **Links y claves**: pon una clave para las casas y otra para los psicólogos, y manda cada link por **WhatsApp**. La clave dásela aparte.', 'Con el **link de las casas**, los padres de casa y auxiliares llenan cada día el reporte de cada niño: puntos (el color sale solo), por qué perdió puntos, lo positivo, lo negativo, observaciones y si recibió ficha de la escuela. Se puede llenar hasta las 9:00 del día siguiente.', 'Con el **link de reportes**, tu jefa y los psicólogos ven solo esta sección: **Hoy**, **Por niño**, **Por casa** y **Avisos**, y sacan el **Informe semanal** o mensual en PDF o Excel.', 'Si alguien deja de trabajar, cambia la clave en **Links y claves** y dale la nueva solo a los que siguen.', 'Todo queda en la hoja de Google, en la pestaña **Reportes diarios**.'],
    ir: 'reportes'
  },
  {
    id: 'conteo',
    titulo: 'Ver cuántos fines de semana trabaja cada persona',
    claves: { conteo: 4, contar: 3, cuantos: 1, fines: 2, findes: 2, cada: 2, todos: 1 },
    pasos: ['En **Horario**, abre el mes.', 'Abajo toca **Conteo de fines de semana**.', 'Sale cada persona con el número de fines de semana y cuáles son (por ejemplo **Tania 2**: sáb 5–dom 6, sáb 12–dom 13), separados en auxiliares y padres de casa.', 'También puedes preguntarme: **“Dame el conteo de fines de semana”** o **“¿Cuántos fines trabaja cada uno en diciembre?”**.'],
    ir: 'horario',
    tambien: ['verde']
  },
  {
    id: 'verde',
    titulo: 'Qué significa lo marcado en verde',
    claves: { verde: 3, revisar: 3, revision: 3, marcado: 2, significa: 2, falta: 2, aviso: 2, avisos: 2, alerta: 2, check: 2, checklist: 3, palomita: 2, visto: 2, vistos: 2 },
    pasos: ['Lo verde no es un error: son cosas para que revises.', 'Por ejemplo, una casa donde falta alguien, una persona en dos lugares o alguien que hace un fin de semana más.', 'Toca lo marcado para elegir a alguien, o déjalo así si está bien.', 'Arriba, en **cosas para revisar**, marca la casilla de cada una cuando ya la viste: se quita de la lista y quedan solo las que faltan. Si te equivocas, toca **Volver a mostrar las que ya vi**.'],
    ir: 'horario',
    tambien: ['cambiar']
  },
  {
    id: 'acuerdos',
    titulo: 'Hacer los acuerdos de fin de semana',
    claves: { acuerdo: 3, acuerdos: 3, word: 2, contrato: 2, pago: 1, firmar: 1, papeles: 1 , doble: 2, cara: 2, imprimir: 1, separacion: 2, separar: 1},
    pasos: ['Abre la pestaña **Acuerdos**.', 'En **Horario del mes** sube el PDF o Excel, o toca **usa el horario guardado en la pestaña Horario**.', 'En **Acuerdos del mes pasado** sube el Word del mes pasado (sirve de modelo).', 'Los fijos salen solos. Toca un nombre para agregar o quitar extras.', 'Toca **Descargar Word**. Para contabilidad está **Excel de pagos**.', 'Si un auxiliar trabaja más de 3 fines de semana, sale un **aviso** arriba para que lo revises.', 'Para imprimir a doble cara deja marcada la casilla **ordenar el Word por persona**: cada persona sale con todos sus fines de semana juntos, en el mismo orden del Word del mes pasado, y empieza en una hoja nueva (si termina en página impar, se pone una página en blanco después).'],
    ir: 'acuerdos',
    tambien: ['cedulas', 'pagos']
  },
  {
    id: 'cedulas',
    titulo: 'Poner apellidos y cédula de un trabajador',
    claves: { cedula: 3, cedulas: 3, apellido: 3, apellidos: 3, nombre: 1, completo: 2, documento: 1, identidad: 2 },
    pasos: ['En **Acuerdos**, abre **Personal** (abajo).', 'En la fila de la persona escribe **Apellidos y nombres** y la **Cédula**.', 'Se guarda solo. Si entraste con la clave, queda guardado en Google para todas las computadoras.'],
    ir: 'acuerdos',
    tambien: ['acuerdos', 'trabajadores']
  },
  {
    id: 'pagos',
    titulo: 'Excel de pagos para contabilidad',
    claves: { excel: 2, pagos: 3, pago: 3, contabilidad: 3, plata: 2, dinero: 2, cuanto: 1, pagar: 3, monto: 2 },
    pasos: ['En **Acuerdos**, con el horario y el Word ya subidos, toca **Excel de pagos**.', 'Sale el resumen por persona y el detalle de cada fin de semana.'],
    ir: 'acuerdos'
  },
  {
    id: 'cambiocasa',
    titulo: 'Hacer las hojas de cambio de casa',
    claves: { cambiocasa: 4, hojas: 2, hoja: 2, tutor: 2, entrega: 1, imprimir: 1 },
    pasos: ['Abre la pestaña **Cambio de casa**.', 'Sube el horario (o usa el guardado en la pestaña Horario).', 'Elige el **fin de semana**. Ya vienen marcadas las casas donde no están los padres de casa.', 'Toca **Imprimir** o **Descargar PDF**.'],
    ir: 'casas'
  },
  {
    id: 'menu',
    titulo: 'Arreglar el menú del nutricionista',
    claves: { menu: 4, comida: 3, nutricionista: 3, cocina: 3, almuerzo: 2, cena: 2, desayuno: 2, ortografia: 2, firma: 2, firmas: 2, doctor: 2, cantidades: 2 },
    pasos: ['Abre la pestaña **Menú**.', 'En **Menú de la quincena** sube el Excel como lo llena cocina.', 'La app quita las cantidades y todo lo que diga “en casa” o “casero”, pone la bebida en las cenas y corrige la ortografía.', 'Toca **Descargar Excel**. Sale con una sola hoja: el menú en una página, con las firmas de Jauna Reeger (coordinadora) y del doctor abajo. Las otras hojas se quitan.', 'Si una palabra sale mal, agrégala en **Palabras que corrige**.'],
    ir: 'menu'
  },
  {
    id: 'ninoNuevo',
    titulo: 'Agregar o editar un niño',
    claves: { agregar: 2, nino: 2, ninos: 2, nuevo: 2, nueva: 2, editar: 3, datos: 1, ficha: 3, registrar: 3, llego: 2 },
    pasos: ['Abre la pestaña **Niños** (con la clave).', 'Toca **Agregar niño**, o toca un niño de la lista para editarlo.', 'Llena nombre, casa, cumpleaños, tallas y lo demás. Puedes ponerle foto.', 'Toca **Guardar**.'],
    ir: 'ninos',
    tambien: ['tallas', 'fotosSubir']
  },
  {
    id: 'tallas',
    titulo: 'Ver o imprimir las tallas',
    claves: { talla: 3, tallas: 3, zapatos: 2, ropa: 2, americana: 2, ecuador: 2, medida: 2 },
    pasos: ['En **Niños**, toca **Tallas**.', 'Elige si las quieres en **Ecuador**, **Americana** o **Ambas**.', 'Para cambiar la talla de un niño, toca su nombre y edita **Tallas**.'],
    ir: 'ninos'
  },
  {
    id: 'regalos',
    titulo: 'Hojas de regalos, lista, directorio y cumpleaños',
    claves: { regalo: 3, regalos: 3, documento: 2, documentos: 2, lista: 2, directorio: 3, padrino: 2, navidad: 2, imprimir: 1 },
    pasos: ['En **Niños**, toca **Documentos**.', 'Elige **Lista**, **Hojas de regalos**, **Directorio** o **Cumpleaños**.', 'En tallas elige Ecuador, Americana o Ambas y descarga el PDF.'],
    ir: 'ninos'
  },
  {
    id: 'equipos',
    titulo: 'Separar a los niños por equipos',
    claves: { equipo: 3, equipos: 3, grupo: 2, grupos: 2, separar: 3, dividir: 2, edades: 2, hombres: 2, mujeres: 2 },
    pasos: ['En **Niños**, toca **Equipos**.', 'Elige quiénes participan y cuántos equipos quieres, o separa por **Niñas y niños**, **Edad** o **Casa**.', 'Puedes repartir niños y niñas parejo y separar hermanos. Después descarga o imprime los grupos.'],
    ir: 'ninos'
  },
  {
    id: 'fotosSubir',
    titulo: 'Subir fotos de los niños',
    claves: { foto: 3, fotos: 3, subir: 2, album: 3, imagen: 2, imagenes: 2, drive: 2, caras: 2, carpeta: 1 },
    pasos: ['En **Niños**, toca **Fotos** → **Subir fotos** y elige las fotos (muchas a la vez).', 'La app reconoce a los niños. Revisa los nombres: los que dicen “¿Nombre?” no está segura. Toca una cara para corregir o **+ Agregar niño**.', 'Toca **Guardar en Drive**. Cada foto va a la carpeta de cada niño (Casa → Niño).'],
    ir: 'ninos',
    tambien: ['fotosVer']
  },
  {
    id: 'fotosZip',
    titulo: 'Subir muchas fotos o un zip',
    claves: { zip: 7, muchas: 6, masivo: 6, cientos: 6, mil: 6, comprimido: 6, monton: 6, foto: 2, fotos: 2, subir: 1, carpeta: 1 },
    pasos: ['En **Niños** → **Fotos** → **Subir fotos**, toca **Subir un zip** o **Subir una carpeta**.', 'La app revisa las fotos una por una y **guarda solas en Drive** las que reconoce con seguridad. Arriba ves cuántas van.', 'Puedes **Pausar** y **Seguir**. Si se cierra la página, vuelve a elegir el mismo zip: sigue donde quedó y no repite fotos.', 'Al final revisa solo las que apartó (“No está segura” y “No reconoció a nadie”) y toca **Guardar en Drive**.'],
    ir: 'ninos',
    tambien: ['fotosSubir', 'fotosVer']
  },
  {
    id: 'fotosVer',
    titulo: 'Ver o corregir las fotos de un niño',
    claves: { ver: 2, fotos: 3, album: 3, corregir: 2, equivocada: 2, borrar: 1, sale: 1, quien: 1 },
    pasos: ['En **Niños** → **Fotos** → **Álbum**, elige al niño en **Ver fotos de**.', 'Toca una foto para verla grande.', 'Ahí puedes **Cambiar quién sale**, **Abrir en Drive** o **Borrar**.'],
    ir: 'ninos'
  },
  {
    id: 'clave',
    titulo: 'La clave para entrar',
    claves: { clave: 3, contrasena: 3, password: 3, entrar: 2, olvide: 2, acceso: 2, sesion: 2, bloqueado: 2 },
    pasos: ['Niños, Horario e Inicio piden la clave de la Hacienda.', 'El aparato la recuerda 30 días.', 'Si no la sabes o no funciona, pídela a Sam. Después de varios intentos fallidos se bloquea 15 minutos.'],
    ir: 'inicio'
  },
  {
    id: 'celular',
    titulo: 'Tener la app en el celular',
    claves: { celular: 3, telefono: 3, instalar: 3, iphone: 3, android: 3, icono: 2, app: 1, movil: 3 },
    pasos: ['Abre la página de la app en el celular.', 'En Android (Chrome): toca ⋮ y luego **Instalar app**.', 'En iPhone (Safari): toca Compartir y luego **Agregar a inicio**.', 'Queda con su ícono como cualquier app.'],
    ir: 'inicio'
  },
  {
    id: 'inicio',
    titulo: 'Qué muestra la pantalla de Inicio',
    claves: { inicio: 3, semana: 1, resumen: 2, pendiente: 2, pendientes: 2, toca: 1, principal: 2 },
    pasos: ['**Inicio** muestra lo de esta semana: quién trabaja el fin de semana, los acuerdos, qué casas necesitan cambio de casa, cumpleaños y si falta el horario del próximo mes.', 'Los botones te llevan directo a hacer cada cosa.'],
    ir: 'inicio'
  },
  {
    id: 'copiaSeguridad',
    titulo: 'Copia de seguridad',
    claves: { copia: 2, seguridad: 3, respaldo: 3, backup: 3, recuperar: 3, perdi: 2, borre: 2 },
    pasos: ['Cada domingo Google guarda solo una copia de toda la hoja en la carpeta **Copias de Oficina Hacienda** de Drive (quedan las 8 últimas).', 'En **Inicio** sale si la copia está al día.', 'Si algo se borró, pídele a Sam que lo recupere de la copia.'],
    ir: 'inicio'
  }
];

export const EJEMPLOS = ['Pon a Wendy AM todos los días que le toca', 'Quita a Mayra del 15', 'Dame 2 equipos de niños de 5 a 10 años', 'Pásame los acuerdos de trabajo', 'Pásame los cambios de casa de este fin de semana', '¿Quién trabaja este fin de semana?', '¿Cuántos fines de semana trabaja Myriam en diciembre?', 'Dame el conteo de fines de semana', '¿Cómo va la encuesta?', 'Dame la lista de las niñas', 'Dame el horario de diciembre', '¿Quién está de on call esta semana?', '¿Qué días trabaja Myriam este mes?', '¿Cuándo cumple Mikaela?', '¿Qué talla de zapatos tiene Ana?', '¿Cómo armo el horario?', '¿Cómo hago los acuerdos?', '¿Qué casas necesitan cambio de casa?'];

const EN = {
  armar: { titulo: 'Build the monthly schedule', pasos: ['Open the **Horario** (Schedule) tab.', 'Use the ‹ › arrows to pick the month.', 'First (step 1) tap **Poner vacaciones y feriados** (Add vacations and holidays) if there are any that month, so the app won’t place anyone on those days.', 'Tap **Armar el horario con las reglas** (Build with the rules). The app places everyone by the rules (weekends, days off and on call).', 'Check what is marked in green and change what you need by tapping each house.', 'At the end tap **Guardar horario** (Save schedule) at the bottom.'] },
  copiar: { titulo: "Copy last month's schedule", pasos: ['Open **Horario** and go to the new month with the ‹ › arrows.', 'Tap **Copiar el de** (Copy last month). It copies week by week and skips holidays.', 'Change what is different and tap **Guardar horario** (Save schedule).'] },
  samjr: { titulo: 'What Sam Jr. can do', pasos: ['He also changes the schedule for you. Write it like you’d tell someone: **“Put Wendy on AM every day she works”**, **“Remove Mayra on the 15th”**, **“Replace Mayra with Wendy on the 20th”**, **“Put Jauna on call on the 22nd”**, **“Mark the 25th as a holiday”**, **“Save the schedule”**. He works on the month open in Horario (or the month you name), shows what changed, and gives you **Save** and **Undo** buttons.', 'Ask for the office documents and he makes them with the same app data: **“Make 2 teams of kids ages 5 to 10”**, **“Send me the work agreements”**, **“Payments Excel”**, **“House change sheets for this weekend”**, **“Gift sheets in English”**, **“Directory of Casa 2”**, **“December birthdays PDF”**, **“Download the December schedule”**, **“List of the girls”**, **“Absence report for the year”**.', 'Tap **⬇ Download** in his answer and the file goes to Downloads.', 'For the agreements Word he needs last month’s Word, and for the menu the fortnight Excel: upload them with the chat’s 📎 clip.', 'Agreements use what you marked in Acuerdos (extras) and house change uses the sheets marked in Cambio de casa.', 'He also answers with data: who works, someone’s weekends, absences, birthdays and sizes. Data questions ask for the password.', 'To change things (build or save the schedule, add absences) he takes you to the right screen.'] },
  continuar: { titulo: 'Complete the last week with the next month', pasos: ['In **Horario**, open the month (already built).', 'Check **Completar la semana con [next month]** (Complete the week with next month). It only shows if the month doesn’t end on a Sunday.', 'The next month’s days up to Sunday appear (for example January 1 to 3), in the last week and in the Month view.', 'Tap **Completar lo que falta** (Fill what’s missing) so the app fills them, or choose by hand. If you put the same for the whole weekend, it goes in both months.', 'Tap **Guardar horario** (Save): those days are saved in the next month, so they’re there when you build it. They also show in the PDF and Excel.', 'If you don’t want it, uncheck it. The app remembers your choice.'] },
  cambiar: { titulo: 'Change who works on a day', pasos: ['In **Horario**, tap the house on that day (in **Semana** week view or **Mes** month view).', 'Check or uncheck people. Only people who work in that house show up.', 'If it’s someone who isn’t on the staff list (a volunteer, a substitute), tap **+ Otra persona** (Another person), type the name and tap **Agregar** (Add). They show that day in the schedule, the PDF and the Excel, but don’t count for agreements or rules.', 'On weekends, leave **Poner lo mismo todo el fin de semana** (Same for the whole weekend) checked so you don’t repeat it each day.', 'Tap **Listo** (Done) and then **Guardar horario** (or **Actualizar horario** if it was already saved).'] },
  guardar: { titulo: 'Save or update the schedule', pasos: ['When you change something in **Horario**, a bar appears at the bottom.', 'Tap **Guardar horario** (Save) or **Actualizar horario** (Update) if it was already saved. That way everyone sees it.', 'If you made a mistake, tap **Deshacer cambios** (Undo changes) to go back to the saved version.'] },
  descargar: { titulo: 'Download or print the schedule', pasos: ['In **Horario**, tap **Descargar** (Download).', 'Choose **PDF para imprimir** (the whole month on one page, with colors) or **Excel** (the usual format).', 'That same PDF or Excel works for Acuerdos and Cambio de casa.'] },
  borrar: { titulo: 'Delete the schedule and start over', pasos: ['In **Horario**, tap **Borrar** (Delete) at the top.', 'Tap **Sí, borrar** (Yes, delete) to confirm. The start screen comes back with **Armar con las reglas**, **Copiar el anterior** or **Empezar en blanco** (blank).', 'Vacations and holidays you already entered are kept.'] },
  control: { titulo: 'Staff control (absence report)', pasos: ['Open the **Control de personal** (Staff control) tab (it asks for the password, the same one as Niños).', 'Pick the **year** and the **period** (one month or the whole year).', 'The table shows, per person, how many vacation days they took and how many days they missed for a medical emergency, family reason, leave or other reason. Days are counted in full, weekends included.', 'Tap a person’s name to see the dates, reason and note; you can also remove an entry that was entered wrong.', 'To record something that already happened, use **Anotar una ausencia** (Record an absence) at the bottom. Absences added in Horario show up here by themselves.', 'Tap **Descargar para Excel** (Download for Excel) or **Imprimir** (Print).'] },
  vacaciones: { titulo: 'Add vacations, absences or holidays', pasos: ['If the month is still empty, add them in step 1 with **Poner ausencias y feriados** (Add absences and holidays), before building. If it is already built, tap **Ausencias y feriados** at the top, next to the month.', 'Pick the person, the **reason** (vacation, medical, family, leave or other), the first and last date, and tap **Agregar** (Add). If it lasts several months (maternity, for example) enter the real last date: they stay out of the schedule for all those months.', 'Holiday: type the day and tap **Marcar** (Mark). It saves right away.', 'To remove one, tap **Quitar** (Remove) next to it. If there are several in the month, use **Quitar todas las ausencias** (Remove all absences).', 'The app won’t place that person on those days. The printed schedule only shows “Vacación” (vacation); other absences are not printed. The reason is visible in **Control de personal**.'] },
  notas: { titulo: 'Add notes or remarks', pasos: ['Note for a day: in **Horario**, **Mes** (month) view, tap the pencil ✏️ on that day and type.', 'Remarks for the month: tap **Agregar observaciones del mes** (below the calendar).', 'Tap **Guardar horario**. Notes show up in the PDF and Excel.'] },
  trabajadores: { titulo: 'Add or remove workers', pasos: ['In **Horario**, tap **Personal y reglas** (Staff and rules).', 'To add: type the name at the bottom, choose **Padre o madre de casa** (house parent), **Auxiliar** (aide) or **Auxiliar solo de fin de semana** (weekend aide), and tap **Agregar** (Add). Then mark their houses and day off.', 'To remove: tap **Quitar** (Remove) on that person. They move to "Ya no trabajan" (no longer working) and can be put back.', 'Changes flow to Acuerdos and Cambio de casa automatically. In Acuerdos → Personal you only add last names and ID number.'] },
  casasTrabajador: { titulo: 'Choose which houses each person works in', pasos: ['In **Horario** → **Personal y reglas** → **Trabajadores** (Workers).', 'For each person, tap the houses where they work (selected ones are colored).', 'Choose their day off, preferred house, and whether they do on call.', 'If someone works differently from the rest, use **Fines de semana al mes** (Weekends per month: e.g. 1, none or all) and **Días entre semana al mes** (Weekdays per month: all their days or a number like 4; the app spreads them over the month). For example, someone who works weekdays and only 1 weekend, or the other way around.', 'Tap **Listo** (Done). It is used the next time you build the schedule.'] },
  reglas: { titulo: 'Change the schedule rules', pasos: ['In **Horario** → **Personal y reglas** → **Reglas** (Rules) tab.', 'There you set how many weekends house parents and aides work, how many aides each house needs, and whether someone can do an extra weekend when people are short.', 'Tap **Listo** (Done).'] },
  oncall: { titulo: 'How on call works', pasos: ['The app fills in on call by itself: if **Viviana** works on Friday, she is on call from that Friday through the next Thursday. On weeks she doesn’t work that Friday, **Jauna** is on call (the default).', 'To put someone else on a day, tap that day’s **On call** row and choose. Whatever you set by hand, the app keeps.', 'To send a day back to the rule, tap its on call and **Volver a lo automático** (back to automatic), or tell Sam Jr.: **“set on call back to automatic on the 20th”**.', 'The default on-call name is changed in **Personal y reglas** → **Reglas** → **On call por defecto**.'] },
  turno: { titulo: 'Put AM or PM next to a name', pasos: ['In **Horario**, tap the day and the house.', 'Next to each ticked person you’ll see **AM** and **PM**. Tap the right one.', 'It’s optional: if you don’t pick anything, it stays as always. Tap it again to remove it.', 'Tap **Listo** and **Guardar**. A small tag shows next to the name, and the PDF and Excel say “Name (AM)”.'] },
  reportes: { titulo: 'Kids’ daily report (points and colors)', pasos: ['Go to **Reportes** (it asks for the password).', 'Open **Links y claves**: set one password for the houses and another for the psychologists, and send each link by **WhatsApp**. Give the password separately.', 'With the **houses link**, house parents and aides fill in each kid’s report every day: points (the color comes out by itself), why they lost points, the positive, the negative, notes and whether they got a school slip. It can be filled until 9:00 the next day.', 'With the **reports link**, your boss and the psychologists only see this section: **Hoy**, **Por niño**, **Por casa** and **Avisos**, and download the weekly or monthly report as PDF or Excel.', 'If someone stops working here, change the password in **Links y claves** and give the new one only to those who stay.', 'Everything is saved in the Google Sheet, in the **Reportes diarios** tab.'] },
  encuestas: { titulo: 'Make a survey for the staff', pasos: ['Go to **Control de personal** and tap **Encuestas** (it asks for the password).', 'Pick **Almuerzo navideño** (example) or **En blanco** (blank).', 'Tap a question to edit it: short answer, paragraph, multiple choice, checkboxes, dropdown, scale, stars, grids, date and time. Add sections to send people to different parts depending on their answer, and use **Vista previa** to try it.', 'In **Configuración** choose named or anonymous, deadline, final message, color, and quiz mode with points.', 'Tap **Guardar y abrir**. You get a link and a QR code: tap **Mandar por WhatsApp**, **Copiar link** or **Imprimir QR**.', 'Staff answer from their phones without a password. You see the results here, with bars, who is missing and **Descargar Excel**.', 'When you want no more answers tap **Cerrar encuesta**. You can also ask me: **“How is the survey going?”** or **“Who hasn’t answered the survey?”**.', 'Don’t ask for sensitive data (ID numbers, diagnoses, anything about the kids): anyone with the link can open it.'] },
  conteo: { titulo: 'See how many weekends each person works', pasos: ['In **Horario**, open the month.', 'At the bottom tap **Conteo de fines de semana** (weekend count).', 'Each person shows with their number of weekends and which ones (for example **Tania 2**: Sat 5–Sun 6, Sat 12–Sun 13), split into assistants and house parents.', 'You can also ask me: **“Weekend count”** or **“How many weekends does everyone work in December?”**.'] },
  verde: { titulo: 'What the green marks mean', pasos: ['Green is not an error: it is something to check.', 'For example a house missing someone, a person in two places, or someone doing an extra weekend.', 'Tap it to pick someone, or leave it if it’s fine.', 'At the top, in **cosas para revisar** (things to check), tick each one once you’ve seen it: it leaves the list so only the rest remain. If you made a mistake, tap **Volver a mostrar las que ya vi** (show the ones I saw again).'] },
  acuerdos: { titulo: 'Make the weekend agreements', pasos: ['Open the **Acuerdos** (Agreements) tab.', 'In **Horario del mes** upload the PDF or Excel, or tap **usa el horario guardado en la pestaña Horario** (use the saved schedule).', 'In **Acuerdos del mes pasado** upload last month’s Word file (used as the template).', 'Fixed staff are added automatically. Tap a name to add or remove extras.', 'Tap **Descargar Word** (Download Word). For accounting there is **Excel de pagos** (Payments Excel).', 'If an assistant works more than 3 weekends, a **warning** shows at the top so you can check it.', 'To print double-sided, keep **ordenar el Word por persona** (sort the Word by person) checked: each person comes with all their weekends together, in the same order as last month’s Word, and starts on a new sheet (if they end on an odd page, a blank page is added after).'] },
  cedulas: { titulo: "Add a worker's last name and ID number", pasos: ['In **Acuerdos**, open **Personal** (at the bottom).', 'In that person’s row type **Apellidos y nombres** (full name) and **Cédula** (ID number).', 'It saves by itself. If you entered the password, it’s saved in Google for every computer.'] },
  pagos: { titulo: 'Payments Excel for accounting', pasos: ['In **Acuerdos**, with the schedule and Word uploaded, tap **Excel de pagos** (Payments Excel).', 'You get a summary per person and the detail of each weekend.'] },
  cambiocasa: { titulo: 'Make the house change sheets', pasos: ['Open the **Cambio de casa** (House change) tab.', 'Upload the schedule (or use the one saved in Horario).', 'Choose the **weekend**. Houses without their house parents are already checked.', 'Tap **Imprimir** (Print) or **Descargar PDF**.'] },
  menu: { titulo: "Fix the nutritionist's menu", pasos: ['Open the **Menú** tab.', 'In **Menú de la quincena** upload the Excel as the kitchen fills it.', 'The app removes amounts and anything that says “en casa” (homemade), adds the drink to dinners and fixes spelling.', 'Tap **Descargar Excel**. It comes out with just one sheet: the menu on one page, with the signatures of Jauna Reeger (coordinator) and the doctor at the bottom. The other sheets are removed.', 'If a word comes out wrong, add it in **Palabras que corrige** (Words it fixes).'] },
  ninoNuevo: { titulo: 'Add or edit a child', pasos: ['Open the **Niños** (Kids) tab (with the password).', 'Tap **Agregar niño** (Add child), or tap a child in the list to edit.', 'Fill in name, house, birthday, sizes and the rest. You can add a photo.', 'Tap **Guardar** (Save).'] },
  tallas: { titulo: 'See or print sizes', pasos: ['In **Niños**, tap **Tallas** (Sizes).', 'Choose **Ecuador**, **Americana** (US) or **Ambas** (Both).', 'To change a child’s size, tap their name and edit **Tallas**.'] },
  regalos: { titulo: 'Gift sheets, list, directory and birthdays', pasos: ['In **Niños**, tap **Documentos** (Documents).', 'Choose **Lista** (List), **Hojas de regalos** (Gift sheets), **Directorio** (Directory) or **Cumpleaños** (Birthdays).', 'For sizes choose Ecuador, Americana (US) or Ambas (Both) and download the PDF.'] },
  equipos: { titulo: 'Split the kids into teams', pasos: ['In **Niños**, tap **Equipos** (Teams).', 'Choose who participates and how many teams, or split by **Niñas y niños** (girls and boys), **Edad** (age) or **Casa** (house).', 'You can balance boys and girls and separate siblings. Then download or print the groups.'] },
  fotosSubir: { titulo: "Upload the kids' photos", pasos: ['In **Niños**, tap **Fotos** → **Subir fotos** (Upload photos) and choose the photos (many at once).', 'The app recognizes the kids. Check the names: the ones with “¿Name?” it isn’t sure about. Tap a face to fix it or **+ Agregar niño** (add child).', 'Tap **Guardar en Drive** (Save to Drive). Each photo goes to each child’s folder (House → Child).'] },
  fotosZip: { titulo: 'Upload lots of photos or a zip', pasos: ['In **Niños** → **Fotos** → **Subir fotos**, tap **Subir un zip** (upload a zip) or **Subir una carpeta** (upload a folder).', 'The app goes through the photos one by one and **saves to Drive by itself** the ones it recognizes for sure. You see the count at the top.', 'You can **Pausar** (pause) and **Seguir** (continue). If the page closes, pick the same zip again: it continues where it left off and doesn’t repeat photos.', 'At the end check only the ones it set aside (“No está segura” and “No reconoció a nadie”) and tap **Guardar en Drive**.'] },
  fotosVer: { titulo: "See or fix a child's photos", pasos: ['In **Niños** → **Fotos** → **Álbum**, pick the child in **Ver fotos de** (See photos of).', 'Tap a photo to see it big.', 'There you can **Cambiar quién sale** (change who is in it), **Abrir en Drive** (open in Drive) or **Borrar** (delete).'] },
  clave: { titulo: 'The password', pasos: ['Niños, Horario and Inicio ask for the Hacienda password.', 'The device remembers it for 30 days.', 'If you don’t know it or it doesn’t work, ask Sam. After several wrong tries it locks for 15 minutes.'] },
  celular: { titulo: 'Get the app on your phone', pasos: ['Open the app’s page on your phone.', 'Android (Chrome): tap ⋮ and then **Install app**.', 'iPhone (Safari): tap Share and then **Add to Home Screen**.', 'It gets its own icon like any app.'] },
  inicio: { titulo: 'What the Home screen shows', pasos: ['**Inicio** (Home) shows this week: who works the weekend, the agreements, which houses need a house change, birthdays, and whether next month’s schedule is missing.', 'The buttons take you straight to each task.'] },
  copiaSeguridad: { titulo: 'Backup', pasos: ['Every Sunday Google saves a full copy of the spreadsheet in the **Copias de Oficina Hacienda** folder in Drive (the last 8 are kept).', '**Inicio** (Home) shows whether the backup is up to date.', 'If something was deleted, ask Sam to restore it from the copy.'] }
};
for (const a of GUIA) a.en = EN[a.id];

export const EJEMPLOS_EN = ['Put Wendy on AM every day she works', 'Make 2 teams of kids ages 5 to 10', 'Send me the work agreements', 'House change sheets for this weekend', 'Who works this weekend?', 'How many weekends does Myriam work in December?', 'Weekend count for everyone', 'Give me a list of the girls', 'Download the December schedule', 'Who is on call this week?', 'What days does Myriam work this month?', "When is Mikaela's birthday?", "What's Ana's shoe size?", 'How do I build the schedule?', 'How do I make the agreements?', 'Which houses need a house change?'];
