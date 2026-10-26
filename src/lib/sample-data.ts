import type { Level, VocabItem, VocabType } from "./types";

/**
 * Small hand-written starter set so the app is usable on first launch.
 * These entries are sample data (origin: "sample"). They do not come from
 * any imported PDF.
 */
type Row = {
  t: string; // term
  ru: string;
  ipa?: string;
  pos: string;
  lv: Level;
  topic: string;
  type: VocabType;
  def?: string;
  ex: string;
  exRu?: string;
  col?: string[];
  syn?: string[];
  ant?: string[];
  note?: string;
};

const rows: Row[] = [
  // Words
  {
    t: "mitigate", ru: "смягчать, уменьшать (последствия)", ipa: "/ˈmɪtɪɡeɪt/", pos: "verb", lv: "C1",
    topic: "Environment", type: "word",
    def: "to make something less harmful, serious or severe",
    ex: "Governments should invest in green infrastructure to mitigate the effects of climate change.",
    exRu: "Правительствам следует инвестировать в зелёную инфраструктуру, чтобы смягчить последствия изменения климата.",
    col: ["mitigate the effects of", "mitigate the risk", "mitigate the impact"], syn: ["alleviate", "reduce", "lessen"], ant: ["aggravate", "worsen"],
  },
  {
    t: "exacerbate", ru: "усугублять, обострять", ipa: "/ɪɡˈzæsəbeɪt/", pos: "verb", lv: "C1",
    topic: "Health", type: "word",
    def: "to make a problem or bad situation worse",
    ex: "Sleep deprivation can exacerbate anxiety and low mood.",
    exRu: "Недостаток сна может усугубить тревожность и подавленное настроение.",
    col: ["exacerbate the problem", "exacerbate tensions"], syn: ["aggravate", "worsen"], ant: ["alleviate", "ease"],
  },
  {
    t: "ubiquitous", ru: "повсеместный, вездесущий", ipa: "/juːˈbɪkwɪtəs/", pos: "adjective", lv: "C1",
    topic: "Technology", type: "word",
    def: "seeming to be present everywhere at the same time",
    ex: "Smartphones have become ubiquitous in modern urban life.",
    exRu: "Смартфоны стали повсеместными в жизни современного города.",
    syn: ["omnipresent", "pervasive"], ant: ["rare", "scarce"],
  },
  {
    t: "scrutinise", ru: "тщательно изучать, подвергать пристальному анализу", ipa: "/ˈskruːtənaɪz/", pos: "verb", lv: "C1",
    topic: "Society", type: "word",
    def: "to examine something very carefully in order to find problems or mistakes",
    ex: "Policy proposals should be scrutinised by independent experts before they are adopted.",
    exRu: "Предложения по политике должны тщательно изучаться независимыми экспертами до их принятия.",
    col: ["scrutinise the evidence", "closely scrutinised"], syn: ["examine", "inspect"],
    note: "British spelling. American English: scrutinize.",
  },
  {
    t: "detrimental", ru: "вредный, пагубный", ipa: "/ˌdetrɪˈmentl/", pos: "adjective", lv: "C1",
    topic: "Health", type: "word",
    def: "causing harm or damage",
    ex: "Excessive screen time can be detrimental to children's concentration.",
    exRu: "Чрезмерное экранное время может пагубно сказываться на концентрации внимания у детей.",
    col: ["detrimental to", "detrimental effect"], syn: ["harmful", "damaging"], ant: ["beneficial", "advantageous"],
    note: "Always followed by 'to': detrimental to health, not 'detrimental for'.",
  },
  {
    t: "sustainable", ru: "устойчивый (о развитии); экологичный", ipa: "/səˈsteɪnəbl/", pos: "adjective", lv: "B2",
    topic: "Environment", type: "word",
    def: "able to continue over a long time without harming the environment or using up resources",
    ex: "Sustainable farming methods protect the soil for future generations.",
    exRu: "Устойчивые методы ведения сельского хозяйства сохраняют почву для будущих поколений.",
    col: ["sustainable development", "sustainable energy", "sustainable growth"], ant: ["unsustainable"],
  },
  {
    t: "curriculum", ru: "учебная программа", ipa: "/kəˈrɪkjələm/", pos: "noun", lv: "B2",
    topic: "Education", type: "word",
    def: "the subjects and content taught in a school or course",
    ex: "A broader curriculum that includes practical life skills would better prepare students for adulthood.",
    exRu: "Более широкая учебная программа, включающая практические жизненные навыки, лучше подготовила бы учеников ко взрослой жизни.",
    col: ["national curriculum", "core curriculum", "revise the curriculum"],
    note: "Plural: curricula (formal) or curriculums.",
  },
  {
    t: "pedagogy", ru: "педагогика; методика преподавания", ipa: "/ˈpedəɡɒdʒi/", pos: "noun", lv: "C1",
    topic: "Education", type: "word",
    def: "the theory and practice of teaching",
    ex: "Modern pedagogy emphasises active participation rather than passive listening.",
    exRu: "Современная педагогика делает упор на активное участие, а не на пассивное слушание.",
    col: ["innovative pedagogy", "pedagogical approach"],
  },
  {
    t: "autonomy", ru: "автономия, самостоятельность", ipa: "/ɔːˈtɒnəmi/", pos: "noun", lv: "C1",
    topic: "Psychology", type: "word",
    def: "the ability to make your own decisions without being controlled by others",
    ex: "Giving employees greater autonomy often increases their motivation.",
    exRu: "Предоставление сотрудникам большей самостоятельности часто повышает их мотивацию.",
    col: ["personal autonomy", "give someone autonomy", "financial autonomy"], syn: ["independence", "self-government"], ant: ["dependence"],
  },
  {
    t: "resilience", ru: "устойчивость, жизнестойкость", ipa: "/rɪˈzɪliəns/", pos: "noun", lv: "B2",
    topic: "Psychology", type: "word",
    def: "the ability to recover quickly from difficulties",
    ex: "Children who face manageable challenges tend to develop greater emotional resilience.",
    exRu: "Дети, сталкивающиеся с посильными трудностями, как правило, развивают большую эмоциональную устойчивость.",
    col: ["build resilience", "emotional resilience", "economic resilience"], syn: ["toughness", "adaptability"],
  },
  {
    t: "paramount", ru: "первостепенный, имеющий первостепенное значение", ipa: "/ˈpærəmaʊnt/", pos: "adjective", lv: "C1",
    topic: "Society", type: "word",
    def: "more important than anything else",
    ex: "Safety is paramount when designing public transport systems.",
    exRu: "Безопасность имеет первостепенное значение при проектировании систем общественного транспорта.",
    col: ["of paramount importance", "paramount concern"], syn: ["supreme", "foremost"],
  },
  {
    t: "proliferation", ru: "быстрое распространение, размножение", ipa: "/prəˌlɪfəˈreɪʃn/", pos: "noun", lv: "C1",
    topic: "Technology", type: "word",
    def: "a rapid increase in the number or amount of something",
    ex: "The proliferation of misinformation online makes critical thinking more important than ever.",
    exRu: "Быстрое распространение дезинформации в интернете делает критическое мышление важным как никогда.",
    col: ["nuclear proliferation", "the proliferation of"], syn: ["spread", "surge"],
  },
  {
    t: "disparity", ru: "неравенство, несоответствие", ipa: "/dɪˈspærəti/", pos: "noun", lv: "C1",
    topic: "Society", type: "word",
    def: "a noticeable and often unfair difference between people or things",
    ex: "The income disparity between urban and rural areas continues to widen.",
    exRu: "Разрыв в доходах между городскими и сельскими районами продолжает увеличиваться.",
    col: ["income disparity", "disparity between", "reduce the disparity"], syn: ["inequality", "gap"], ant: ["parity", "equality"],
  },
  {
    t: "incentive", ru: "стимул, поощрение", ipa: "/ɪnˈsentɪv/", pos: "noun", lv: "B2",
    topic: "Business", type: "word",
    def: "something that encourages a person to do something",
    ex: "Tax incentives can encourage companies to invest in renewable energy.",
    exRu: "Налоговые льготы могут побуждать компании инвестировать в возобновляемую энергетику.",
    col: ["financial incentive", "tax incentive", "provide an incentive"], syn: ["motivation", "inducement"], ant: ["deterrent"],
  },
  {
    t: "viable", ru: "жизнеспособный, осуществимый", ipa: "/ˈvaɪəbl/", pos: "adjective", lv: "B2",
    topic: "Business", type: "word",
    def: "able to work successfully or to be achieved",
    ex: "Remote work is a viable option for many small businesses.",
    exRu: "Удалённая работа — реальный вариант для многих малых предприятий.",
    col: ["economically viable", "viable alternative", "commercially viable"], syn: ["feasible", "workable"], ant: ["unworkable"],
  },
  {
    t: "hypothesis", ru: "гипотеза", ipa: "/haɪˈpɒθəsɪs/", pos: "noun", lv: "B2",
    topic: "Science", type: "word",
    def: "an idea that is suggested as an explanation and has yet to be proved",
    ex: "The researchers tested their hypothesis with a series of controlled experiments.",
    exRu: "Исследователи проверили свою гипотезу с помощью серии контролируемых экспериментов.",
    col: ["test a hypothesis", "confirm a hypothesis", "working hypothesis"],
    note: "Plural: hypotheses /haɪˈpɒθəsiːz/.",
  },
  {
    t: "empirical", ru: "эмпирический, основанный на опыте и наблюдении", ipa: "/ɪmˈpɪrɪkl/", pos: "adjective", lv: "C1",
    topic: "Science", type: "word",
    def: "based on observation or experience rather than theory",
    ex: "There is little empirical evidence that the new teaching method improves exam results.",
    exRu: "Мало эмпирических данных, подтверждающих, что новый метод преподавания улучшает результаты экзаменов.",
    col: ["empirical evidence", "empirical research", "empirical data"], ant: ["theoretical"],
  },
  {
    t: "heritage", ru: "наследие", ipa: "/ˈherɪtɪdʒ/", pos: "noun", lv: "B2",
    topic: "Culture", type: "word",
    def: "the traditions, buildings and values passed down from earlier generations",
    ex: "Many cities struggle to balance modern development with the protection of cultural heritage.",
    exRu: "Многим городам трудно сочетать современную застройку с защитой культурного наследия.",
    col: ["cultural heritage", "national heritage", "World Heritage Site"],
  },
  {
    t: "assimilate", ru: "ассимилироваться; усваивать", ipa: "/əˈsɪmɪleɪt/", pos: "verb", lv: "C1",
    topic: "Culture", type: "word",
    def: "to become part of a different group or culture, or to fully understand new information",
    ex: "Newcomers often find it difficult to assimilate into a society with very different customs.",
    exRu: "Приезжим часто трудно ассимилироваться в обществе с совершенно другими обычаями.",
    col: ["assimilate into", "assimilate information"], syn: ["integrate", "absorb"],
  },

  // Collocations
  {
    t: "raise awareness of", ru: "повышать осведомлённость о", pos: "phrase", lv: "B2",
    topic: "Society", type: "collocation",
    ex: "Public campaigns play an important part in raising awareness of mental health issues.",
    exRu: "Общественные кампании играют важную роль в повышении осведомлённости о проблемах психического здоровья.",
    col: ["raise awareness of the issue", "raise public awareness"],
  },
  {
    t: "play a pivotal role in", ru: "играть ключевую роль в", pos: "phrase", lv: "C1",
    topic: "Society", type: "collocation",
    ex: "Education plays a pivotal role in reducing social inequality.",
    exRu: "Образование играет ключевую роль в сокращении социального неравенства.",
    syn: ["play a crucial part in", "be instrumental in"],
  },
  {
    t: "pose a threat to", ru: "представлять угрозу для", pos: "phrase", lv: "B2",
    topic: "Environment", type: "collocation",
    ex: "Plastic waste poses a serious threat to marine ecosystems.",
    exRu: "Пластиковые отходы представляют серьёзную угрозу для морских экосистем.",
    col: ["pose a serious threat", "pose a risk to"],
  },
  {
    t: "strike a balance between", ru: "найти баланс между", pos: "phrase", lv: "B2",
    topic: "Business", type: "collocation",
    ex: "Companies must strike a balance between profit and social responsibility.",
    exRu: "Компаниям необходимо найти баланс между прибылью и социальной ответственностью.",
    col: ["strike the right balance"],
  },
  {
    t: "foster creativity", ru: "развивать творческие способности, способствовать творчеству", pos: "phrase", lv: "C1",
    topic: "Education", type: "collocation",
    ex: "Open-ended projects foster creativity more effectively than memorisation.",
    exRu: "Проекты с открытым результатом развивают творческие способности эффективнее, чем заучивание.",
    col: ["foster independence", "foster a sense of community"], syn: ["nurture creativity", "encourage creativity"],
  },
  {
    t: "reach a consensus", ru: "достичь консенсуса", pos: "phrase", lv: "C1",
    topic: "Society", type: "collocation",
    ex: "After months of negotiation, the two countries finally reached a consensus on emissions targets.",
    exRu: "После нескольких месяцев переговоров две страны наконец достигли консенсуса по целям в области выбросов.",
    col: ["general consensus", "broad consensus"],
  },
  {
    t: "a sedentary lifestyle", ru: "малоподвижный образ жизни", pos: "phrase", lv: "B2",
    topic: "Health", type: "collocation",
    ex: "A sedentary lifestyle is linked to heart disease and obesity.",
    exRu: "Малоподвижный образ жизни связан с сердечными заболеваниями и ожирением.",
    col: ["lead a sedentary lifestyle"], ant: ["an active lifestyle"],
  },
  {
    t: "carbon footprint", ru: "углеродный след", pos: "noun phrase", lv: "B2",
    topic: "Environment", type: "collocation",
    ex: "Flying less is one of the quickest ways to reduce your carbon footprint.",
    exRu: "Меньше летать — один из самых быстрых способов сократить свой углеродный след.",
    col: ["reduce your carbon footprint", "a large carbon footprint"],
  },
  {
    t: "cutting-edge technology", ru: "передовые технологии", pos: "noun phrase", lv: "B2",
    topic: "Technology", type: "collocation",
    ex: "Hospitals that use cutting-edge technology can often diagnose diseases earlier.",
    exRu: "Больницы, использующие передовые технологии, часто могут диагностировать заболевания раньше.",
    syn: ["state-of-the-art technology", "advanced technology"],
  },

  // Idioms
  {
    t: "a blessing in disguise", ru: "скрытое благо; не было бы счастья, да несчастье помогло", pos: "idiom", lv: "B2",
    topic: "Psychology", type: "idiom",
    def: "something that seems bad at first but turns out to have good results",
    ex: "Losing that job was a blessing in disguise because it pushed her to start her own company.",
    exRu: "Потеря той работы оказалась скрытым благом: она подтолкнула её основать собственную компанию.",
  },
  {
    t: "the tip of the iceberg", ru: "верхушка айсберга", pos: "idiom", lv: "B2",
    topic: "Society", type: "idiom",
    def: "a small, visible part of a much larger problem",
    ex: "Reported cases of online fraud are only the tip of the iceberg.",
    exRu: "Зарегистрированные случаи интернет-мошенничества — лишь верхушка айсберга.",
  },
  {
    t: "burn the midnight oil", ru: "работать допоздна, засиживаться за работой далеко за полночь", pos: "idiom", lv: "C1",
    topic: "Education", type: "idiom",
    def: "to work or study late into the night",
    ex: "Many students burn the midnight oil in the weeks before final exams.",
    exRu: "Многие студенты засиживаются за учёбой допоздна в последние недели перед выпускными экзаменами.",
  },
  {
    t: "a double-edged sword", ru: "палка о двух концах; обоюдоострый меч", pos: "idiom", lv: "B2",
    topic: "Technology", type: "idiom",
    def: "something that has both good and bad effects",
    ex: "Social media is a double-edged sword: it connects people but can also damage self-esteem.",
    exRu: "Социальные сети — палка о двух концах: они объединяют людей, но могут и подрывать самооценку.",
  },
  {
    t: "hit the nail on the head", ru: "попасть в точку", pos: "idiom", lv: "B2",
    topic: "General", type: "idiom",
    def: "to describe exactly what is causing a situation or problem",
    ex: "The report hit the nail on the head when it blamed poor communication for the failure.",
    exRu: "Доклад попал в точку, назвав причиной провала плохую коммуникацию.",
  },
  {
    t: "under the weather", ru: "нездоровится, неважно себя чувствовать", pos: "idiom", lv: "B2",
    topic: "Health", type: "idiom",
    def: "slightly ill",
    ex: "I'm feeling a bit under the weather, so I'll stay home today.",
    exRu: "Мне немного нездоровится, поэтому сегодня я останусь дома.",
  },

  // Phrasal verbs
  {
    t: "come up with", ru: "придумать, предложить (идею, решение)", pos: "phrasal verb", lv: "B2",
    topic: "Business", type: "phrasal-verb",
    def: "to think of an idea, plan or solution",
    ex: "The team came up with an innovative solution to reduce packaging waste.",
    exRu: "Команда придумала инновационное решение, позволяющее сократить количество упаковочных отходов.",
    col: ["come up with an idea", "come up with a plan"], syn: ["devise", "propose"],
  },
  {
    t: "carry out", ru: "проводить, выполнять (исследование, план)", pos: "phrasal verb", lv: "B2",
    topic: "Science", type: "phrasal-verb",
    def: "to do and complete a task, test or investigation",
    ex: "Scientists carried out a three-year study on the effects of urban noise.",
    exRu: "Учёные провели трёхлетнее исследование влияния городского шума.",
    col: ["carry out research", "carry out an experiment", "carry out a survey"], syn: ["conduct", "perform"],
  },
  {
    t: "phase out", ru: "постепенно прекращать использование, выводить из употребления", pos: "phrasal verb", lv: "C1",
    topic: "Environment", type: "phrasal-verb",
    def: "to stop using or producing something gradually in stages",
    ex: "The government plans to phase out petrol cars by 2035.",
    exRu: "Правительство планирует постепенно прекратить использование бензиновых автомобилей к 2035 году.",
    col: ["phase out coal", "be phased out"],
  },
  {
    t: "fall behind", ru: "отставать", pos: "phrasal verb", lv: "B2",
    topic: "Education", type: "phrasal-verb",
    def: "to fail to keep up with others or to meet a deadline",
    ex: "Students who miss several lessons can quickly fall behind their classmates.",
    exRu: "Учащиеся, пропустившие несколько уроков, могут быстро отстать от одноклассников.",
    col: ["fall behind with", "fall behind schedule"], ant: ["keep up", "catch up"],
  },
  {
    t: "bring about", ru: "вызывать, повлечь за собой", pos: "phrasal verb", lv: "C1",
    topic: "Society", type: "phrasal-verb",
    def: "to cause something to happen, especially a change",
    ex: "The internet has brought about profound changes in the way people work.",
    exRu: "Интернет вызвал глубокие изменения в том, как люди работают.",
    col: ["bring about change", "bring about an improvement"], syn: ["cause", "give rise to"],
  },
  {
    t: "cut down on", ru: "сокращать потребление (чего-либо)", pos: "phrasal verb", lv: "B2",
    topic: "Health", type: "phrasal-verb",
    def: "to reduce the amount of something you eat, drink or use",
    ex: "Doctors advise people to cut down on sugar and processed food.",
    exRu: "Врачи советуют людям сократить потребление сахара и обработанных продуктов.",
    col: ["cut down on sugar", "cut down on meat"], syn: ["reduce", "limit"],
  },
  {
    t: "look into", ru: "изучать, расследовать", pos: "phrasal verb", lv: "B2",
    topic: "General", type: "phrasal-verb",
    def: "to investigate or examine something",
    ex: "The committee will look into the causes of the rise in youth unemployment.",
    exRu: "Комиссия изучит причины роста безработицы среди молодёжи.",
    syn: ["investigate", "examine"],
  },
  {
    t: "weigh up", ru: "взвешивать, оценивать (за и против)", pos: "phrasal verb", lv: "C1",
    topic: "General", type: "phrasal-verb",
    def: "to consider the advantages and disadvantages of something before deciding",
    ex: "Before accepting the offer, she weighed up the benefits of a higher salary against a longer commute.",
    exRu: "Прежде чем принять предложение, она взвесила преимущества более высокой зарплаты и недостатки более долгой дороги на работу.",
    col: ["weigh up the options", "weigh up the pros and cons"],
  },

  // Useful expressions
  {
    t: "It is widely acknowledged that", ru: "Общепризнано, что", pos: "phrase", lv: "B2",
    topic: "General", type: "expression",
    ex: "It is widely acknowledged that regular exercise improves both physical and mental health.",
    exRu: "Общепризнано, что регулярные физические упражнения улучшают как физическое, так и психическое здоровье.",
    note: "Formal opening for an essay paragraph.",
  },
  {
    t: "This is largely due to", ru: "Это в значительной степени объясняется", pos: "phrase", lv: "B2",
    topic: "General", type: "expression",
    ex: "The increase in life expectancy is largely due to advances in medicine.",
    exRu: "Рост продолжительности жизни в значительной степени объясняется достижениями медицины.",
    note: "Followed by a noun or -ing form.",
  },
  {
    t: "A growing body of evidence suggests that", ru: "Всё больше данных указывает на то, что", pos: "phrase", lv: "C1",
    topic: "Science", type: "expression",
    ex: "A growing body of evidence suggests that bilingual children develop stronger problem-solving skills.",
    exRu: "Всё больше данных указывает на то, что дети-билингвы развивают более сильные навыки решения задач.",
  },
];

export const SAMPLE_SOURCE = "Sample set (built in)";

export const SAMPLE_ITEMS: VocabItem[] = rows.map((r, i) => ({
  id: `sample-${i + 1}`,
  term: r.t,
  translation: r.ru,
  ipa: r.ipa ?? "",
  pos: r.pos,
  level: r.lv,
  topic: r.topic,
  type: r.type,
  definition: r.def ?? "",
  example: r.ex,
  exampleTranslation: r.exRu ?? "",
  collocations: r.col ?? [],
  synonyms: r.syn ?? [],
  antonyms: r.ant ?? [],
  notes: r.note ?? "",
  source: SAMPLE_SOURCE,
  origin: "sample" as const,
  favorite: false,
  createdAt: "2026-01-01T00:00:00.000Z",
}));
