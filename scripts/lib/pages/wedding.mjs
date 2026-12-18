import { html } from '../html.mjs';
import { externalLink, siteLink } from '../components.mjs';
import { emblem } from '../icons.mjs';

export const wedding = {
  "ru": [
    "Подготовка к Венчанию",
    "В Таинстве Венчания Церковь просит Господа благословить ваш союз и помочь вам сохранить любовь и верность друг другу. Перед Венчанием жениху и невесте нужно вместе пройти не менее двух бесед.",
    "Как договориться о встрече",
    "Позвоните в приход и назовите ваши имена. До выбора даты обсудите со священником, крещены ли вы, к какой Церкви принадлежите, были ли прежде в браке. Уточните, какие документы понадобятся. Если у кого-то из вас есть сомнения, можно поговорить со священником наедине. Решение обоих должно быть свободным.",
    "Обычно Венчание совершается после гражданской регистрации брака. В посты и некоторые праздничные дни венчания не совершаются. Сначала согласуйте дату с храмом.",
    "Первая беседа",
    "Мы познакомимся и поговорим о смысле христианского брака. Вы получите пособие и ссылку на видео. До следующей встречи прочитайте пособие и посмотрите видео вдвоём.",
    "Посмотреть видео на YouTube",
    "Духовная подготовка",
    "Мы настоятельно рекомендуем прочитать Евангелие, исповедоваться и причаститься Святых Христовых Таин. Как подготовиться, спросите у священника.",
    "О чём поговорить вдвоём",
    "Почему мы хотим венчаться? Какое место в нашей семье займут молитва и участие в Литургии? Как мы будем мириться после ссоры, воспитывать детей, делить домашние заботы и распоряжаться семейным бюджетом?",
    "Вторая беседа",
    "Обсудим прочитанное и увиденное, ответим на ваши вопросы. Поговорим о цели духовной жизни, молитве, Таинствах и участии в жизни Церкви. По договорённости в этот же день можно исповедоваться.",
    "Можно ли встретиться по видеосвязи?",
    "Если вы находитесь за границей, в исключительных случаях первую беседу можно провести по видеосвязи. Вторую встречу планируйте очно.",
    "Когда нужно свидетельство о подготовке?",
    "Если вас венчает священник, который проводил беседы, свидетельство не нужно. Если венчает другой священник, сообщите об этом при первой встрече. Свидетельство можно получить на русском, литовском или английском языке.",
    "Если Венчание состоится за пределами Литвы",
    "Заранее назовите страну и храм. Обе беседы проведёт священнослужитель и сообщит об этом благочинному. Свидетельство выдаётся только на бланке прихода благочинного и только за его подписью. В Вильнюсе это Пречистенский собор.",
    "После Венчания",
    "Приходите вместе на Литургию и приступайте к Святому Причастию. Дома можно начать с короткой общей молитвы и чтения Евангелия.",
    "Циркуляр № 198 от 18 декабря 2026 года",
    "Позвонить в приход"
  ],
  "lt": [
    "Pasirengimas Santuokos sakramentui",
    "Per Santuokos sakramentą Bažnyčia prašo Viešpatį palaiminti jūsų sąjungą ir padėti išsaugoti meilę bei ištikimybę vienas kitam. Prieš santuoką sužadėtiniams būtina kartu dalyvauti bent dviejuose pokalbiuose.",
    "Kaip susitarti dėl susitikimo",
    "Paskambinkite į parapiją ir prisistatykite. Prieš pasirinkdami datą pasakykite kunigui, ar esate krikštyti, kuriai Bažnyčiai priklausote ir ar anksčiau buvote susituokę. Pasiteiraukite, kokių dokumentų reikės. Jei kyla abejonių, su kunigu galima pasikalbėti asmeniškai. Abu turite apsispręsti laisvai.",
    "Paprastai Santuokos sakramentas teikiamas po civilinės santuokos registracijos. Pasninko laikotarpiais ir kai kuriomis švenčių dienomis santuokos nelaiminamos. Datą iš anksto suderinkite su parapija.",
    "Pirmasis pokalbis",
    "Susipažinsime ir aptarsime krikščioniškosios santuokos prasmę. Gausite skaitinių ir nuorodą į vaizdo įrašą. Iki kito susitikimo kartu perskaitykite pateiktą medžiagą ir peržiūrėkite įrašą.",
    "Žiūrėti vaizdo įrašą „YouTube“",
    "Dvasinis pasirengimas",
    "Labai raginame perskaityti Evangeliją, atlikti išpažintį ir priimti Šventąją Komuniją. Kaip pasiruošti, klauskite kunigo.",
    "Ką aptarti dviese",
    "Kodėl norime tuoktis bažnyčioje? Kokią vietą mūsų šeimoje užims malda ir dalyvavimas Liturgijoje? Kaip susitaikysime susipykę, auklėsime vaikus, dalysimės buities darbais ir tvarkysime šeimos biudžetą?",
    "Antrasis pokalbis",
    "Aptarsime, ką perskaitėte ir pamatėte, atsakysime į klausimus. Kalbėsime apie dvasinio gyvenimo tikslą, maldą, sakramentus ir dalyvavimą Bažnyčios gyvenime. Susitarę su kunigu tą pačią dieną galite atlikti išpažintį.",
    "Ar galime kalbėtis vaizdo ryšiu?",
    "Jei esate užsienyje, išimtiniais atvejais pirmasis pokalbis gali vykti vaizdo ryšiu. Į antrąjį susitikimą atvykite asmeniškai.",
    "Kada reikia pasirengimo pažymos?",
    "Jei jus tuoks pokalbius vedęs kunigas, pažymos nereikia. Jei tuoks kitas kunigas, pasakykite apie tai per pirmąjį susitikimą. Pažyma gali būti išduota rusų, lietuvių arba anglų kalba.",
    "Jei tuoksitės už Lietuvos ribų",
    "Iš anksto nurodykite šalį ir bažnyčią. Abu pokalbius ves dvasininkas ir apie tai praneš dekanui. Pažyma išduodama tik dekano parapijos blanke ir tik su dekano parašu. Vilniuje tai Dievo Motinos Ėmimo į dangų katedros parapija.",
    "Po santuokos",
    "Kartu dalyvaukite Liturgijoje ir priimkite Šventąją Komuniją. Namuose galite pradėti nuo trumpos bendros maldos ir Evangelijos skaitymo.",
    "2026 m. gruodžio 18 d. aplinkraštis Nr. 198",
    "Skambinti į parapiją"
  ],
  "en": [
    "Preparing for an Orthodox wedding",
    "In the sacrament of marriage, the Church asks the Lord to bless your union and help you remain loving and faithful to one another. Before your wedding, you both need to attend at least two meetings together.",
    "Arranging your first meeting",
    "Call the parish and introduce yourselves. Before choosing a date, tell the priest whether you have been baptised, which Church you belong to and whether either of you has been married before. Ask which documents you will need. If you have doubts, you can speak to the priest privately. Each of you must choose freely.",
    "A church wedding usually follows civil registration. Weddings do not take place during fasting periods or on certain feast days. Confirm your date with the parish first.",
    "First meeting",
    "We will get to know you and talk about the meaning of Christian marriage. You will receive a booklet and a video link. Please read the booklet and watch the video together before we meet again.",
    "Watch the video on YouTube",
    "Spiritual preparation",
    "We strongly encourage you to read the Gospel, go to confession and receive Holy Communion. Ask the priest how to prepare.",
    "Questions to discuss together",
    "Why do we want to marry in church? What place will prayer and the Divine Liturgy have in our family? How will we make peace after a disagreement, raise children, share chores and manage our finances?",
    "Second meeting",
    "We will discuss what you have read and watched and answer your questions. We will talk about the purpose of spiritual life, prayer, the sacraments and taking part in the life of the Church. You may arrange to go to confession that day.",
    "Can we meet by video call?",
    "If you are abroad, the first meeting may take place by video call in exceptional circumstances. Please plan to attend the second meeting in person.",
    "When do we need a certificate of preparation?",
    "If the priest who led the meetings will celebrate your wedding, you do not need a certificate. If another priest will celebrate it, tell us at the first meeting. Certificates are available in Russian, Lithuanian or English.",
    "If your wedding will take place outside Lithuania",
    "Tell us the country and church in advance. A clergyman will conduct both meetings and notify the dean. The certificate must be issued on the letterhead of the dean’s parish and signed by the dean alone. In Vilnius this is the Cathedral of the Dormition of the Mother of God.",
    "After your wedding",
    "Come to the Divine Liturgy together and receive Holy Communion. At home, you might begin with a short prayer and a Gospel reading together.",
    "Circular No. 198 of 18 December 2026",
    "Call the parish"
  ],
  "pl": [
    "Przygotowanie do ślubu cerkiewnego",
    "W sakramencie małżeństwa Cerkiew prosi Pana, by pobłogosławił wasz związek i pomógł wam dochować sobie miłości i wierności. Przed ślubem narzeczeni powinni wspólnie uczestniczyć w co najmniej dwóch obowiązkowych spotkaniach.",
    "Jak umówić się na spotkanie",
    "Zadzwońcie do parafii i przedstawcie się. Przed ustaleniem daty powiedzcie kapłanowi, czy jesteście ochrzczeni, do jakiego Kościoła należycie i czy ktoś z was był już w związku małżeńskim. Zapytajcie o potrzebne dokumenty. W razie wątpliwości można porozmawiać z kapłanem na osobności. Oboje musicie podjąć decyzję dobrowolnie.",
    "Ślub cerkiewny zwykle odbywa się po zawarciu małżeństwa cywilnego. W okresach postu i w niektóre dni świąteczne nie udziela się ślubów. Najpierw uzgodnijcie datę z parafią.",
    "Pierwsze spotkanie",
    "Poznamy się i porozmawiamy o sensie chrześcijańskiego małżeństwa. Otrzymacie poradnik i link do filmu. Przed kolejnym spotkaniem przeczytajcie razem poradnik i obejrzyjcie film.",
    "Obejrzyjcie film w serwisie YouTube",
    "Przygotowanie duchowe",
    "Gorąco zachęcamy do lektury Ewangelii, przystąpienia do spowiedzi i przyjęcia Komunii Świętej. Zapytajcie kapłana, jak się przygotować.",
    "O czym porozmawiać we dwoje",
    "Dlaczego chcemy wziąć ślub w cerkwi? Jakie miejsce w naszej rodzinie zajmą modlitwa i udział w Liturgii? Jak będziemy się godzić po kłótni, wychowywać dzieci, dzielić obowiązki domowe i zarządzać rodzinnym budżetem?",
    "Drugie spotkanie",
    "Omówimy treść poradnika i filmu, odpowiemy na wasze pytania. Porozmawiamy o celu życia duchowego, modlitwie, sakramentach i udziale w życiu Cerkwi. Po uzgodnieniu z kapłanem tego samego dnia można przystąpić do spowiedzi.",
    "Czy możemy spotkać się przez wideorozmowę?",
    "Jeśli przebywacie za granicą, w wyjątkowych sytuacjach pierwsza rozmowa może odbyć się przez internet z użyciem kamery. Na drugie spotkanie przyjdźcie osobiście.",
    "Kiedy potrzebujemy zaświadczenia o przygotowaniu?",
    "Jeśli ślubu udzieli wam kapłan, który prowadził spotkania, zaświadczenie nie jest potrzebne. Jeśli będzie to inny kapłan, powiedzcie o tym na pierwszym spotkaniu. Zaświadczenie można otrzymać w języku rosyjskim, litewskim lub angielskim.",
    "Ślub poza Litwą",
    "Podajcie wcześniej kraj i cerkiew, w której odbędzie się ślub. Duchowny przeprowadzi obie rozmowy i powiadomi dziekana. Zaświadczenie wystawia się wyłącznie na papierze firmowym parafii dziekana i tylko z jego podpisem. W Wilnie jest to parafia soboru Zaśnięcia Najświętszej Bogurodzicy.",
    "Po ślubie",
    "Uczestniczcie razem w Liturgii i przystępujcie do Komunii Świętej. W domu możecie zacząć od krótkiej wspólnej modlitwy i lektury Ewangelii.",
    "Okólnik nr 198 z 18 grudnia 2026 r.",
    "Zadzwońcie do parafii"
  ],
  "de": [
    "Vorbereitung auf die orthodoxe Trauung",
    "Im Sakrament der Ehe bittet die Kirche den Herrn, Ihren Bund zu segnen und Ihnen zu helfen, einander in Liebe und Treue verbunden zu bleiben. Vor der Trauung sind mindestens zwei gemeinsame Gespräche für Sie als Paar vorgesehen. Beide sind verbindlich.",
    "Einen Termin vereinbaren",
    "Rufen Sie in der Gemeinde an und stellen Sie sich vor. Besprechen Sie vor der Terminwahl mit dem Priester, ob Sie getauft sind, welcher Kirche Sie angehören und ob Sie schon einmal verheiratet waren. Fragen Sie nach den nötigen Unterlagen. Bei Zweifeln können Sie auch unter vier Augen mit dem Priester sprechen. Beide müssen sich frei entscheiden.",
    "Die kirchliche Trauung findet in der Regel nach der standesamtlichen Eheschließung statt. In den Fastenzeiten und an bestimmten Feiertagen finden keine Trauungen statt. Stimmen Sie den Termin zuerst mit der Gemeinde ab.",
    "Erstes Gespräch",
    "Wir lernen einander kennen und sprechen über den Sinn der christlichen Ehe. Sie erhalten eine Broschüre und einen Link zum Video. Bitte lesen Sie die Broschüre und sehen Sie sich das Video vor dem nächsten Treffen gemeinsam an.",
    "Video auf YouTube ansehen",
    "Geistliche Vorbereitung",
    "Wir empfehlen Ihnen nachdrücklich, das Evangelium zu lesen, zur Beichte zu gehen und die heilige Kommunion zu empfangen. Fragen Sie den Priester, wie Sie sich vorbereiten können.",
    "Fragen für das Gespräch zu zweit",
    "Warum möchten wir kirchlich heiraten? Welchen Platz haben das Gebet und die Göttliche Liturgie in unserer Familie? Wie versöhnen wir uns nach einem Streit? Wie wollen wir Kinder erziehen, die Hausarbeit teilen und mit Geld umgehen?",
    "Zweites Gespräch",
    "Wir besprechen die Broschüre und das Video und beantworten Ihre Fragen. Es geht um das Ziel des geistlichen Lebens, das Gebet, die Sakramente und die Teilnahme am Leben der Kirche. Nach Absprache können Sie am selben Tag beichten.",
    "Ist ein Videogespräch möglich?",
    "Wenn Sie sich im Ausland befinden, kann das erste Gespräch in Ausnahmefällen per Video stattfinden. Bitte kommen Sie zum zweiten Gespräch persönlich.",
    "Wann brauchen wir eine Bescheinigung?",
    "Wenn der Priester, der die Gespräche geführt hat, Sie traut, brauchen Sie keine Bescheinigung. Wenn Sie ein anderer Priester traut, sagen Sie uns das bitte beim ersten Treffen. Die Bescheinigung ist auf Russisch, Litauisch oder Englisch erhältlich.",
    "Trauung außerhalb Litauens",
    "Nennen Sie uns vorab das Land und die Kirche. Ein Geistlicher führt beide Gespräche und informiert den Dekan. Die Bescheinigung wird ausschließlich auf dem Briefpapier der Gemeinde des Dekans ausgestellt und allein von ihm unterschrieben. In Vilnius ist dies die Gemeinde der Kathedrale Mariä Entschlafung.",
    "Nach der Trauung",
    "Feiern Sie gemeinsam die Göttliche Liturgie und empfangen Sie die heilige Kommunion. Zu Hause können Sie mit einem kurzen gemeinsamen Gebet und einer Lesung aus dem Evangelium beginnen.",
    "Rundschreiben Nr. 198 vom 18. Dezember 2026",
    "Gemeinde anrufen"
  ],
  "uk": [
    "Підготовка до Вінчання",
    "У Таїнстві Вінчання Церква просить Господа благословити ваш союз і допомогти вам зберегти любов та вірність одне одному. До Вінчання нареченим потрібно разом пройти щонайменше дві бесіди.",
    "Як домовитися про зустріч",
    "Зателефонуйте до парафії та назвіть свої імена. Перш ніж обирати дату, розкажіть священнику, чи ви хрещені, до якої Церкви належите та чи перебували раніше у шлюбі. Уточніть, які документи знадобляться. Якщо маєте сумніви, зі священником можна поговорити наодинці. Рішення обох має бути вільним.",
    "Зазвичай Вінчання відбувається після державної реєстрації шлюбу. Під час постів і в деякі святкові дні вінчань не звершують. Спочатку узгодьте дату з парафією.",
    "Перша бесіда",
    "Ми познайомимося й поговоримо про сенс християнського шлюбу. Ви отримаєте посібник і посилання на відео. До наступної зустрічі разом прочитайте посібник і перегляньте відео.",
    "Переглянути відео на YouTube",
    "Духовна підготовка",
    "Наполегливо радимо прочитати Євангеліє, посповідатися та причаститися Святих Христових Таїн. Про підготовку запитайте священника.",
    "Про що поговорити вдвох",
    "Чому ми хочемо вінчатися? Яке місце в нашій родині посядуть молитва й участь у Літургії? Як ми миритимемося після сварки, виховуватимемо дітей, ділитимемо домашні обов’язки та розпоряджатимемося сімейним бюджетом?",
    "Друга бесіда",
    "Обговоримо прочитане й побачене, відповімо на ваші запитання. Поговоримо про мету духовного життя, молитву, Таїнства й участь у житті Церкви. За домовленістю цього ж дня можна посповідатися.",
    "Чи можна провести бесіду відеозв’язком?",
    "Якщо ви перебуваєте за кордоном, у виняткових випадках перша бесіда може відбутися відеозв’язком. На другу зустріч потрібно прийти особисто.",
    "Коли потрібне свідоцтво про підготовку?",
    "Якщо вінчатиме священник, який проводив бесіди, свідоцтво не потрібне. Якщо вінчатиме інший священник, скажіть про це на першій зустрічі. Свідоцтво можна отримати російською, литовською або англійською мовою.",
    "Якщо Вінчання відбудеться за межами Литви",
    "Заздалегідь назвіть країну та храм. Священнослужитель проведе обидві бесіди й повідомить про це благочинного. Свідоцтво видають лише на бланку парафії благочинного й тільки за його підписом. У Вільнюсі це Пречистенський собор.",
    "Після Вінчання",
    "Приходьте разом на Літургію та приступайте до Святого Причастя. Удома можна почати з короткої спільної молитви й читання Євангелія.",
    "Циркуляр № 198 від 18 грудня 2026 року",
    "Зателефонувати до парафії"
  ]
};
export const weddingPath = lang => '/' + lang + '/venchanie.html';

export function weddingPage(site, lang, t) {
  const w = wedding[lang];
  return html`<section class="shell prose prose--narrow">
    <p>${siteLink(site, site.route(lang, 'sacraments'), t.sacraments)}</p>
    <span class="card__badge">${emblem('rings')}</span>
    <h1>${w[0]}</h1>
    <p>${w[1]}</p>
    <h2>${w[2]}</h2>
    <p>${w[3]}</p><p>${w[4]}</p>
    <p class="actions"><a class="button" href="tel:+37063693506">${w[23]} · +370 636 93506</a></p>
    <h2>${w[5]}</h2>
    <p>${w[6]}</p>
    <p>${externalLink(t, 'https://youtu.be/IF09QpPEwVc', w[7])}</p>
    ${[8, 10, 12, 14, 16, 18, 20].map(i => html`<h2>${w[i]}</h2><p>${w[i+1]}</p>`)}
    <p class="hint">${w[22]}</p>
    <p>${siteLink(site, site.route(lang,'contacts'), t.contacts)} · Sodų g. 8, Bukiškis</p>
  </section>`;
}
