/**
 * Draft-mode script templates for languages other than English and
 * Hinglish. Each pack writes the same 8-rule structure natively in its
 * language. The creator's topic is inserted as "T", and [brackets] mark
 * only the facts the creator must supply.
 */

export interface SectionText {
  label: string;
  say: string;
  onScreen: string;
  chapterTitle: string;
}

export interface LangPack {
  /** How "." in a web address is said ("punto", "डॉट") */
  dot: string;
  /** Suffix that turns a topic into the search question: "T: <whatToKnow>" */
  whatToKnow: string;
  q: { cost: string; time: string; worth: (y: number) => string; beginner: string; alt: string; mistakes: string };
  bluf: string;
  cred: string;
  credBrand: (brand: string) => string;
  sections: (T: string, q: LangPack["q"]) => SectionText[];
  faqAnswers: { worth: string; beginner: string; alt: string };
  descFaqAnswers: [string, string, string];
  recap: (T: string, brand: string, site: string) => string;
  reelNumber: string;
  descAnswer: string;
  descBody: (T: string) => string;
  thumb: string;
  pinned: (a: string, b: string) => string;
  titles: {
    short: (T: string, y: number) => string;
    things: (T: string) => string;
    explained: (T: string, d: string) => string;
    duration: (seconds: number) => string;
  };
  hashtag: string;
  /** Lines added to the checklist, in English */
  note?: string;
}

const dur = (minWord: string, secWord: string) => (s: number) => (s <= 60 ? `${s} ${secWord}` : `${Math.round(s / 60)} ${minWord}`);

/* ------------------------------------------------------------------ Hindi */
const hi: LangPack = {
  dot: "डॉट",
  whatToKnow: "क्या जानना ज़रूरी है?",
  q: {
    cost: "कितना खर्च आता है?",
    time: "कितना समय लगता है?",
    worth: (y) => `क्या ${y} में यह फ़ायदेमंद है?`,
    beginner: "शुरुआत करने वालों के लिए सबसे आसान तरीका क्या है?",
    alt: "सबसे सस्ता तरीका क्या है?",
    mistakes: "सबसे आम गलतियाँ कौन सी हैं?",
  },
  bluf: "सीधा जवाब: लगभग [₹ रकम] और [कितना समय] में यह हो जाता है, बस [सबसे ज़रूरी चीज़] सही होनी चाहिए।",
  cred: "पूरी बात साफ़ कर दें: मैंने [आपका अनुभव: क्या किया, टेस्ट किया या बनाया], इसलिए यह सीधे अनुभव से बता रहे हैं।",
  credBrand: (b) => `पूरी बात साफ़ कर दें: ${b} में हमने [आपका अनुभव: क्या किया, टेस्ट किया या बनाया], इसलिए यह सीधे अनुभव से बता रहे हैं।`,
  sections: (T, q) => [
    { label: "सबसे पहले क्या चाहिए", say: "तो सबसे पहले क्या चाहिए? तीन चीज़ें। पहली: [पहली ज़रूरी चीज़, सही नाम के साथ]। दूसरी: [दूसरी चीज़], जिसमें लगभग [समय] लगता है। तीसरी: [तीसरी चीज़]। ये तीन सही हैं तो आगे सब आसान है।", onScreen: "3 चीज़ें: [1] · [2] · [3]", chapterTitle: "सबसे पहले क्या चाहिए?" },
    { label: "खर्च", say: `${T}: ${q.cost} शुरुआत में लगभग [₹ रकम] और उसके बाद हर महीने [₹ रकम] का प्लान रखिए। [आधिकारिक स्रोत] के अनुसार, [वह तथ्य जो इसे पक्का करता है]। जो खर्च लोग अक्सर भूल जाते हैं, वह है [छिपा हुआ खर्च]।`, onScreen: "₹[रकम] शुरुआत · ₹[रकम]/महीना · स्रोत: [नाम]", chapterTitle: "कितना खर्च आता है?" },
    { label: "स्टेप्स", say: "तो स्टेप्स क्या हैं? चार स्टेप्स। पहला: [स्टेप]। दूसरा: [स्टेप]। तीसरा: [स्टेप]। चौथा: [स्टेप]। ज़्यादातर लोग स्टेप [नंबर] पर अटकते हैं, इसलिए उस पर सबसे ज़्यादा ध्यान दीजिए।", onScreen: "स्टेप 1 → 2 → 3 → 4", chapterTitle: "स्टेप बाय स्टेप कैसे करें?" },
    { label: "A बनाम B", say: "[विकल्प A] बनाम [विकल्प B]: कौन सा चुनें? [विकल्प A] लीजिए अगर [आपकी स्थिति]। [विकल्प B] लीजिए अगर [आपकी स्थिति]। ज़्यादातर नए लोगों के लिए [आपका फ़ैसला] बेहतर है, क्योंकि [वजह, एक असली नंबर के साथ]।", onScreen: "[विकल्प A] बनाम [विकल्प B]", chapterTitle: "A बनाम B: कौन सा चुनें?" },
    { label: "सबसे आम गलती", say: "सबसे आम गलती क्या है? [गलती का सही नाम]। इसमें लोग अक्सर [रकम या समय] गँवा देते हैं। इसकी जगह [क्या करना चाहिए], और हर [कितने समय में] जाँच करते रहिए।", onScreen: "गलती ✗ → सही तरीका ✓", chapterTitle: "सबसे आम गलती" },
    { label: "कितना समय", say: `${T}: ${q.time} आम तौर पर लगभग [समय]। सबसे ज़्यादा समय [कौन सा स्टेप] में लगता है, क्योंकि [वजह]।`, onScreen: "[समय]", chapterTitle: "कितना समय लगता है?" },
    { label: "किसके लिए सही है", say: "यह किसके लिए सही है? अगर आप [स्थिति 1] या [स्थिति 2] में हैं, तो यह आपके लिए है। अगर [स्थिति 3], तो पहले [विकल्प] से शुरू कीजिए।", onScreen: "✓ किसके लिए: [कौन] · ✗ किसके लिए नहीं: [कौन]", chapterTitle: "किसके लिए सही है?" },
  ],
  faqAnswers: { worth: "हाँ, अगर [आपकी शर्त]।", beginner: "[सबसे आसान विकल्प] से शुरू कीजिए।", alt: "[विकल्प], लगभग [रकम] में।" },
  descFaqAnswers: ["[एक लाइन का जवाब, सही रकम के साथ]।", "[एक लाइन का जवाब]।", "[एक लाइन का फ़ैसला, और किसके लिए सही है]।"],
  recap: (T, b, s) => `तो यह था ${T}: [तीन ज़रूरी चीज़ें], [खर्च], और [एक गलती जिससे बचना है]। मैं ${b} से हूँ, और पूरी चेकलिस्ट ${s} पर मिलेगी।`,
  reelNumber: "[एक सही नंबर या नाम जो जवाब को साबित करे], [स्रोत] के अनुसार।",
  descAnswer: "सीधा जवाब: [एक लाइन में पूरा जवाब, नंबर के साथ]।",
  descBody: (T) => `${T}, पूरी जानकारी: [दो लाइनें जो असली नाम बताएँ: कंपनी, कानून, जगह, रकम]।\n\nस्रोत: [आधिकारिक पेज या दस्तावेज़]।`,
  thumb: "सीधा जवाब",
  pinned: (a, b) => `सीधा जवाब: [आपका एक लाइन का जवाब]। अगला वीडियो किस पर बनाऊँ: “${a}” या “${b}”? कमेंट में बताइए!`,
  titles: {
    short: (T, y) => `${T} (${y}) | पूरी जानकारी`,
    things: (T) => `[नंबर] बातें जो ${T} से पहले जान लें`,
    explained: (T, d) => `${T}, ${d} में समझिए`,
    duration: dur("मिनट", "सेकंड"),
  },
  hashtag: "#हिंदी",
};

/* ---------------------------------------------------------------- Spanish */
const es: LangPack = {
  dot: "punto",
  whatToKnow: "¿qué necesitas saber?",
  q: {
    cost: "¿cuánto cuesta?",
    time: "¿cuánto tiempo toma?",
    worth: (y) => `¿vale la pena en ${y}?`,
    beginner: "¿Por dónde empezar si eres principiante?",
    alt: "¿Cuál es la opción más barata?",
    mistakes: "¿Cuáles son los errores más comunes?",
  },
  bluf: "Respuesta corta: con unos [monto] y en unos [plazo] se logra, siempre que hagas bien [lo más importante].",
  cred: "Para ser transparentes: he [lo que hiciste, probaste o construiste], así que esto viene de la experiencia, no de leer sobre el tema.",
  credBrand: (b) => `Para ser transparentes: en ${b} hemos [lo que hicieron, probaron o construyeron], así que esto viene de la experiencia, no de leer sobre el tema.`,
  sections: (T, q) => [
    { label: "Qué necesitas primero", say: "Entonces, ¿qué necesitas primero? Tres cosas. Uno: [lo primero, con su nombre exacto]. Dos: [lo segundo], que suele tomar unos [plazo]. Tres: [lo tercero]. Con estas tres bien hechas, todo lo demás es más fácil.", onScreen: "3 cosas: [1] · [2] · [3]", chapterTitle: "¿Qué necesitas primero?" },
    { label: "Costo", say: `${T}: ${q.cost} Calcula unos [monto] para empezar y unos [monto] al mes después. Según [fuente oficial], [el dato que lo confirma]. El costo que casi todos olvidan es [costo oculto].`, onScreen: "[monto] para empezar · [monto]/mes · Fuente: [nombre]", chapterTitle: "¿Cuánto cuesta?" },
    { label: "Los pasos", say: "¿Cuáles son los pasos? Cuatro pasos. Uno: [paso]. Dos: [paso]. Tres: [paso]. Cuatro: [paso]. La mayoría se atasca en el paso [número], así que dale más tiempo a ese.", onScreen: "Paso 1 → 2 → 3 → 4", chapterTitle: "¿Cuáles son los pasos?" },
    { label: "A vs B", say: "[Opción A] vs [Opción B]: ¿cuál elegir? Elige [Opción A] si [tu situación]. Elige [Opción B] si [tu situación]. Para la mayoría de principiantes, [tu veredicto] es mejor, porque [la razón, con un número real].", onScreen: "[Opción A] vs [Opción B]", chapterTitle: "A vs B: ¿cuál elegir?" },
    { label: "El error más común", say: "¿Cuál es el error más común? [El error, con su nombre exacto]. Suele costar unos [monto o tiempo]. En su lugar, [qué hacer], y revísalo cada [frecuencia].", onScreen: "Error ✗ → Solución ✓", chapterTitle: "El error más común" },
    { label: "Cuánto tiempo", say: `${T}: ${q.time} Normalmente unos [plazo]. La parte más lenta es [el paso], porque [la razón].`, onScreen: "[plazo]", chapterTitle: "¿Cuánto tiempo toma?" },
    { label: "Para quién es", say: "¿Para quién es esto? Si estás en [situación uno] o [situación dos], es para ti. Si estás en [situación tres], mejor empieza con [la alternativa].", onScreen: "✓ Para: [quién] · ✗ No para: [quién]", chapterTitle: "¿Para quién es?" },
  ],
  faqAnswers: { worth: "Sí, si [tu condición].", beginner: "Empieza con [la opción más simple].", alt: "[La opción], por unos [monto]." },
  descFaqAnswers: ["[Una frase con la cifra exacta].", "[Una frase con el plazo].", "[Una frase con tu veredicto y para quién es]."],
  recap: (T, b, s) => `Eso es ${T}: [las tres cosas], [lo que cuesta] y [el error que debes evitar]. Soy ${b}, y la guía completa está en ${s}.`,
  reelNumber: "[Un número o nombre exacto que pruebe la respuesta], según [fuente].",
  descAnswer: "Respuesta corta: [la respuesta completa en una frase, con el número clave].",
  descBody: (T) => `${T}, explicado: [dos frases que nombren las entidades reales: empresas, leyes, lugares, montos].\n\nFuente: [la página o el documento oficial].`,
  thumb: "RESPUESTA CORTA",
  pinned: (a, b) => `Respuesta corta: [tu respuesta en una frase]. ¿Qué respondo después: “${a}” o “${b}”?`,
  titles: {
    short: (T, y) => `${T}: la respuesta corta (${y})`,
    things: (T) => `[Número] cosas que saber sobre ${T}`,
    explained: (T, d) => `${T}, explicado en ${d}`,
    duration: dur("minutos", "segundos"),
  },
  hashtag: "#explicado",
};

/* ------------------------------------------------------------- Portuguese */
const pt: LangPack = {
  dot: "ponto",
  whatToKnow: "o que você precisa saber?",
  q: {
    cost: "quanto custa?",
    time: "quanto tempo leva?",
    worth: (y) => `vale a pena em ${y}?`,
    beginner: "Por onde começar se você é iniciante?",
    alt: "Qual é a opção mais barata?",
    mistakes: "Quais são os erros mais comuns?",
  },
  bluf: "Resposta curta: com cerca de [valor] e em uns [prazo] dá para fazer, desde que você acerte [o mais importante].",
  cred: "Para ser transparente: eu já [o que você fez, testou ou construiu], então isso vem da prática, não da teoria.",
  credBrand: (b) => `Para ser transparente: na ${b} nós já [o que vocês fizeram, testaram ou construíram], então isso vem da prática, não da teoria.`,
  sections: (T, q) => [
    { label: "O que você precisa primeiro", say: "Então, o que você precisa primeiro? Três coisas. Um: [a primeira, com o nome exato]. Dois: [a segunda], que costuma levar uns [prazo]. Três: [a terceira]. Com essas três certas, o resto fica bem mais fácil.", onScreen: "3 coisas: [1] · [2] · [3]", chapterTitle: "O que você precisa primeiro?" },
    { label: "Custo", say: `${T}: ${q.cost} Conte com uns [valor] para começar e uns [valor] por mês depois. Segundo [fonte oficial], [o dado que confirma isso]. O custo que quase todo mundo esquece é [custo escondido].`, onScreen: "[valor] para começar · [valor]/mês · Fonte: [nome]", chapterTitle: "Quanto custa?" },
    { label: "Os passos", say: "Quais são os passos? Quatro passos. Um: [passo]. Dois: [passo]. Três: [passo]. Quatro: [passo]. A maioria trava no passo [número], então dê mais tempo a ele.", onScreen: "Passo 1 → 2 → 3 → 4", chapterTitle: "Quais são os passos?" },
    { label: "A vs B", say: "[Opção A] vs [Opção B]: qual escolher? Escolha [Opção A] se [sua situação]. Escolha [Opção B] se [sua situação]. Para a maioria dos iniciantes, [seu veredito] é melhor, porque [o motivo, com um número real].", onScreen: "[Opção A] vs [Opção B]", chapterTitle: "A vs B: qual escolher?" },
    { label: "O erro mais comum", say: "Qual é o erro mais comum? [O erro, com o nome exato]. Ele costuma custar uns [valor ou tempo]. Em vez disso, [o que fazer], e confira a cada [frequência].", onScreen: "Erro ✗ → Solução ✓", chapterTitle: "O erro mais comum" },
    { label: "Quanto tempo", say: `${T}: ${q.time} Normalmente uns [prazo]. A parte mais lenta é [o passo], porque [o motivo].`, onScreen: "[prazo]", chapterTitle: "Quanto tempo leva?" },
    { label: "Para quem é", say: "Para quem é isso? Se você está em [situação um] ou [situação dois], é para você. Se está em [situação três], comece com [a alternativa].", onScreen: "✓ Para: [quem] · ✗ Não para: [quem]", chapterTitle: "Para quem é?" },
  ],
  faqAnswers: { worth: "Sim, se [sua condição].", beginner: "Comece com [a opção mais simples].", alt: "[A opção], por cerca de [valor]." },
  descFaqAnswers: ["[Uma frase com o valor exato].", "[Uma frase com o prazo].", "[Uma frase com seu veredito e para quem é]."],
  recap: (T, b, s) => `Isso é ${T}: [as três coisas], [quanto custa] e [o erro a evitar]. Eu sou ${b}, e o guia completo está em ${s}.`,
  reelNumber: "[Um número ou nome exato que prove a resposta], segundo [fonte].",
  descAnswer: "Resposta curta: [a resposta completa em uma frase, com o número principal].",
  descBody: (T) => `${T}, explicado: [duas frases com as entidades reais: empresas, leis, lugares, valores].\n\nFonte: [a página ou o documento oficial].`,
  thumb: "RESPOSTA CURTA",
  pinned: (a, b) => `Resposta curta: [sua resposta em uma frase]. O que eu respondo a seguir: “${a}” ou “${b}”?`,
  titles: {
    short: (T, y) => `${T}: a resposta curta (${y})`,
    things: (T) => `[Número] coisas para saber sobre ${T}`,
    explained: (T, d) => `${T}, explicado em ${d}`,
    duration: dur("minutos", "segundos"),
  },
  hashtag: "#explicado",
};

/* ----------------------------------------------------------------- French */
const fr: LangPack = {
  dot: "point",
  whatToKnow: "que faut-il savoir ?",
  q: {
    cost: "combien ça coûte ?",
    time: "combien de temps ça prend ?",
    worth: (y) => `est-ce que ça vaut le coup en ${y} ?`,
    beginner: "Par où commencer quand on débute ?",
    alt: "Quelle est l’option la moins chère ?",
    mistakes: "Quelles sont les erreurs les plus fréquentes ?",
  },
  bluf: "Réponse courte : avec environ [montant] et en [délai] environ, c’est faisable, à condition de bien réussir [le point le plus important].",
  cred: "Pour être transparent : j’ai [ce que vous avez fait, testé ou construit], donc ça vient de l’expérience, pas de la théorie.",
  credBrand: (b) => `Pour être transparent : chez ${b}, nous avons [ce que vous avez fait, testé ou construit], donc ça vient de l’expérience, pas de la théorie.`,
  sections: (T, q) => [
    { label: "Ce qu’il faut d’abord", say: "Alors, de quoi a-t-on besoin d’abord ? Trois choses. Un : [la première, avec son nom exact]. Deux : [la deuxième], qui prend en général [délai]. Trois : [la troisième]. Avec ces trois-là, tout le reste devient plus simple.", onScreen: "3 choses : [1] · [2] · [3]", chapterTitle: "De quoi a-t-on besoin ?" },
    { label: "Le coût", say: `${T} : ${q.cost} Prévoyez environ [montant] pour démarrer, puis environ [montant] par mois. D’après [source officielle], [le fait qui le confirme]. Le coût que presque tout le monde oublie, c’est [le coût caché].`, onScreen: "[montant] au départ · [montant]/mois · Source : [nom]", chapterTitle: "Combien ça coûte ?" },
    { label: "Les étapes", say: "Quelles sont les étapes ? Quatre étapes. Un : [étape]. Deux : [étape]. Trois : [étape]. Quatre : [étape]. La plupart des gens bloquent à l’étape [numéro], alors donnez-lui le plus de temps.", onScreen: "Étape 1 → 2 → 3 → 4", chapterTitle: "Quelles sont les étapes ?" },
    { label: "A ou B", say: "[Option A] ou [Option B] : laquelle choisir ? Prenez [Option A] si [votre situation]. Prenez [Option B] si [votre situation]. Pour la plupart des débutants, [votre verdict] est le meilleur choix, parce que [la raison, avec un vrai chiffre].", onScreen: "[Option A] vs [Option B]", chapterTitle: "A ou B : que choisir ?" },
    { label: "L’erreur la plus fréquente", say: "Quelle est l’erreur la plus fréquente ? [L’erreur, avec son nom exact]. Elle coûte souvent environ [montant ou temps]. À la place, [ce qu’il faut faire], et vérifiez tous les [fréquence].", onScreen: "Erreur ✗ → Solution ✓", chapterTitle: "L’erreur la plus fréquente" },
    { label: "Combien de temps", say: `${T} : ${q.time} En général environ [délai]. La partie la plus lente, c’est [l’étape], parce que [la raison].`, onScreen: "[délai]", chapterTitle: "Combien de temps ?" },
    { label: "Pour qui", say: "C’est pour qui ? Si vous êtes [situation un] ou [situation deux], c’est pour vous. Si vous êtes [situation trois], commencez plutôt par [l’alternative].", onScreen: "✓ Pour : [qui] · ✗ Pas pour : [qui]", chapterTitle: "C’est pour qui ?" },
  ],
  faqAnswers: { worth: "Oui, si [votre condition].", beginner: "Commencez par [l’option la plus simple].", alt: "[L’option], pour environ [montant]." },
  descFaqAnswers: ["[Une phrase avec le montant exact].", "[Une phrase avec le délai].", "[Une phrase avec votre verdict et pour qui c’est]."],
  recap: (T, b, s) => `Voilà ${T} : [les trois choses], [le coût] et [l’erreur à éviter]. Je suis ${b}, et le guide complet est sur ${s}.`,
  reelNumber: "[Un chiffre ou un nom exact qui prouve la réponse], d’après [source].",
  descAnswer: "Réponse courte : [la réponse complète en une phrase, avec le chiffre clé].",
  descBody: (T) => `${T}, expliqué : [deux phrases qui nomment les vraies entités : entreprises, lois, lieux, montants].\n\nSource : [la page ou le document officiel].`,
  thumb: "RÉPONSE COURTE",
  pinned: (a, b) => `Réponse courte : [votre réponse en une phrase]. Je réponds à quoi ensuite : « ${a} » ou « ${b} » ?`,
  titles: {
    short: (T, y) => `${T} : la réponse courte (${y})`,
    things: (T) => `[Nombre] choses à savoir sur ${T}`,
    explained: (T, d) => `${T}, expliqué en ${d}`,
    duration: dur("minutes", "secondes"),
  },
  hashtag: "#explication",
};

/* ----------------------------------------------------------------- German */
const de: LangPack = {
  dot: "Punkt",
  whatToKnow: "was muss man wissen?",
  q: {
    cost: "was kostet das?",
    time: "wie lange dauert das?",
    worth: (y) => `lohnt sich das ${y}?`,
    beginner: "Wie fängt man als Anfänger am besten an?",
    alt: "Was ist die günstigste Option?",
    mistakes: "Was sind die häufigsten Fehler?",
  },
  bluf: "Kurze Antwort: Mit etwa [Betrag] und in rund [Zeitraum] klappt das, wenn Sie [das Wichtigste] richtig machen.",
  cred: "Ganz offen: Ich habe [was Sie gemacht, getestet oder gebaut haben], das hier kommt also aus der Praxis, nicht aus der Theorie.",
  credBrand: (b) => `Ganz offen: Bei ${b} haben wir [was Sie gemacht, getestet oder gebaut haben], das hier kommt also aus der Praxis, nicht aus der Theorie.`,
  sections: (T, q) => [
    { label: "Was Sie zuerst brauchen", say: "Was brauchen Sie also zuerst? Drei Dinge. Erstens: [das Erste, genau benannt]. Zweitens: [das Zweite], was meist etwa [Zeitraum] dauert. Drittens: [das Dritte]. Wenn diese drei stimmen, wird alles Weitere viel einfacher.", onScreen: "3 Dinge: [1] · [2] · [3]", chapterTitle: "Was brauchen Sie zuerst?" },
    { label: "Kosten", say: `${T}: ${q.cost} Rechnen Sie mit etwa [Betrag] für den Start und danach etwa [Betrag] pro Monat. Laut [offizielle Quelle] [die Tatsache, die das bestätigt]. Die Kosten, die fast alle vergessen, sind [versteckte Kosten].`, onScreen: "[Betrag] Start · [Betrag]/Monat · Quelle: [Name]", chapterTitle: "Was kostet das?" },
    { label: "Die Schritte", say: "Welche Schritte gibt es? Vier Schritte. Erstens: [Schritt]. Zweitens: [Schritt]. Drittens: [Schritt]. Viertens: [Schritt]. Die meisten bleiben bei Schritt [Nummer] hängen, also nehmen Sie sich dafür am meisten Zeit.", onScreen: "Schritt 1 → 2 → 3 → 4", chapterTitle: "Welche Schritte gibt es?" },
    { label: "A oder B", say: "[Option A] oder [Option B]: Was sollten Sie wählen? Nehmen Sie [Option A], wenn [Ihre Situation]. Nehmen Sie [Option B], wenn [Ihre Situation]. Für die meisten Einsteiger ist [Ihr Urteil] besser, weil [der Grund, mit einer echten Zahl].", onScreen: "[Option A] vs [Option B]", chapterTitle: "A oder B: was wählen?" },
    { label: "Der häufigste Fehler", say: "Was ist der häufigste Fehler? [Der Fehler, genau benannt]. Er kostet meist etwa [Betrag oder Zeit]. Machen Sie stattdessen [was zu tun ist], und prüfen Sie das alle [Häufigkeit].", onScreen: "Fehler ✗ → Lösung ✓", chapterTitle: "Der häufigste Fehler" },
    { label: "Wie lange", say: `${T}: ${q.time} Meist etwa [Zeitraum]. Am längsten dauert [der Schritt], weil [der Grund].`, onScreen: "[Zeitraum]", chapterTitle: "Wie lange dauert das?" },
    { label: "Für wen", say: "Für wen ist das? Wenn Sie [Situation eins] oder [Situation zwei] sind, passt es. Wenn Sie [Situation drei] sind, starten Sie besser mit [der Alternative].", onScreen: "✓ Für: [wen] · ✗ Nicht für: [wen]", chapterTitle: "Für wen ist das?" },
  ],
  faqAnswers: { worth: "Ja, wenn [Ihre Bedingung].", beginner: "Starten Sie mit [der einfachsten Option].", alt: "[Die Option], für etwa [Betrag]." },
  descFaqAnswers: ["[Ein Satz mit dem genauen Betrag].", "[Ein Satz mit dem Zeitraum].", "[Ein Satz mit Ihrem Urteil und für wen es passt]."],
  recap: (T, b, s) => `Das war ${T}: [die drei Dinge], [die Kosten] und [der Fehler, den Sie vermeiden sollten]. Ich bin ${b}, und die komplette Checkliste gibt es auf ${s}.`,
  reelNumber: "[Eine genaue Zahl oder ein Name, der die Antwort belegt], laut [Quelle].",
  descAnswer: "Kurze Antwort: [die vollständige Antwort in einem Satz, mit der wichtigsten Zahl].",
  descBody: (T) => `${T}, erklärt: [zwei Sätze, die die echten Namen nennen: Firmen, Gesetze, Orte, Beträge].\n\nQuelle: [die offizielle Seite oder das Dokument].`,
  thumb: "KURZE ANTWORT",
  pinned: (a, b) => `Kurze Antwort: [Ihre Antwort in einem Satz]. Was soll ich als Nächstes beantworten: „${a}“ oder „${b}“?`,
  titles: {
    short: (T, y) => `${T}: die kurze Antwort (${y})`,
    things: (T) => `[Zahl] Dinge, die Sie über ${T} wissen sollten`,
    explained: (T, d) => `${T}, erklärt in ${d}`,
    duration: dur("Minuten", "Sekunden"),
  },
  hashtag: "#erklärt",
};

/* ------------------------------------------------------------- Indonesian */
const id: LangPack = {
  dot: "titik",
  whatToKnow: "apa yang perlu kamu tahu?",
  q: {
    cost: "berapa biayanya?",
    time: "berapa lama waktunya?",
    worth: (y) => `apakah masih layak di ${y}?`,
    beginner: "Dari mana mulai kalau masih pemula?",
    alt: "Apa pilihan yang paling murah?",
    mistakes: "Apa kesalahan yang paling sering terjadi?",
  },
  bluf: "Jawaban singkatnya: dengan sekitar [jumlah] dan dalam sekitar [waktu] ini bisa dilakukan, asal [hal terpenting] dikerjakan dengan benar.",
  cred: "Supaya jelas: saya sudah [apa yang kamu lakukan, uji, atau bangun], jadi ini dari pengalaman langsung, bukan teori.",
  credBrand: (b) => `Supaya jelas: di ${b} kami sudah [apa yang kalian lakukan, uji, atau bangun], jadi ini dari pengalaman langsung, bukan teori.`,
  sections: (T, q) => [
    { label: "Yang dibutuhkan dulu", say: "Jadi, apa yang dibutuhkan pertama kali? Tiga hal. Satu: [hal pertama, dengan nama yang tepat]. Dua: [hal kedua], yang biasanya butuh sekitar [waktu]. Tiga: [hal ketiga]. Kalau tiga hal ini benar, sisanya jauh lebih mudah.", onScreen: "3 hal: [1] · [2] · [3]", chapterTitle: "Apa yang dibutuhkan dulu?" },
    { label: "Biaya", say: `${T}: ${q.cost} Siapkan sekitar [jumlah] untuk mulai dan sekitar [jumlah] per bulan setelahnya. Menurut [sumber resmi], [fakta yang mendukung ini]. Biaya yang sering dilupakan adalah [biaya tersembunyi].`, onScreen: "[jumlah] awal · [jumlah]/bulan · Sumber: [nama]", chapterTitle: "Berapa biayanya?" },
    { label: "Langkah-langkah", say: "Apa saja langkahnya? Empat langkah. Satu: [langkah]. Dua: [langkah]. Tiga: [langkah]. Empat: [langkah]. Kebanyakan orang macet di langkah [nomor], jadi beri waktu paling banyak di situ.", onScreen: "Langkah 1 → 2 → 3 → 4", chapterTitle: "Apa saja langkahnya?" },
    { label: "A vs B", say: "[Pilihan A] vs [Pilihan B]: pilih yang mana? Pilih [Pilihan A] kalau [situasimu]. Pilih [Pilihan B] kalau [situasimu]. Untuk kebanyakan pemula, [keputusanmu] lebih baik, karena [alasannya, dengan satu angka nyata].", onScreen: "[Pilihan A] vs [Pilihan B]", chapterTitle: "A vs B: pilih yang mana?" },
    { label: "Kesalahan paling umum", say: "Apa kesalahan yang paling umum? [Kesalahannya, dengan nama yang tepat]. Biasanya ini merugikan sekitar [jumlah atau waktu]. Sebaiknya [apa yang harus dilakukan], dan cek setiap [seberapa sering].", onScreen: "Salah ✗ → Benar ✓", chapterTitle: "Kesalahan paling umum" },
    { label: "Berapa lama", say: `${T}: ${q.time} Biasanya sekitar [waktu]. Bagian paling lama adalah [langkahnya], karena [alasannya].`, onScreen: "[waktu]", chapterTitle: "Berapa lama waktunya?" },
    { label: "Untuk siapa", say: "Ini cocok untuk siapa? Kalau kamu [situasi satu] atau [situasi dua], ini untukmu. Kalau kamu [situasi tiga], lebih baik mulai dengan [alternatifnya].", onScreen: "✓ Untuk: [siapa] · ✗ Bukan untuk: [siapa]", chapterTitle: "Cocok untuk siapa?" },
  ],
  faqAnswers: { worth: "Ya, kalau [syaratmu].", beginner: "Mulai dengan [pilihan paling sederhana].", alt: "[Pilihannya], sekitar [jumlah]." },
  descFaqAnswers: ["[Satu kalimat dengan angka yang tepat].", "[Satu kalimat dengan lamanya waktu].", "[Satu kalimat keputusan dan untuk siapa]."],
  recap: (T, b, s) => `Itulah ${T}: [tiga hal yang dibutuhkan], [biayanya], dan [kesalahan yang harus dihindari]. Saya ${b}, dan panduan lengkapnya ada di ${s}.`,
  reelNumber: "[Satu angka atau nama yang membuktikan jawabannya], menurut [sumber].",
  descAnswer: "Jawaban singkat: [jawaban lengkap dalam satu kalimat, dengan angka utamanya].",
  descBody: (T) => `${T}, dijelaskan: [dua kalimat yang menyebut nama nyata: perusahaan, aturan, tempat, jumlah].\n\nSumber: [halaman atau dokumen resmi].`,
  thumb: "JAWABAN SINGKAT",
  pinned: (a, b) => `Jawaban singkat: [jawabanmu dalam satu kalimat]. Video berikutnya bahas apa: “${a}” atau “${b}”?`,
  titles: {
    short: (T, y) => `${T}: jawaban singkatnya (${y})`,
    things: (T) => `[Angka] hal yang perlu kamu tahu tentang ${T}`,
    explained: (T, d) => `${T}, dijelaskan dalam ${d}`,
    duration: dur("menit", "detik"),
  },
  hashtag: "#penjelasan",
};

/* ----------------------------------------------------------------- Arabic */
const ar: LangPack = {
  dot: "دوت",
  whatToKnow: "ماذا تحتاج أن تعرف؟",
  q: {
    cost: "كم التكلفة؟",
    time: "كم يستغرق من الوقت؟",
    worth: (y) => `هل يستحق ذلك في ${y}؟`,
    beginner: "من أين أبدأ إذا كنت مبتدئًا؟",
    alt: "ما هو الخيار الأرخص؟",
    mistakes: "ما هي الأخطاء الأكثر شيوعًا؟",
  },
  bluf: "الإجابة المختصرة: بحوالي [المبلغ] وخلال [المدة] تقريبًا يمكنك ذلك، بشرط أن تتقن [أهم شيء].",
  cred: "بكل شفافية: لقد [ما فعلته أو جربته أو بنيته]، لذلك هذا الكلام من التجربة وليس من القراءة فقط.",
  credBrand: (b) => `بكل شفافية: في ${b} قمنا بـ[ما فعلتموه أو جربتموه أو بنيتموه]، لذلك هذا الكلام من التجربة وليس من القراءة فقط.`,
  sections: (T, q) => [
    { label: "ماذا تحتاج أولًا", say: "إذن ماذا تحتاج أولًا؟ ثلاثة أشياء. الأول: [الشيء الأول باسمه الدقيق]. الثاني: [الشيء الثاني]، ويستغرق عادة حوالي [المدة]. الثالث: [الشيء الثالث]. إذا ضبطت هذه الثلاثة، يصبح كل شيء بعدها أسهل.", onScreen: "3 أشياء: [1] · [2] · [3]", chapterTitle: "ماذا تحتاج أولًا؟" },
    { label: "التكلفة", say: `${T}: ${q.cost} خطط لحوالي [المبلغ] للبداية، ثم حوالي [المبلغ] شهريًا. وفقًا لـ[المصدر الرسمي]، [المعلومة التي تؤكد ذلك]. والتكلفة التي ينساها الجميع تقريبًا هي [التكلفة الخفية].`, onScreen: "[المبلغ] للبداية · [المبلغ] شهريًا · المصدر: [الاسم]", chapterTitle: "كم التكلفة؟" },
    { label: "الخطوات", say: "ما هي الخطوات؟ أربع خطوات. الأولى: [خطوة]. الثانية: [خطوة]. الثالثة: [خطوة]. الرابعة: [خطوة]. معظم الناس يتوقفون عند الخطوة [الرقم]، فامنحها أكبر وقت.", onScreen: "خطوة 1 ← 2 ← 3 ← 4", chapterTitle: "ما هي الخطوات؟" },
    { label: "أ أم ب", say: "[الخيار أ] أم [الخيار ب]: أيهما تختار؟ اختر [الخيار أ] إذا [وضعك]. واختر [الخيار ب] إذا [وضعك]. لمعظم المبتدئين، [رأيك] هو الأفضل، لأن [السبب مع رقم حقيقي].", onScreen: "[الخيار أ] مقابل [الخيار ب]", chapterTitle: "أ أم ب: أيهما تختار؟" },
    { label: "الخطأ الأكثر شيوعًا", say: "ما هو الخطأ الأكثر شيوعًا؟ [الخطأ باسمه الدقيق]. وغالبًا يكلف حوالي [مبلغ أو وقت]. بدلًا من ذلك، [ماذا تفعل]، وراجع ذلك كل [المدة].", onScreen: "خطأ ✗ ← الصحيح ✓", chapterTitle: "الخطأ الأكثر شيوعًا" },
    { label: "كم من الوقت", say: `${T}: ${q.time} عادةً حوالي [المدة]. أبطأ جزء هو [الخطوة]، لأن [السبب].`, onScreen: "[المدة]", chapterTitle: "كم يستغرق من الوقت؟" },
    { label: "لمن هذا", say: "لمن يناسب هذا؟ إذا كنت [الحالة الأولى] أو [الحالة الثانية]، فهو مناسب لك. وإذا كنت [الحالة الثالثة]، فابدأ أولًا بـ[البديل].", onScreen: "✓ مناسب لـ: [من] · ✗ غير مناسب لـ: [من]", chapterTitle: "لمن يناسب هذا؟" },
  ],
  faqAnswers: { worth: "نعم، إذا [شرطك].", beginner: "ابدأ بـ[أبسط خيار].", alt: "[الخيار]، بحوالي [المبلغ]." },
  descFaqAnswers: ["[جملة واحدة بالمبلغ الدقيق].", "[جملة واحدة بالمدة].", "[جملة واحدة برأيك ولمن يناسب]."],
  recap: (T, b, s) => `هذا هو ${T}: [الأشياء الثلاثة]، [التكلفة]، و[الخطأ الذي يجب تجنبه]. أنا ${b}، والدليل الكامل على ${s}.`,
  reelNumber: "[رقم أو اسم دقيق يثبت الإجابة]، وفقًا لـ[المصدر].",
  descAnswer: "الإجابة المختصرة: [الإجابة الكاملة في جملة واحدة مع الرقم الأساسي].",
  descBody: (T) => `${T}، بالتفصيل: [جملتان تذكران الأسماء الحقيقية: شركات، قوانين، أماكن، مبالغ].\n\nالمصدر: [الصفحة أو الوثيقة الرسمية].`,
  thumb: "الإجابة المختصرة",
  pinned: (a, b) => `الإجابة المختصرة: [إجابتك في جملة واحدة]. عن ماذا أجيب في الفيديو القادم: «${a}» أم «${b}»؟`,
  titles: {
    short: (T, y) => `${T}: الإجابة المختصرة (${y})`,
    things: (T) => `[عدد] أشياء يجب معرفتها عن ${T}`,
    explained: (T, d) => `${T}، شرح في ${d}`,
    duration: dur("دقائق", "ثانية"),
  },
  hashtag: "#شرح",
};

/* ---------------------------------------------------------------- Bengali */
const bn: LangPack = {
  dot: "ডট",
  whatToKnow: "কী জানা দরকার?",
  q: {
    cost: "খরচ কত?",
    time: "কত সময় লাগে?",
    worth: (y) => `${y} সালে কি এটা লাভজনক?`,
    beginner: "নতুনদের জন্য সবচেয়ে সহজ উপায় কী?",
    alt: "সবচেয়ে সস্তা উপায় কী?",
    mistakes: "সবচেয়ে সাধারণ ভুলগুলো কী?",
  },
  bluf: "সংক্ষেপে উত্তর: মোটামুটি [টাকার পরিমাণ] আর [সময়] লাগে, শুধু [সবচেয়ে জরুরি জিনিস] ঠিক রাখতে হবে।",
  cred: "সোজাসুজি বলি: আমি [আপনার অভিজ্ঞতা: কী করেছেন, পরীক্ষা করেছেন বা বানিয়েছেন], তাই এটা অভিজ্ঞতা থেকে বলছি।",
  credBrand: (b) => `সোজাসুজি বলি: ${b}-এ আমরা [আপনাদের অভিজ্ঞতা: কী করেছেন, পরীক্ষা করেছেন বা বানিয়েছেন], তাই এটা অভিজ্ঞতা থেকে বলছি।`,
  sections: (T, q) => [
    { label: "প্রথমে কী লাগবে", say: "তাহলে প্রথমে কী লাগবে? তিনটে জিনিস। প্রথম: [প্রথম জিনিস, সঠিক নাম সহ]। দ্বিতীয়: [দ্বিতীয় জিনিস], যাতে সাধারণত প্রায় [সময়] লাগে। তৃতীয়: [তৃতীয় জিনিস]। এই তিনটে ঠিক থাকলে বাকিটা অনেক সহজ।", onScreen: "৩টি জিনিস: [1] · [2] · [3]", chapterTitle: "প্রথমে কী লাগবে?" },
    { label: "খরচ", say: `${T}: ${q.cost} শুরুতে প্রায় [টাকা] আর তারপর প্রতি মাসে প্রায় [টাকা] ধরে রাখুন। [সরকারি উৎস] অনুযায়ী, [যে তথ্য এটা নিশ্চিত করে]। যে খরচটা প্রায় সবাই ভুলে যায়, সেটা হল [লুকোনো খরচ]।`, onScreen: "[টাকা] শুরুতে · [টাকা]/মাস · উৎস: [নাম]", chapterTitle: "খরচ কত?" },
    { label: "ধাপগুলো", say: "ধাপগুলো কী কী? চারটে ধাপ। প্রথম: [ধাপ]। দ্বিতীয়: [ধাপ]। তৃতীয়: [ধাপ]। চতুর্থ: [ধাপ]। বেশিরভাগ মানুষ [নম্বর] নম্বর ধাপে আটকে যায়, তাই ওখানে সবচেয়ে বেশি সময় দিন।", onScreen: "ধাপ 1 → 2 → 3 → 4", chapterTitle: "ধাপগুলো কী কী?" },
    { label: "A বনাম B", say: "[বিকল্প A] বনাম [বিকল্প B]: কোনটা বেছে নেবেন? [বিকল্প A] নিন যদি [আপনার পরিস্থিতি]। [বিকল্প B] নিন যদি [আপনার পরিস্থিতি]। বেশিরভাগ নতুনদের জন্য [আপনার মত] ভালো, কারণ [কারণ, একটা আসল সংখ্যা সহ]।", onScreen: "[বিকল্প A] বনাম [বিকল্প B]", chapterTitle: "A বনাম B: কোনটা?" },
    { label: "সবচেয়ে সাধারণ ভুল", say: "সবচেয়ে সাধারণ ভুল কী? [ভুলের সঠিক নাম]। এতে সাধারণত প্রায় [টাকা বা সময়] নষ্ট হয়। তার বদলে [কী করবেন], আর প্রতি [কত দিন অন্তর] দেখে নিন।", onScreen: "ভুল ✗ → সঠিক ✓", chapterTitle: "সবচেয়ে সাধারণ ভুল" },
    { label: "কত সময়", say: `${T}: ${q.time} সাধারণত প্রায় [সময়]। সবচেয়ে বেশি সময় লাগে [কোন ধাপ]-এ, কারণ [কারণ]।`, onScreen: "[সময়]", chapterTitle: "কত সময় লাগে?" },
    { label: "কার জন্য", say: "এটা কার জন্য ঠিক? আপনি যদি [পরিস্থিতি ১] বা [পরিস্থিতি ২]-এ থাকেন, তাহলে এটা আপনার জন্য। যদি [পরিস্থিতি ৩], তাহলে আগে [বিকল্প] দিয়ে শুরু করুন।", onScreen: "✓ কার জন্য: [কে] · ✗ কার জন্য নয়: [কে]", chapterTitle: "এটা কার জন্য?" },
  ],
  faqAnswers: { worth: "হ্যাঁ, যদি [আপনার শর্ত]।", beginner: "[সবচেয়ে সহজ বিকল্প] দিয়ে শুরু করুন।", alt: "[বিকল্প], প্রায় [টাকা]-তে।" },
  descFaqAnswers: ["[সঠিক পরিমাণ সহ এক লাইনের উত্তর]।", "[এক লাইনের উত্তর]।", "[এক লাইনের মত, আর কার জন্য ঠিক]।"],
  recap: (T, b, s) => `তাহলে এই ছিল ${T}: [তিনটে জরুরি জিনিস], [খরচ], আর [যে ভুলটা এড়াতে হবে]। আমি ${b} থেকে, আর পুরো চেকলিস্ট পাবেন ${s}-এ।`,
  reelNumber: "[উত্তর প্রমাণ করে এমন একটা সঠিক সংখ্যা বা নাম], [উৎস] অনুযায়ী।",
  descAnswer: "সংক্ষেপে উত্তর: [এক লাইনে পুরো উত্তর, সংখ্যা সহ]।",
  descBody: (T) => `${T}, বিস্তারিত: [দুটো লাইন যেখানে আসল নাম আছে: কোম্পানি, আইন, জায়গা, টাকা]।\n\nউৎস: [সরকারি পেজ বা নথি]।`,
  thumb: "সংক্ষেপে উত্তর",
  pinned: (a, b) => `সংক্ষেপে উত্তর: [আপনার এক লাইনের উত্তর]। পরের ভিডিও কী নিয়ে বানাব: “${a}” না “${b}”? কমেন্টে জানান!`,
  titles: {
    short: (T, y) => `${T} (${y}) | পুরো তথ্য`,
    things: (T) => `${T} নিয়ে [সংখ্যা]টি জরুরি কথা`,
    explained: (T, d) => `${T}, ${d}-এ বুঝে নিন`,
    duration: dur("মিনিট", "সেকেন্ড"),
  },
  hashtag: "#বাংলা",
};

/* ------------------------------------------------------------------ Tamil */
const ta: LangPack = {
  dot: "டாட்",
  whatToKnow: "என்ன தெரிந்துகொள்ள வேண்டும்?",
  q: {
    cost: "எவ்வளவு செலவாகும்?",
    time: "எவ்வளவு நேரம் ஆகும்?",
    worth: (y) => `${y}-ல் இது மதிப்புள்ளதா?`,
    beginner: "புதியவர்களுக்கு எளிதான வழி எது?",
    alt: "மிகவும் மலிவான வழி எது?",
    mistakes: "பொதுவாக நடக்கும் தவறுகள் என்ன?",
  },
  bluf: "சுருக்கமான பதில்: சுமார் [தொகை] மற்றும் [காலம்] இருந்தால் இது சாத்தியம், ஆனால் [மிக முக்கியமான விஷயம்] சரியாக இருக்க வேண்டும்.",
  cred: "வெளிப்படையாகச் சொன்னால்: நான் [உங்கள் அனுபவம்: என்ன செய்தீர்கள், சோதித்தீர்கள் அல்லது உருவாக்கினீர்கள்], அதனால் இது அனுபவத்திலிருந்து வருகிறது.",
  credBrand: (b) => `வெளிப்படையாகச் சொன்னால்: ${b}-ல் நாங்கள் [உங்கள் அனுபவம்: என்ன செய்தீர்கள், சோதித்தீர்கள் அல்லது உருவாக்கினீர்கள்], அதனால் இது அனுபவத்திலிருந்து வருகிறது.`,
  sections: (T, q) => [
    { label: "முதலில் என்ன தேவை", say: "அப்போ முதலில் என்ன தேவை? மூன்று விஷயங்கள். முதலாவது: [முதல் விஷயம், சரியான பெயருடன்]. இரண்டாவது: [இரண்டாவது விஷயம்], இதற்கு பொதுவாக சுமார் [காலம்] ஆகும். மூன்றாவது: [மூன்றாவது விஷயம்]. இந்த மூன்றும் சரியாக இருந்தால் மீதி எல்லாம் எளிது.", onScreen: "3 விஷயங்கள்: [1] · [2] · [3]", chapterTitle: "முதலில் என்ன தேவை?" },
    { label: "செலவு", say: `${T}: ${q.cost} தொடங்க சுமார் [தொகை], அதன் பிறகு மாதம் சுமார் [தொகை] திட்டமிடுங்கள். [அதிகாரப்பூர்வ ஆதாரம்] படி, [இதை உறுதிப்படுத்தும் தகவல்]. பெரும்பாலானோர் மறக்கும் செலவு [மறைந்த செலவு].`, onScreen: "[தொகை] தொடக்கம் · [தொகை]/மாதம் · ஆதாரம்: [பெயர்]", chapterTitle: "எவ்வளவு செலவாகும்?" },
    { label: "படிகள்", say: "படிகள் என்ன? நான்கு படிகள். முதல்: [படி]. இரண்டாவது: [படி]. மூன்றாவது: [படி]. நான்காவது: [படி]. பெரும்பாலானோர் [எண்] ஆவது படியில் சிக்கிக்கொள்கிறார்கள், அதனால் அதற்கு அதிக நேரம் கொடுங்கள்.", onScreen: "படி 1 → 2 → 3 → 4", chapterTitle: "படிகள் என்ன?" },
    { label: "A vs B", say: "[விருப்பம் A] vs [விருப்பம் B]: எதைத் தேர்ந்தெடுப்பது? [உங்கள் நிலை] என்றால் [விருப்பம் A] எடுங்கள். [உங்கள் நிலை] என்றால் [விருப்பம் B] எடுங்கள். பெரும்பாலான புதியவர்களுக்கு [உங்கள் முடிவு] சிறந்தது, ஏனெனில் [காரணம், ஒரு உண்மையான எண்ணுடன்].", onScreen: "[விருப்பம் A] vs [விருப்பம் B]", chapterTitle: "A vs B: எது சிறந்தது?" },
    { label: "பொதுவான தவறு", say: "மிகவும் பொதுவான தவறு என்ன? [தவறின் சரியான பெயர்]. இதனால் பொதுவாக சுமார் [தொகை அல்லது நேரம்] வீணாகிறது. அதற்கு பதிலாக [என்ன செய்ய வேண்டும்], மேலும் ஒவ்வொரு [எவ்வளவு காலத்திற்கு] ஒருமுறை சரிபாருங்கள்.", onScreen: "தவறு ✗ → சரி ✓", chapterTitle: "பொதுவான தவறு" },
    { label: "எவ்வளவு நேரம்", say: `${T}: ${q.time} பொதுவாக சுமார் [காலம்]. அதிக நேரம் எடுப்பது [எந்தப் படி], ஏனெனில் [காரணம்].`, onScreen: "[காலம்]", chapterTitle: "எவ்வளவு நேரம் ஆகும்?" },
    { label: "யாருக்கு ஏற்றது", say: "இது யாருக்கு ஏற்றது? நீங்கள் [நிலை 1] அல்லது [நிலை 2]-ல் இருந்தால், இது உங்களுக்கானது. [நிலை 3] என்றால், முதலில் [மாற்று வழி]-யில் தொடங்குங்கள்.", onScreen: "✓ யாருக்கு: [யார்] · ✗ யாருக்கு இல்லை: [யார்]", chapterTitle: "யாருக்கு ஏற்றது?" },
  ],
  faqAnswers: { worth: "ஆம், [உங்கள் நிபந்தனை] என்றால்.", beginner: "[எளிதான விருப்பம்]-யில் தொடங்குங்கள்.", alt: "[விருப்பம்], சுமார் [தொகை]-க்கு." },
  descFaqAnswers: ["[சரியான தொகையுடன் ஒரு வரி பதில்].", "[ஒரு வரி பதில்].", "[ஒரு வரி முடிவு, யாருக்கு ஏற்றது]."],
  recap: (T, b, s) => `இதுதான் ${T}: [மூன்று முக்கிய விஷயங்கள்], [செலவு], மற்றும் [தவிர்க்க வேண்டிய தவறு]. நான் ${b}, முழு பட்டியல் ${s}-ல் கிடைக்கும்.`,
  reelNumber: "[பதிலை நிரூபிக்கும் ஒரு சரியான எண் அல்லது பெயர்], [ஆதாரம்] படி.",
  descAnswer: "சுருக்கமான பதில்: [ஒரு வரியில் முழு பதில், எண்ணுடன்].",
  descBody: (T) => `${T}, முழு விளக்கம்: [உண்மையான பெயர்களைச் சொல்லும் இரண்டு வரிகள்: நிறுவனம், சட்டம், இடம், தொகை].\n\nஆதாரம்: [அதிகாரப்பூர்வ பக்கம் அல்லது ஆவணம்].`,
  thumb: "சுருக்கமான பதில்",
  pinned: (a, b) => `சுருக்கமான பதில்: [உங்கள் ஒரு வரி பதில்]. அடுத்த வீடியோ எதைப் பற்றி: “${a}” அல்லது “${b}”? கமெண்ட்டில் சொல்லுங்கள்!`,
  titles: {
    short: (T, y) => `${T} (${y}) | முழு விவரம்`,
    things: (T) => `${T} பற்றி தெரிய வேண்டிய [எண்] விஷயங்கள்`,
    explained: (T, d) => `${T}, ${d}-ல் விளக்கம்`,
    duration: dur("நிமிடம்", "வினாடி"),
  },
  hashtag: "#தமிழ்",
};

/* ---------------------------------------------------------------- Marathi */
const mr: LangPack = {
  dot: "डॉट",
  whatToKnow: "काय माहिती असणे गरजेचे आहे?",
  q: {
    cost: "किती खर्च येतो?",
    time: "किती वेळ लागतो?",
    worth: (y) => `${y} मध्ये हे फायदेशीर आहे का?`,
    beginner: "नवशिक्यांसाठी सगळ्यात सोपा मार्ग कोणता?",
    alt: "सगळ्यात स्वस्त मार्ग कोणता?",
    mistakes: "सगळ्यात सामान्य चुका कोणत्या?",
  },
  bluf: "थोडक्यात उत्तर: साधारण [₹ रक्कम] आणि [किती वेळ] मध्ये हे होते, फक्त [सगळ्यात महत्त्वाची गोष्ट] बरोबर असली पाहिजे.",
  cred: "स्पष्ट सांगायचे तर: मी [तुमचा अनुभव: काय केले, तपासले किंवा बनवले], म्हणून हे थेट अनुभवातून सांगत आहे.",
  credBrand: (b) => `स्पष्ट सांगायचे तर: ${b} मध्ये आम्ही [तुमचा अनुभव: काय केले, तपासले किंवा बनवले], म्हणून हे थेट अनुभवातून सांगत आहोत.`,
  sections: (T, q) => [
    { label: "सगळ्यात आधी काय लागते", say: "तर सगळ्यात आधी काय लागते? तीन गोष्टी. पहिली: [पहिली गोष्ट, अचूक नावासह]. दुसरी: [दुसरी गोष्ट], ज्याला साधारण [वेळ] लागतो. तिसरी: [तिसरी गोष्ट]. या तीन बरोबर असतील तर पुढचे सगळे सोपे आहे.", onScreen: "3 गोष्टी: [1] · [2] · [3]", chapterTitle: "आधी काय लागते?" },
    { label: "खर्च", say: `${T}: ${q.cost} सुरुवातीला साधारण [₹ रक्कम] आणि नंतर दर महिन्याला [₹ रक्कम] धरून चला. [अधिकृत स्रोत] नुसार, [ही गोष्ट पक्की करणारी माहिती]. जो खर्च लोक नेहमी विसरतात, तो म्हणजे [लपलेला खर्च].`, onScreen: "₹[रक्कम] सुरुवात · ₹[रक्कम]/महिना · स्रोत: [नाव]", chapterTitle: "किती खर्च येतो?" },
    { label: "स्टेप्स", say: "तर स्टेप्स कोणत्या? चार स्टेप्स. पहिली: [स्टेप]. दुसरी: [स्टेप]. तिसरी: [स्टेप]. चौथी: [स्टेप]. बहुतेक लोक [क्रमांक] नंबरच्या स्टेपला अडकतात, म्हणून त्याला सगळ्यात जास्त वेळ द्या.", onScreen: "स्टेप 1 → 2 → 3 → 4", chapterTitle: "स्टेप बाय स्टेप कसे करायचे?" },
    { label: "A की B", say: "[पर्याय A] की [पर्याय B]: कोणता निवडायचा? [तुमची परिस्थिती] असेल तर [पर्याय A] घ्या. [तुमची परिस्थिती] असेल तर [पर्याय B] घ्या. बहुतेक नवशिक्यांसाठी [तुमचा निर्णय] चांगला आहे, कारण [कारण, एका खऱ्या आकड्यासह].", onScreen: "[पर्याय A] vs [पर्याय B]", chapterTitle: "A की B: कोणता निवडायचा?" },
    { label: "सगळ्यात सामान्य चूक", say: "सगळ्यात सामान्य चूक कोणती? [चुकीचे अचूक नाव]. यात लोक साधारण [रक्कम किंवा वेळ] गमावतात. त्याऐवजी [काय करायचे], आणि दर [किती दिवसांनी] तपासत राहा.", onScreen: "चूक ✗ → बरोबर ✓", chapterTitle: "सगळ्यात सामान्य चूक" },
    { label: "किती वेळ", say: `${T}: ${q.time} साधारण [वेळ]. सगळ्यात जास्त वेळ [कोणती स्टेप] मध्ये लागतो, कारण [कारण].`, onScreen: "[वेळ]", chapterTitle: "किती वेळ लागतो?" },
    { label: "कोणासाठी योग्य", say: "हे कोणासाठी योग्य आहे? तुम्ही [परिस्थिती 1] किंवा [परिस्थिती 2] मध्ये असाल, तर हे तुमच्यासाठी आहे. [परिस्थिती 3] असेल, तर आधी [पर्याय] पासून सुरुवात करा.", onScreen: "✓ कोणासाठी: [कोण] · ✗ कोणासाठी नाही: [कोण]", chapterTitle: "कोणासाठी योग्य आहे?" },
  ],
  faqAnswers: { worth: "हो, जर [तुमची अट].", beginner: "[सगळ्यात सोपा पर्याय] पासून सुरुवात करा.", alt: "[पर्याय], साधारण [रक्कम] मध्ये." },
  descFaqAnswers: ["[अचूक रकमेसह एका ओळीचे उत्तर].", "[एका ओळीचे उत्तर].", "[एका ओळीचा निर्णय, आणि कोणासाठी योग्य]."],
  recap: (T, b, s) => `तर हे होते ${T}: [तीन महत्त्वाच्या गोष्टी], [खर्च], आणि [टाळायची एक चूक]. मी ${b} कडून, आणि पूर्ण चेकलिस्ट ${s} वर मिळेल.`,
  reelNumber: "[उत्तर सिद्ध करणारा एक अचूक आकडा किंवा नाव], [स्रोत] नुसार.",
  descAnswer: "थोडक्यात उत्तर: [एका ओळीत पूर्ण उत्तर, आकड्यासह].",
  descBody: (T) => `${T}, संपूर्ण माहिती: [खरी नावे सांगणाऱ्या दोन ओळी: कंपनी, कायदा, ठिकाण, रक्कम].\n\nस्रोत: [अधिकृत पेज किंवा कागदपत्र].`,
  thumb: "थोडक्यात उत्तर",
  pinned: (a, b) => `थोडक्यात उत्तर: [तुमचे एका ओळीचे उत्तर]. पुढचा व्हिडिओ कशावर बनवू: “${a}” की “${b}”? कमेंटमध्ये सांगा!`,
  titles: {
    short: (T, y) => `${T} (${y}) | संपूर्ण माहिती`,
    things: (T) => `${T} आधी माहिती असाव्या अशा [संख्या] गोष्टी`,
    explained: (T, d) => `${T}, ${d} मध्ये समजून घ्या`,
    duration: dur("मिनिट", "सेकंद"),
  },
  hashtag: "#मराठी",
};

export const LANG_PACKS: Record<string, LangPack> = {
  Hindi: hi,
  Spanish: es,
  Portuguese: pt,
  French: fr,
  German: de,
  Indonesian: id,
  Arabic: ar,
  Bengali: bn,
  Tamil: ta,
  Marathi: mr,
};

/** Hindi verbs for "how to <verb> …" ideas typed in English. */
export const HINDI_VERB: Record<string, string> = {
  start: "शुरू करें",
  make: "बनाएँ",
  build: "बनाएँ",
  create: "बनाएँ",
  cook: "बनाएँ",
  grow: "बढ़ाएँ",
  learn: "सीखें",
  earn: "कमाएँ",
  save: "बचाएँ",
  invest: "निवेश करें",
  buy: "खरीदें",
  sell: "बेचें",
  choose: "चुनें",
  pick: "चुनें",
  find: "ढूँढें",
  get: "पाएँ",
  lose: "कम करें",
  reduce: "कम करें",
  gain: "बढ़ाएँ",
  increase: "बढ़ाएँ",
  fix: "ठीक करें",
  open: "खोलें",
  become: "बनें",
  run: "चलाएँ",
  write: "लिखें",
  study: "पढ़ाई करें",
  prepare: "तैयारी करें",
  move: "शिफ्ट करें",
  clean: "साफ़ करें",
};
