export interface ClosureTestItem {
  id: string;
  number: number;
  group: "pasadas" | "control" | "personal";
  code: string;
  title: string;
  question: string;
  criterion: string;
}

export const CLOSURE_TESTS: ClosureTestItem[] = [
  {
    id: "pasada_1_interes",
    number: 1,
    group: "pasadas",
    code: "Pasada 1",
    title: "El interés y el mapa de la pérdida",
    question: "¿Está claro qué se pierde en esta escena, quién lo pierde y cuándo lo sabe?",
    criterion: "Cap. 2.1 y 16.1: si la pérdida no tiene nombre, casa y hora (E-3), falta materia, no estilo.",
  },
  {
    id: "pasada_2_detalle",
    number: 2,
    group: "pasadas",
    code: "Pasada 2",
    title: "El detalle verificable",
    question: "¿Se sustituyó cada adjetivo y adverbio que nombra la emoción por un hecho o un objeto concreto?",
    criterion: "E-1, E-2, E-13, E-14: quita «profundo», «desgarrador», «tristemente» y escribe el hecho que los justificaba.",
  },
  {
    id: "pasada_3_contencion",
    number: 3,
    group: "pasadas",
    code: "Pasada 3",
    title: "La contención",
    question: "¿Se eliminaron los llantos pedidos, gritos y fórmulas como «no pudo evitar»?",
    criterion: "E-15 y E-23: sustituye el llanto por una acción menor con las manos (cerrar una puerta, contar billetes, servir café).",
  },
  {
    id: "pasada_4_subrayado",
    number: 4,
    group: "pasadas",
    code: "Pasada 4",
    title: "Cero subrayado ni defensa del personaje",
    question: "¿Se borraron las frases que indican qué sentir o defienden al personaje?",
    criterion: "E-8, E-11 y Cap. 14.2: elimina «y así», «comprendió que», «fue entonces cuando» y toda compasión del narrador.",
  },
  {
    id: "pasada_5_ritmo",
    number: 5,
    group: "pasadas",
    code: "Pasada 5",
    title: "Ritmo y lectura en voz alta",
    question: "¿Se leyó en voz alta y alterna frases largas con cortes breves después del golpe?",
    criterion: "E-16, E-25 y Cap. 13.5: donde el aliento se acabe, corta; después del golpe, punto y aparte.",
  },
  {
    id: "pasada_6_honradez",
    number: 6,
    group: "pasadas",
    code: "Pasada 6",
    title: "Honradez del dato y norma panhispánica",
    question: "¿Están verificados cada dato, la ortotipografía RAE (— y «») y el uso sin cursiva del español de Guatemala?",
    criterion: "E-4, E-29 y G-8: el léxico regional es riqueza; la ortografía regional no existe.",
  },
  {
    id: "pasada_7_final",
    number: 7,
    group: "pasadas",
    code: "Pasada 7",
    title: "El final que no explica",
    question: "¿Termina la escena antes del clímax o en un gesto/objeto sin moraleja?",
    criterion: "E-20, E-30 y Cap. 13.12: si al final parece faltar emoción, quita una frase; casi siempre falta sitio.",
  },
  {
    id: "control_extraño",
    number: 8,
    group: "control",
    code: "Prueba 1",
    title: "La prueba del extraño y del día siguiente",
    question: "¿Alguien ajeno puede contar qué pasó con un detalle concreto, y el pasaje sigue conmoviendo tras una noche?",
    criterion: "E-27, E-28 y Cap. 16.2: si solo contestan «qué triste», hubo sentimentalismo, no conmoción.",
  },
  {
    id: "control_personal_18",
    number: 9,
    group: "personal",
    code: "Cap. 18",
    title: "Inventario de vicios personales",
    question: "¿Se vigilaron «con esa…» (máx. 2/libro), «sintió», «todavía no sabía» (máx. 1/libro) y las máximas del narrador?",
    criterion: "Cap. 18.7: pasa las máximas a boca de personaje y comprueba que las escenas centrales no estén resumidas.",
  },
];

export const MANUAL_SECTIONS = {
  vozYGuatemala: [
    {
      section: "Cap. 1",
      title: "Cinco cualidades y tres preguntas antes de una frase",
      body: "Todo escrito se sostiene en precisión, adecuación, economía («lo que no suma, resta»), ritmo y responsabilidad. Antes de dar por buena una frase: ¿qué dice exactamente?, ¿quién la puede decir?, ¿qué le pide al lector? La emoción no se añade: se desprende.",
    },
    {
      section: "Cap. 2",
      title: "El mapa de la pérdida",
      body: "La emoción de un relato se calcula sobre una pérdida concreta (una casa, un nombre, una costumbre). Tres columnas ordenan el efecto: qué se pierde, quién lo sabe y cuándo lo sabe (lector antes = angustia; personaje antes = sorpresa; ambos a la vez = dolor compartido).",
    },
    {
      section: "Cap. 3",
      title: "Voz propia: contraste de deslinde y sobriedad",
      body: "El contraste «no X, sino Y» aclara y desmarca; el punto y coma se mantiene vivo; la primera persona es contenida (sin «a mi juicio» ni «en mi humilde opinión»). En narrativa, el cierre conceptual cede el lugar a un gesto, un objeto o una frase que no explica nada.",
    },
    {
      section: "Cap. 4",
      title: "El español de Guatemala como decisión (G-1 a G-10)",
      body: "El léxico regional entra cuando entra el lugar (G-1) y se escribe en redonda, sin cursiva ni comillas de disculpa (G-3). La primera aparición se explica con la escena, nunca con paréntesis (G-4); en diálogo el personaje no traduce (G-5). El voseo va completo y con sus tildes: «vos tenés», «mirá», «fijate» (G-9). La fórmula rectora: el léxico regional es riqueza; la ortografía regional no existe (G-8).",
    },
  ],
  reglaDeOroYRecursos: [
    {
      section: "Cap. 12",
      title: "Regla de oro: la emoción se administra, no se pide",
      body: "Pedir emoción es escribir «fue desgarrador» o «se le partió el alma». Administrarla es poner al lector ante un hecho pequeño y exacto y dejarlo solo con él. La intensidad es inversamente proporcional a las palabras que la nombran; el llanto del personaje sustituye al del lector; el narrador no se compadece; la escena se corta antes del clímax.",
    },
    {
      section: "Cap. 13",
      title: "Los doce recursos que obran",
      body: "1) Detalle concreto y gratuito. 2) Contención. 3) Lo que no se dice. 4) El cuerpo antes que el adjetivo. 5) Frase corta después de la larga. 6) Mirada limitada del narrador. 7) Objeto testigo (tres apariciones). 8) Escena medida en minutos, no resumen de años. 9) Repetición con variación. 10) Punto de vista del que no entiende. 11) Humor antes como contrapeso. 12) Final que no explica.",
    },
    {
      section: "Cap. 14",
      title: "Las doce averías que arruinan la escena",
      body: "Sentimentalismo, subrayado, lágrima pedida, adjetivo/adverbio emocional, intensificadores («muy», «absolutamente»), moraleja final, resumen en lugar de escena, personaje que explica su dolor, víctima sin sombra, música de fondo (series de tres o cadencia de anuncio), signos/puntos suspensivos para dar pena y detalle falso.",
    },
  ],
  treintaReglas: [
    {
      grupo: "Sobre el material (E-1 a E-6)",
      reglas: [
        "E-1. Escribe lo que se puede ver, oír, tocar u oler; el sentimiento va detrás.",
        "E-2. Toda escena emotiva necesita un objeto que exista fuera de la emoción.",
        "E-3. Si la pérdida no tiene nombre, casa y hora, todavía no hay escena.",
        "E-4. No inventes precisión que no tienes.",
        "E-5. Prefiere lo pequeño perdido a lo grande amenazado.",
        "E-6. La muerte de muchos no conmueve; la de uno, con nombre y zapatos, sí.",
      ],
    },
    {
      grupo: "Sobre el narrador (E-7 a E-12)",
      reglas: [
        "E-7. Decide quién mira y desde dónde, y no lo cambies a mitad de la escena.",
        "E-8. El narrador puede tener voz, opinión y humor; no puede compadecer.",
        "E-9. No adelantes lo que el personaje sentirá: cuenta lo que hizo.",
        "E-10. Si el narrador sabe más que el personaje, úsalo para la angustia, nunca para el aviso.",
        "E-11. No defiendas a tu personaje.",
        "E-12. Una sola vez por libro puede el autor hablar de lo que le costó escribirlo.",
      ],
    },
    {
      grupo: "Sobre la frase (E-13 a E-18)",
      reglas: [
        "E-13. Ningún adjetivo que nombre la emoción (profundo, inmenso, desgarrador).",
        "E-14. Ningún adverbio que la explique (tristemente, dolorosamente, amargamente).",
        "E-15. Nada de «no pudo evitar», «sin poder contenerse» ni «se le escapó una lágrima».",
        "E-16. Un punto y aparte después del golpe, y nada de tres frases seguidas de efecto.",
        "E-17. Nada de puntos suspensivos para dar pena.",
        "E-18. Los signos de exclamación se reservan al diálogo, y aun así se cuentan.",
      ],
    },
    {
      grupo: "Sobre la escena (E-19 a E-24)",
      reglas: [
        "E-19. Escena antes que resumen; y al resumir, sin adjetivos.",
        "E-20. Corta antes del clímax y pasa a otra cosa.",
        "E-21. Un solo clímax por capítulo.",
        "E-22. Deja entrar el ruido del mundo: la emoción crece contra un fondo indiferente.",
        "E-23. Que alguien haga algo con las manos: coser, contar plata, lavar, servir café.",
        "E-24. El diálogo de la despedida es corto y torpe.",
      ],
    },
    {
      grupo: "Sobre la revisión (E-25 a E-30)",
      reglas: [
        "E-25. Lee en voz alta: donde aceleres, falta aire; donde tropieces, sobra palabra.",
        "E-26. Borra todos los nombres del sentimiento y mira qué queda.",
        "E-27. Pregunta a alguien que no conozca el caso qué pasó, no qué sintió.",
        "E-28. Deja el texto una noche.",
        "E-29. Comprueba cada dato del detalle.",
        "E-30. Si falta emoción, quita una frase. Casi siempre falta sitio, no emoción.",
      ],
    },
  ],
  lexicoYCalcos: [
    {
      avoid: "honestidad / honesto (por rectitud o sinceridad)",
      prefer: "honradez / honrado (preferencia de autor)",
      ref: "Cap. 3.3",
    },
    {
      avoid: "a nivel de / en base a / de cara a / el mismo (pronombre)",
      prefer: "en, con base en, ante, este / él (verbo y sustantivo concretos)",
      ref: "Cap. 3.3",
    },
    {
      avoid: "a mi juicio / en mi humilde opinión / en definitiva / al final del día",
      prefer: "creo, me parece, en mi opinión; cerrar sin muletilla",
      ref: "Cap. 3.2–3.3",
    },
    {
      avoid: "su mano, sus ojos, su bolsillo (posesivo redundante)",
      prefer: "la mano, los ojos, el bolsillo",
      ref: "Cap. 5",
    },
    {
      avoid: "una ley reformando / abrió la puerta, saliendo al patio",
      prefer: "una ley que reforma / abrió la puerta y salió al patio",
      ref: "Cap. 5 y 8.3",
    },
    {
      avoid: "eventualmente / realizar (por darse cuenta) / librería (por biblioteca)",
      prefer: "finalmente o a la larga / darse cuenta / biblioteca",
      ref: "Cap. 8.1",
    },
    {
      avoid: "consistente / soportar / tópico / sensible (calcos del inglés)",
      prefer: "coherente / admitir o respaldar / tema / sensato",
      ref: "Cap. 8.1",
    },
    {
      avoid: "sólo / guión / éste / comillas inglesas / guion corto en diálogo",
      prefer: "solo, guion, este, comillas angulares «», raya larga «—»",
      ref: "Cap. 6.2 y 7.1",
    },
    {
      avoid: "«patojo» en cursiva o «el patojo (niño)» / «cipote» en prosa pública",
      prefer: "patojo en redonda explicado por la escena; «mijo» solo en diálogo",
      ref: "Cap. 4.2–4.4",
    },
    {
      avoid: "«con esa mezcla de…» (repetido) / «sintió algo que no esperaba» / «todavía no sabía»",
      prefer: "máx. 2 «con esa» y 1 aviso de futuro por libro; mostrar con el cuerpo",
      ref: "Cap. 18",
    },
  ],
  maestros: [
    {
      autor: "Cervantes",
      obra: "Don Quijote, II, 74 y I, 9",
      leccion: "Contención (la muerte dicha con un refrán sin comentario) y expectativa sembrada con un deseo y un precio.",
    },
    {
      autor: "Quevedo",
      obra: "«Amor constante más allá de la muerte»",
      leccion: "El final que no explica: «polvo serán, mas polvo enamorado».",
    },
    {
      autor: "Clarín",
      obra: "La Regenta, I",
      leccion: "El detalle que actúa (trapos y papeles en movimiento) y la ironía por contraste entre epitafio solemne y digestión.",
    },
    {
      autor: "Galdós",
      obra: "Tristana, I",
      leccion: "El nombre como carácter y el juicio envuelto en comparación, sin sentencia.",
    },
    {
      autor: "Bécquer",
      obra: "«El monte de las ánimas»",
      leccion: "El objeto en lugar del grito (la banda azul) y la dilación del suspenso con detalles ciertos en orden invertido.",
    },
    {
      autor: "Lorca",
      obra: "«Llanto por Ignacio Sánchez Mejías», 1",
      leccion: "Repetición con variación («a las cinco de la tarde» / «en punto») y corte con detalle sobrio.",
    },
    {
      autor: "Machado",
      obra: "«Proverbios y cantares», XXIX",
      leccion: "La sentencia y el silencio: la frase corta que detiene al lector.",
    },
    {
      autor: "Darío",
      obra: "«Lo fatal»",
      leccion: "La emoción del pensamiento: una idea con ritmo, pausas y cuerpo.",
    },
  ],
  maestrosContemporaneos: [
    {
      autor: "Miguel Delibes",
      obras: "El camino, Cinco horas con Mario, Los santos inocentes",
      eje: "Exactitud léxica y oralidad sin caricatura",
      leccion:
        "Llamar a cada árbol, herramienta y oficio por su nombre justo; dejar que el personaje se delate solo en su habla sin intervención moral del narrador.",
      reglas: [
        "Busca el sustantivo exacto antes de añadir un adjetivo explicativo.",
        "Evita la exageración folclórica: bastan la cadencia sintáctica y tres o cuatro palabras vivas.",
        "No subrayes la ironía desde fuera: deja que el habla del personaje haga el trabajo.",
      ],
    },
    {
      autor: "Gabriel García Márquez",
      obras: "El coronel no tiene quien le escriba, Cien años de soledad, Crónica de una muerte anunciada",
      eje: "Naturalidad imperturbable y peso del cierre",
      leccion:
        "Contar lo extraordinario o terrible con sintaxis llana; anclar conflictos abstractos en objetos físicos recurrentes y cerrar sin explicación.",
      reglas: [
        "Cuanto más extraño o duro sea el hecho, más serena y concreta debe ser la frase.",
        "Ancla la espera, la pobreza o el duelo en objetos físicos recurrentes.",
        "Cierra la escena con una imagen o réplica seca; no expliques después del golpe.",
      ],
    },
    {
      autor: "Mario Vargas Llosa",
      obras: "La ciudad y los perros, La casa verde, Conversación en La Catedral, La fiesta del Chivo",
      eje: "Arquitectura de la escena y dato escondido",
      leccion:
        "Dominio del orden narrativo (sjuzhet), el dato escondido para tensar la lectura y los vasos comunicantes entre planos temporales.",
      reglas: [
        "Antes de añadir adjetivos a una escena plana, revisa qué dato conviene retrasar.",
        "Pon en fricción dos planos temporales cuando el relato cronológico pierda tensión.",
        "Asegura rigor geométrico en cada cambio de narrador o plano para no confundir por descuido.",
      ],
    },
    {
      autor: "Miguel Ángel Asturias",
      obras: "El Señor Presidente, Hombres de maíz, Leyendas de Guatemala",
      eje: "El español de Guatemala como literatura mayor",
      leccion:
        "El habla guatemalteca entra por la puerta grande sostenida en oído, cadencia y sintaxis viva, sin cursivas ni glosas entre paréntesis.",
      reglas: [
        "Escribe el español de Guatemala en redonda, sin disculpas ni traducciones internas.",
        "Escucha la música de las frases en voz alta: el oído da forma a la prosa.",
        "Distingue entre riqueza rítmica y exceso barroco que detiene la escena.",
      ],
    },
    {
      autor: "Ernesto Sábato",
      obras: "El túnel, Sobre héroes y tumbas",
      eje: "Confesión seca y primera persona poco fiable",
      leccion:
        "La frialdad razonadora de un personaje obsesionado inquieta más que el desborde patético; un solo motivo visual concentra la angustia.",
      reglas: [
        "En primera persona, la lucidez fría sobre una herida conmueve más que la queja explícita.",
        "Construye hondura en la contradicción entre lo que el narrador afirma y lo que hace.",
        "Concentra la obsesión en un motivo visual concreto y recurrente.",
      ],
    },
    {
      autor: "Jorge Luis Borges",
      obras: "Ficciones, El Aleph",
      eje: "Poda absoluta y emoción del rigor",
      leccion:
        "Economía verbal extrema, adjetivación exacta o desplazada, ficción tratada con rigor de documento y emoción intelectual sobria.",
      reglas: [
        "Tacha todo adjetivo y adverbio prescindible: si la frase sobrevive sin él, sobraba.",
        "Confía en el pudor y la sobriedad: la inteligencia contenida deja emoción duradera.",
        "Narra lo insólito o intenso con tono sereno y precisión documental.",
      ],
    },
    {
      autor: "Arturo Pérez-Reverte",
      obras: "El club Dumas, El capitán Alatriste, Territorio comanche, El pintor de batallas",
      eje: "Pulso de escena, documentación invisible y diálogo seco",
      leccion:
        "Integrar la documentación técnica o histórica en la acción sin sermones enciclopédicos; diálogos cortantes con subtexto y códigos morales sobrios.",
      reglas: [
        "Documenta diez veces más de lo que escribes y deja solo el detalle que mueve la escena.",
        "Usa el diálogo para el choque de voluntades y el subtexto, nunca para resumir al lector.",
        "Muestra la estatura moral mediante acciones discretas, no discursos edificantes.",
      ],
    },
  ],
};
