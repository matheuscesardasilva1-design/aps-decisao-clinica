const JUNK_PATTERNS = [
  "aviso etico",
  "aviso juridico",
  "sobre o autor",
  "apresentacao",
  "sumario",
  "indice de ",
  "indice ",
  "capa de secao",
  "capa de capitulo",
  "capa do modulo",
  "capa ou pagina",
  "capa ou contracapa",
  "contracapa",
  "pagina de identificacao",
  "informacoes institucionais",
  "licenciamento",
  "creditos",
  "equipe tecnica",
  "ficha tecnica",
  "catalogo de manuais",
  "referencias bibliograficas",
  "prefacio",
  "expediente",
  "ficha catalografica",
  "agradecimentos",
  "manual da aps - atencao primaria",
  "doencas cronicas na aps",
  "prevencao de saude",
  "demandas espontaneas",
  "metabolicas e endocrinologicas",
  "doencas respiratorias",
  "cardiologicas e vasculares",
  "doencas cardiovasculares",
  "gastrointestinais",
  "neurologicas e psiquiatricas",
  "musculoesqueleticas",
  "urologicas e renais",
  "dermatologicas",
  "saude da mulher e puericultura",
  "saude da mulher e gestacao",
  "aleitamento materno, puerperio e puericultura",
  "aleitamento materno e puerperio",
  "acompanhamento da crianca na atencao primaria",
  "sobre o pack",
  "como usar o pack",
  "instrucoes de uso do pack",
  "introducao e guia de uso",
  "atualizacoes clinicas",
  "glossario:",
  "glossario de ",
  "recursos de apoio",
  "rede de apoio e servicos de saude",
  "rede de apoio e recursos em saude",
];

const STOP_WORDS = new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "na",
  "no",
  "nas",
  "nos",
  "em",
  "para",
  "com",
  "por",
  "sobre",
  "aps",
  "sus",
  "atencao",
  "primaria",
  "saude",
  "abordagem",
  "manejo",
  "tratamento",
  "diagnostico",
  "rastreio",
  "rastreamento",
  "adulto",
  "adultos",
  "gestante",
  "nao",
  "tipo",
]);

function stripAccents(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isNonClinicalFrontMatter(
  capitulo: string | null | undefined,
  subtitulo: string | null | undefined
): boolean {
  const cap = stripAccents(capitulo || "");
  const sub = stripAccents(subtitulo || "");
  const combined = `${cap} ${sub}`.trim();

  if (!cap && !sub) return true;

  if (
    sub.includes("capa de secao") ||
    sub.includes("capa de capitulo") ||
    sub.includes("capa do modulo") ||
    sub.includes("capa de identificacao") ||
    sub.includes("referencias bibliograficas") ||
    sub.includes("lista de referencias") ||
    sub.includes("termo de responsabilidade") ||
    sub.includes("direitos autorais") ||
    sub.includes("sobre o autor") ||
    sub.includes("roteiros de consulta") ||
    sub.startsWith("indice ") ||
    sub.startsWith("sumario ")
  ) {
    return true;
  }

  if (
    cap === "sintomas" ||
    cap === "condicoes cronicas" ||
    cap === "pack brasil adulto" ||
    cap === "atencao primaria a saude"
  ) {
    return true;
  }

  return JUNK_PATTERNS.some(
    (p) =>
      cap === p ||
      cap.startsWith(p) ||
      cap.includes("creditos") ||
      cap.includes("equipe tecnica") ||
      cap.includes("catalogo") ||
      cap.includes("contracapa") ||
      cap.includes("licenciamento") ||
      cap.includes("informacoes institucionais") ||
      combined.includes("sobre o autor")
  );
}

const GENERIC_MODULE_TITLES = [
  "acompanhamento da crianca na aps",
  "acompanhamento da crianca na atencao primaria",
  "manejo de problemas comuns na infancia",
  "dermatologia pediatrica na aps",
  "dermatologia na atencao primaria",
  "dermatologia",
  "dermatoses na infancia",
  "afeccoes de pele",
  "saude da crianca",
  "saude mental",
  "puericultura",
];

function resolveEffectiveTitle(capitulo: string, subtitulo?: string | null): string {
  const capClean = stripAccents(capitulo);
  const sub = (subtitulo || "").trim();
  if (
    sub &&
    GENERIC_MODULE_TITLES.some((g) => capClean === g || capClean.startsWith(g))
  ) {
    return sub;
  }
  return capitulo.trim() || sub;
}

export function getClinicalTopicKey(
  manualId: string,
  capitulo: string,
  subtitulo?: string | null
): string {
  const effective = resolveEffectiveTitle(capitulo, subtitulo);
  const clean = stripAccents(effective)
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const combined = stripAccents(`${capitulo} ${subtitulo || ""}`);

  // Normalizações de sinônimos frequentes em manuais de APS
  if (combined.includes("aplv") || combined.includes("proteina do leite de vaca")) {
    return `${manualId}::alergia_proteina_leite_vaca`;
  }
  if (clean.includes("pe diabetico")) return `${manualId}::pe_diabetico`;
  if (clean.includes("diabetes") || /\bdm\s*2\b/.test(clean) || /\bdm2\b/.test(clean)) {
    return `${manualId}::diabetes_mellitus`;
  }
  if (clean.includes("hipertensao") || /\bhas\b/.test(clean)) {
    return `${manualId}::hipertensao_arterial`;
  }
  if (clean.includes("hipotireoidismo")) return `${manualId}::hipotireoidismo`;
  if (clean.includes("hipertireoidismo")) return `${manualId}::hipertireoidismo`;
  if (clean.includes("dislipidemia") || clean.includes("risco cardiovascular")) {
    return `${manualId}::dislipidemia_rcv`;
  }
  if (clean.includes("colo do utero") || clean.includes("colo utero") || clean.includes("hpv")) {
    return `${manualId}::cancer_colo_utero`;
  }
  if (clean.includes("cancer de mama")) return `${manualId}::cancer_mama`;
  if (clean.includes("colon e reto") || clean.includes("colorretal")) {
    return `${manualId}::cancer_colorretal`;
  }
  if (clean.includes("vacinacao") || clean.includes("imunizacao") || clean.includes("pni")) {
    return `${manualId}::imunizacao_pni`;
  }
  if (clean.includes("osteoporose") || clean.includes("osteopenia")) {
    return `${manualId}::osteoporose`;
  }
  if (clean.includes("dpoc") || clean.includes("pulmonar obstrutiva")) {
    return `${manualId}::dpoc`;
  }
  if (clean.includes("asma")) {
    return `${manualId}::asma`;
  }
  if (clean.includes("febre")) {
    return `${manualId}::febre`;
  }
  if (
    clean.includes("ulcera de pele") ||
    clean.includes("ulceras de pele") ||
    clean.includes("ferida que nao cicatriza") ||
    clean.includes("feridas que nao cicatrizam") ||
    clean.includes("feridas cronicas")
  ) {
    return `${manualId}::ulceras_feridas_cronicas`;
  }
  if (clean.includes("autoagressao") || clean.includes("suicidio")) {
    return `${manualId}::autoagressao_suicidio`;
  }
  if (
    clean.includes("depressao") ||
    clean.includes("ansiedade generalizada") ||
    clean.includes("duracao do tratamento medicamentoso")
  ) {
    return `${manualId}::depressao_ansiedade`;
  }
  if (clean.includes("esquizofrenia")) {
    return `${manualId}::esquizofrenia`;
  }
  if (
    /\bpep\b/.test(clean) ||
    clean.includes("pos exposicao") ||
    clean.includes("exposicao a fluidos")
  ) {
    return `${manualId}::pep_hiv`;
  }
  if (/\bprep\b/.test(clean) || clean.includes("pre exposicao")) {
    return `${manualId}::prep_hiv`;
  }
  if (
    clean.includes("tuberculose") ||
    /\biltb\b/.test(clean) ||
    /\btb s\b/.test(clean)
  ) {
    return `${manualId}::tuberculose`;
  }
  if (
    (/\bhiv\b/.test(clean) || /\btarv\b/.test(clean) || clean.includes("antirretroviral")) &&
    !clean.includes("prep") &&
    !clean.includes("pep")
  ) {
    return `${manualId}::hiv_tarv`;
  }
  if (clean.includes("contracep") || clean.includes("planejamento reprodutivo")) {
    return `${manualId}::contracepcao`;
  }
  if (
    clean.startsWith("gestacao ") ||
    clean.includes("gestante recentemente diagnosticada") ||
    clean.includes("pre natal de baixo risco")
  ) {
    return `${manualId}::gestacao_pre_natal`;
  }
  if (
    clean.includes("cuidado pos natal") ||
    clean.includes("puerperio e cuidados com a mae")
  ) {
    return `${manualId}::pos_natal_puerperio`;
  }
  if (
    clean.includes("prevencao de infeccao") ||
    clean.includes("prevencao e controle de infeccoes") ||
    clean.includes("praticas de seguranca e prevencao de infeccoes") ||
    clean.includes("equipamentos de protecao individual") ||
    clean.includes("controle de infeccao ambiental") ||
    clean.includes("como colocar epi")
  ) {
    return `${manualId}::prevencao_infeccoes_epi`;
  }
  if (clean.includes("coceira com rash")) {
    return `${manualId}::coceira_com_rash`;
  }
  if (clean.includes("sintomas da unha")) {
    return `${manualId}::sintomas_unha`;
  }
  if (clean.includes("crostas ou descamacao")) {
    return `${manualId}::crostas_descamacao`;
  }

  const significant = clean
    .split(" ")
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const stem = significant.slice(0, 2).join("_") || clean.replace(/\s+/g, "_") || "geral";
  return `${manualId}::${stem}`;
}

export function getCleanTopicDisplayTitle(
  capitulo: string,
  subtitulo?: string | null
): string {
  const effective = resolveEffectiveTitle(capitulo, subtitulo);
  const clean = stripAccents(effective);
  const combined = stripAccents(`${capitulo} ${subtitulo || ""}`);
  if (combined.includes("aplv") || combined.includes("proteina do leite de vaca")) {
    return "Alergia à Proteína do Leite de Vaca (APLV)";
  }
  if (clean.includes("pe diabetico")) return "Pé Diabético";
  if (clean.includes("diabetes") || /\bdm2\b/.test(clean)) return "Diabetes Mellitus Tipo 2";
  if (clean.includes("hipotireoidismo")) return "Hipotireoidismo";
  if (clean.includes("hipertireoidismo")) return "Hipertireoidismo";
  if (clean.includes("dislipidemia") || clean.includes("risco cardiovascular")) {
    return "Dislipidemia e Risco Cardiovascular";
  }
  if (clean.includes("colo do utero") || clean.includes("colo utero")) {
    return "Rastreamento do Câncer de Colo do Útero";
  }
  if (clean.includes("vacinacao") || clean.includes("imunizacao")) {
    return "Imunização e Calendário Vacinal (PNI)";
  }
  if (clean.includes("osteoporose") || clean.includes("osteopenia")) {
    return "Osteopenia e Osteoporose";
  }
  if (clean.includes("dpoc") || clean.includes("pulmonar obstrutiva")) {
    return "DPOC (Doença Pulmonar Obstrutiva Crônica)";
  }
  if (clean.includes("asma")) {
    return "Asma na APS";
  }
  if (clean.includes("febre")) {
    return "Febre";
  }
  if (
    clean.includes("ulcera de pele") ||
    clean.includes("ulceras de pele") ||
    clean.includes("ferida que nao cicatriza") ||
    clean.includes("feridas que nao cicatrizam") ||
    clean.includes("feridas cronicas")
  ) {
    return "Úlceras de Pele e Feridas Crônicas";
  }
  if (clean.includes("autoagressao") || clean.includes("suicidio")) {
    return "Autoagressão ou Suicídio";
  }
  if (
    clean.includes("depressao") ||
    clean.includes("ansiedade generalizada") ||
    clean.includes("duracao do tratamento medicamentoso")
  ) {
    return "Depressão e Ansiedade Generalizada";
  }
  if (clean.includes("esquizofrenia")) {
    return "Esquizofrenia";
  }
  if (
    /\bpep\b/.test(clean) ||
    clean.includes("pos-exposicao") ||
    clean.includes("pos exposicao") ||
    clean.includes("exposicao a fluidos")
  ) {
    return "Profilaxia Pós-Exposição (PEP)";
  }
  if (
    /\bprep\b/.test(clean) ||
    clean.includes("pre-exposicao") ||
    clean.includes("pre exposicao")
  ) {
    return "Profilaxia Pré-Exposição ao HIV (PrEP)";
  }
  if (
    clean.includes("tuberculose") ||
    /\biltb\b/.test(clean) ||
    /\btb-s\b/.test(clean)
  ) {
    return "Tuberculose (TB e ILTB)";
  }
  if (
    (/\bhiv\b/.test(clean) || /\btarv\b/.test(clean) || clean.includes("antirretroviral")) &&
    !clean.includes("prep") &&
    !clean.includes("pep")
  ) {
    return "HIV e Terapia Antirretroviral (TARV)";
  }
  if (clean.includes("contracep") || clean.includes("planejamento reprodutivo")) {
    return "Contracepção e Planejamento Reprodutivo";
  }
  if (
    clean.startsWith("gestacao:") ||
    clean.includes("gestante recentemente diagnosticada") ||
    clean.includes("pre-natal de baixo risco")
  ) {
    return "Gestação e Pré-Natal de Baixo Risco";
  }
  if (
    clean.includes("cuidado pos-natal") ||
    clean.includes("puerperio e cuidados com a mae")
  ) {
    return "Cuidado Pós-Natal (Puerperal) e Bebê";
  }
  if (
    clean.includes("prevencao de infeccao") ||
    clean.includes("prevencao e controle de infeccoes") ||
    clean.includes("praticas de seguranca e prevencao de infeccoes") ||
    clean.includes("equipamentos de protecao individual") ||
    clean.includes("controle de infeccao ambiental") ||
    clean.includes("como colocar epi")
  ) {
    return "Prevenção de Infecções e Uso de EPI";
  }
  if (clean.includes("coceira com rash")) {
    return "Coceira com Rash (Generalizado e Localizado)";
  }
  if (clean.includes("sintomas da unha")) {
    return "Sintomas da Unha";
  }
  if (clean.includes("crostas ou descamacao")) {
    return "Crostas ou Descamação";
  }
  return effective.trim();
}

export function inferMedicalSpecialty(
  titulo: string,
  subtitulo?: string | null,
  explicitEspecialidade?: string | null
): string {
  if (explicitEspecialidade && explicitEspecialidade.trim() && explicitEspecialidade !== "Atenção Primária") {
    return explicitEspecialidade.trim();
  }

  const text = stripAccents(`${titulo} ${subtitulo || ""}`);

  if (/diabetes|\bdm\s*2\b|\bdm2\b|pe diabetico|tireoid|hipotireoid|hipertireoid|osteoporos|osteopen|obesidad|vitamina d|dislipid|endocrin/.test(text)) {
    return "Endocrinologia & Metabólicas";
  }
  if (/hipertens|cardio|insuficiencia cardiaca|fibrilac|arritmia|dor toracica|angina|\bavc\b|variz|trombos|vascular/.test(text)) {
    return "Cardiologia & Vascular";
  }
  if (/asma|\bdpoc\b|pulmon|dispneia|tosse|pneumon|tuberculos|rinite|sinusit|respirat/.test(text)) {
    return "Pneumologia & Respiratórias";
  }
  if (/rastreamento|cancer|vacin|imuniz|\bpni\b|prevenc/.test(text)) {
    return "Prevenção & Rastreamento";
  }
  if (/pre-natal|gestant|obstetric|gineco|climat|menopaus|anticoncep|contracep|vulvovag|mama|utero|\bhpv\b/.test(text)) {
    return "Saúde da Mulher & Obstetrícia";
  }
  if (/crianc|puericult|pediatr|lactent|aleitament|crescimento|desenvolvimento infantil/.test(text)) {
    return "Saúde da Criança & Puericultura";
  }
  if (/hemorroid|urol|prostat|\bitu\b|infeccao urinaria|renal|nefrol|calculo|incontinencia|proctolog/.test(text)) {
    return "Urologia & Proctologia";
  }
  if (/gastro|refluxo|\bdrge\b|dispeps|ulcera|diarreia|constipac|hepat|cirros|esteatos|intestin/.test(text)) {
    return "Gastroenterologia";
  }
  if (/depress|ansiedad|insonia|cefaleia|enxaquec|epileps|demenc|parkinson|alzheimer|psiquiat|neurol|tabagism|alcool/.test(text)) {
    return "Saúde Mental & Neurologia";
  }
  if (/dermat|eczema|psorias|acne|micose|escabios|urticaria|ferida/.test(text)) {
    return "Dermatologia";
  }
  if (/lombalg|artrose|artrit|gota|fibromialg|ombro|joelho|ortoped|reumat/.test(text)) {
    return "Ortopedia & Reumatologia";
  }
  if (/otite|vertigem|tontura|faringit|amigdal|conjuntiv|olho|otorrino|oftalm/.test(text)) {
    return "Otorrino & Oftalmologia";
  }
  if (/dengue|\bhiv\b|sifilis|\bist\b|infecc|antibiotic|herpes|celulit|erisipela/.test(text)) {
    return "Infectologia";
  }

  return "Clínica Geral / APS";
}

export function getPackDivision(numeroPagina?: number | null, titulo?: string | null): string {
  const t = stripAccents(titulo || "");
  if (t.includes("diabetes")) {
    return "4. Condições Crônicas — Não Transmissíveis (Asma, DPOC, HAS, DM, Saúde Mental)";
  }
  if (t.includes("covid")) {
    return "2. Sintomas (Abordagem Sindrômica)";
  }

  const p = numeroPagina ?? 0;
  if (p >= 26 && p <= 35) return "1. Urgências e Emergências";
  if (p >= 36 && p <= 107) return "2. Sintomas (Abordagem Sindrômica)";
  if (p >= 108 && p <= 130) return "3. Condições Crônicas — Transmissíveis (HIV, TB, Hepatites, PEP/PrEP)";
  if (p >= 131 && p <= 164) return "4. Condições Crônicas — Não Transmissíveis (Asma, DPOC, HAS, DM, Saúde Mental)";
  if (p >= 165 && p <= 175) return "5. Saúde da Mulher (Contracepção, Pré-Natal, Pós-Natal, Menopausa)";
  if (p >= 176 && p <= 186) return "6. Cuidados Paliativos & Segurança";
  if (p >= 14 && p <= 25) return "7. Abordagem Clínica & Comunicação";

  if (/emergenc|inconsciente|convuls|anafilaxia|queimadur|mordida/.test(t)) {
    return "1. Urgências e Emergências";
  }
  if (/contracep|gestant|pre-natal|pos-natal|menopausa/.test(t)) {
    return "5. Saúde da Mulher (Contracepção, Pré-Natal, Pós-Natal, Menopausa)";
  }
  return "2. Sintomas (Abordagem Sindrômica)";
}

import type { SearchResultItem } from "@/types/clinical";

export function groupManualTopics(rawResults: SearchResultItem[]): SearchResultItem[] {
  const grouped: SearchResultItem[] = [];
  const topicIndexMap = new Map<
    string,
    {
      index: number;
      pages: Set<number>;
      keywords: Set<string>;
      subtitles: Set<string>;
    }
  >();

  for (const item of rawResults) {
    if (item.tipo_fonte !== "manual_pagina" || !item.manual_id) {
      grouped.push(item);
      continue;
    }

    if (isNonClinicalFrontMatter(item.titulo, item.subtitulo)) {
      continue;
    }

    const key = getClinicalTopicKey(item.manual_id, item.titulo || "", item.subtitulo);
    const existing = topicIndexMap.get(key);

    if (!existing) {
      const pages = new Set<number>();
      if (item.numero_pagina) pages.add(item.numero_pagina);

      const keywords = new Set<string>(item.palavras_chave || []);
      const subtitles = new Set<string>();
      if (item.subtitulo) subtitles.add(item.subtitulo);

      const cleanTitle = getCleanTopicDisplayTitle(item.titulo || "", item.subtitulo);
      const idx = grouped.length;
      grouped.push({
        ...item,
        titulo: cleanTitle,
        chapter_page_count: pages.size,
        chapter_page_range: item.numero_pagina ? `Pág. ${item.numero_pagina}` : "",
        fonte_label: `${item.categoria} • ${item.numero_pagina ? `Pág. ${item.numero_pagina}` : ""}`,
      });
      topicIndexMap.set(key, { index: idx, pages, keywords, subtitles });
    } else {
      const target = grouped[existing.index];
      if (item.numero_pagina) existing.pages.add(item.numero_pagina);
      (item.palavras_chave || []).forEach((k) => existing.keywords.add(k));
      if (item.subtitulo) existing.subtitles.add(item.subtitulo);

      target.possui_fluxograma = target.possui_fluxograma || item.possui_fluxograma;
      target.possui_receita_modelo =
        target.possui_receita_modelo || item.possui_receita_modelo;
      if (!target.texto_receita_verbatim && item.texto_receita_verbatim) {
        target.texto_receita_verbatim = item.texto_receita_verbatim;
      }
      target.palavras_chave = Array.from(existing.keywords).slice(0, 12);

      const sortedPages = Array.from(existing.pages).sort((a, b) => a - b);
      const minP = sortedPages[0];
      const maxP = sortedPages[sortedPages.length - 1];
      const range =
        sortedPages.length > 1 ? `Págs. ${minP}–${maxP}` : `Pág. ${minP}`;

      target.chapter_page_count = sortedPages.length;
      target.chapter_page_range = range;
      target.fonte_label = `${target.categoria} • ${range}`;
      target.subtitulo = Array.from(existing.subtitles).slice(0, 2).join(" • ");
    }
  }

  return grouped;
}
