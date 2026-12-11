export interface ClosureTestItem {
  id: string;
  number: number;
  title: string;
  question: string;
  criterion: string;
}

export const CLOSURE_TESTS: ClosureTestItem[] = [
  {
    id: "prueba_1_deslinde",
    number: 1,
    title: "Prueba del deslinde",
    question: "¿El narrador muestra los hechos sin explicar la moral ni juzgar a los personajes?",
    criterion: "Elimina toda sentencia explicativa o moraleja implícita al cierre del párrafo.",
  },
  {
    id: "prueba_2_sustraccion",
    number: 2,
    title: "Prueba de la sustracción emocional",
    question: "¿La emoción surge de un gesto, un objeto o una omisión, y no de un adjetivo que la nombra?",
    criterion: "Sustituye fórmulas como «sintió una profunda tristeza» por acciones observables.",
  },
  {
    id: "prueba_3_lexico",
    number: 3,
    title: "Prueba de limpieza léxica y calcos",
    question: "¿Están depurados los falsos cognados, calcos administrativos y posesivos redundantes?",
    criterion: "Revisa honradez/honrado, suponer, pero, porque, biblioteca, con el tiempo y posesivos en partes del cuerpo.",
  },
  {
    id: "prueba_4_ritmo",
    number: 4,
    title: "Prueba de cadencia y bandas rítmicas",
    question: "¿Alterna la escena oraciones breves (8–15 palabras), medias (15–24) y largas (25–35) sin monotonía?",
    criterion: "Evita cadenas de tres o más oraciones de igual extensión o períodos que superen las 35 palabras sin respiro.",
  },
  {
    id: "prueba_5_dialogo",
    number: 5,
    title: "Prueba de diálogo y ortotipografía RAE",
    question: "¿Usan los diálogos raya larga «—», comillas angulares «» y verbos de habla sobrios?",
    criterion: "Reemplaza guiones cortos, comillas inglesas, tildes obsoletas (sólo, guión) y verbos teatrales (musitó, espetó).",
  },
  {
    id: "prueba_6_cliche",
    number: 6,
    title: "Prueba de cero prosa de plástico",
    question: "¿Queda algún cliché, gerundio adjetivo o acumulación de adverbios en -mente?",
    criterion: "Suprime frases hechas («silencio ensordecedor»), gerundios de posterioridad o adjetivos («conteniendo») y rellenos.",
  },
];

export const MANUAL_SECTIONS = {
  vozYPilares: [
    {
      section: "§1",
      title: "Estética de la «narrativa de deslinde»",
      body: "Narrar consiste en deslindar con precisión lo que ocurre frente a la conciencia del personaje, sin invadir el terreno del lector con sermones, explicaciones psicológicas ni moralejas. La escena basta cuando cada detalle está puesto en su sitio exacto.",
    },
    {
      section: "§2",
      title: "Emoción por sustracción",
      body: "Cuanto más honda es la tensión, más austera debe volverse la frase. En lugar de nombrar el miedo, la culpa o la nostalgia, se registra la vacilación de una mano, el silencio después de una pregunta o el objeto que cambia de lugar.",
    },
    {
      section: "§11",
      title: "Instrucción base del taller",
      body: "Preservar la voz y la intención del autor, pulir hacia la precisión sintáctica y la economía verbal, acatar la norma panhispánica de la RAE y la ASALE, y erradicar toda prosa de plástico, cliché o fórmula burocrática.",
    },
  ],
  lexicoYCalcos: [
    {
      avoid: "honestidad / honesto (por sinceridad o rectitud)",
      prefer: "honradez / honrado / franqueza",
      ref: "§3",
    },
    {
      avoid: "asumir (por dar por hecho)",
      prefer: "suponer / dar por sentado",
      ref: "§3",
    },
    {
      avoid: "no obstante / sin embargo (en narración ágil)",
      prefer: "pero / aunque",
      ref: "§3",
    },
    {
      avoid: "dado que / puesto que / debido a que",
      prefer: "porque / ya que",
      ref: "§3",
    },
    {
      avoid: "su mano, sus ojos, su bolsillo (posesivo redundante)",
      prefer: "la mano, los ojos, el bolsillo",
      ref: "§3",
    },
    {
      avoid: "eventualmente (calco de eventually)",
      prefer: "con el tiempo / al final / tarde o temprano",
      ref: "§8",
    },
    {
      avoid: "librería (calco de library)",
      prefer: "biblioteca / archivo",
      ref: "§8",
    },
    {
      avoid: "carpeta conteniendo informes (gerundio adjetivo)",
      prefer: "carpeta con informes / carpeta que contenía informes",
      ref: "§5–§6",
    },
    {
      avoid: "musitó / espetó / inquirió / farfulló",
      prefer: "dijo / preguntó / respondió (o acción física sin verbo de habla)",
      ref: "§4",
    },
    {
      avoid: "silencio ensordecedor / escalofrío le recorrió la espalda",
      prefer: "imagen concreta y singular ligada a la escena",
      ref: "§5",
    },
  ],
  ritmoYDialogos: [
    {
      section: "§6",
      title: "Raya de diálogo y comillas angulares",
      body: "Las intervenciones de diálogo se abren siempre con raya larga (—) pegada a la primera palabra. Los incisos del narrador llevan raya de apertura pegada al inciso y raya de cierre si el parlamento continúa. Las citas breves y títulos internos emplean comillas angulares («»).",
    },
    {
      section: "§7",
      title: "Acentuación vigente de la RAE (2010)",
      body: "Se escriben sin tilde «solo» (incluso con valor adverbial), los pronombres demostrativos («este», «ese», «aquel» y sus variantes) y los monosílabos ortográficos con diptongo o triptongo («guion», «truhan», «fui», «fue», «dio», «vio»).",
    },
    {
      section: "§9",
      title: "Bandas rítmicas de la oración",
      body: "El pulso narrativo combina oraciones breves (8–15 palabras) para impacto o corte, medias (15–24 palabras) como columna vertebral narrativa y largas (25–35 palabras) para despliegue descriptivo o cadencia reflexiva.",
    },
  ],
};
