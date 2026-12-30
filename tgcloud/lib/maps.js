// Xaritalar. Narx, ijara va kataklar joyi hammasida bir xil (engine.js), faqat nom, belgi, manzara va voqealar o'zgaradi.
// Belgi: 'e:...' Fluent Emoji 3D (img/e/), qolgani o'zimizning rasm (img/).
const CITY = [1, 3, 5, 6, 8, 9, 11, 13, 15, 17, 19, 20, 22, 24, 25, 27, 29, 31], HUB = [4, 14, 21, 30], UTIL = [12, 23];
const split = (t) => t.trim().split(/\s*,\s*/).map((x) => x.split('='));
// cities: 18 ta shahar arzonidan qimmatiga; hubs 4 ta; utils 2 ta; spots: Start, Zindon, dam olish joyi, Zindonga
function build(m) {
  const cells = {}, put = (pos, list) => list.forEach(([name, e], k) => { cells[pos[k]] = { name, ...(e && { icon: `e:${e}` }) }; });
  put(CITY, split(m.cities)); put(HUB, split(m.hubs)); put(UTIL, split(m.utils)); put([0, 16], split(m.spots));
  const [A, B, C, D, E, F, G] = m.sets.split(',');
  return { ...m, cells, sets: { A, B, C, D, E, F, G } };
}

export const MAPS = {
  uz: { name: 'O\'zbekiston', genre: 'Ona yurt', price: 0, bg: '#0b7c85', frame: '#12245c', acc: '#2fd6d0', cells: null, sets: null, line: 'Mo\'ynoqdan Toshkentgacha' },
  ny: build({
    name: 'Nyu-York', genre: 'Megapolis', price: 0, bg: '#2a2f6b', frame: '#12142f', acc: '#ffb43d', line: 'Uxlamaydigan shahar',
    cities: 'Staten=ferry, Koni=roller-coaster, Garlem=saxophone, Bronks=baseball, Astoriya=film-projector, Flashing=tennis, Kvins=stadium, Bruklin=bridge-at-night, Dambo=carousel-horse, Chelsi=artist-palette, Soho=shopping-bags, Tribeka=clapper-board, Chaynataun=red-paper-lantern, Medison=basketball, Garment=dress, Brodvey=performing-arts, Tayms=cityscape-at-dusk, Uoll-strit=chart-increasing',
    hubs: 'Taksi=taxi, Vokzal=station, Metro=metro, Aeroport=airplane', utils: 'Energiya=high-voltage, Suv=droplet', spots: 'Start=statue-of-liberty, Park=deciduous-tree',
    sets: 'Orollar,Shimol,Kvins,Ko\'prik osti,Markaz pasti,Shou-biznes,Manxetten',
  }),
  london: build({
    name: 'London', genre: 'Qirollik', price: 150, bg: '#7a1f33', frame: '#2a0d18', acc: '#ffd27a', line: 'Tuman, choy va toj',
    cities: 'Grinvich=compass, Brikston=guitar, Xekni=bicycle, Stratford=stadium, Kamden=headphone, Islington=open-book, Paddington=teddy-bear, Uembli=soccer-ball, Uimbldon=tennis, Xempsted=evergreen-tree, Soho=performing-arts, Notting-xill=houses, Kovent=violin, Chelsi=rose, Kensington=sauropod, Tauer=castle, Bekker=detective, Big-Ben=mantelpiece-clock',
    hubs: 'Avtobus=oncoming-bus, Vokzal=locomotive, Metro=metro, Aeroport=airplane-departure', utils: 'Energiya=high-voltage, Temza=water-wave', spots: 'Start=guard, Choy vaqti=teapot',
    sets: 'Janub,Sharq,Shimol,Sport,G\'arbiy tomon,Nafis,Toj',
  }),
  paris: build({
    name: 'Parij', genre: 'Romantika', price: 200, bg: '#7b3f8c', frame: '#2c1438', acc: '#ffc1dc', line: 'Kruassan, san\'at va sevgi',
    cities: 'Bellvil=paintbrush, Bersi=wine-glass, Batinyol=potted-plant, Defans=office-building, Monparnas=cooking, Sorbonna=graduation-cap, Mare=falafel, Bastiliya=fireworks, Opera=ballet-shoes, Pigal=mirror-ball, Monmartr=artist-palette, Sakre-Kyor=church, Orse=framed-picture, Notr-Dam=bell, Versal=crown, Luvr=classical-building, Vandom=ring, Eyfel=eyfel',
    hubs: 'Velosiped=bicycle, Vokzal=high-speed-train, Metro=metro, Aeroport=airplane', utils: 'Energiya=light-bulb, Sena=fountain', spots: 'Start=croissant, Kafe=hot-beverage',
    sets: 'Chekka,Yangi,Talaba,Tun,Tepalik,Tarix,Hashamat',
  }),
  tokyo: build({
    name: 'Tokio', genre: 'Neon va sakura', price: 250, bg: '#8e2457', frame: '#240a26', acc: '#ff9ccf', line: 'Sakura ostidagi neon',
    cities: 'Ueno=panda, Asakusa=red-paper-lantern, Koendzi=t-shirt, Nakano=dango, Odayba=robot, Akixabara=video-game, Kanda=books, Sumida=fireworks, Sukidzi=sushi, Xarajuku=lollipop, Sinagava=bullet-train, Ebisu=steaming-bowl, Yoyogi=cherry-blossom, Sibuya=dog-face, Sindzyuku=night-with-stars, Akasaka=shinto-shrine, Roppongi=cityscape, Ginza=gem-stone',
    hubs: 'Monorels=monorail, Sinkansen=high-speed-train, Metro=metro, Xaneda=airplane', utils: 'Energiya=high-voltage, Buloq=potable-water', spots: 'Start=tokyo-tower, Onsen=hot-springs',
    sets: 'Eski shahar,Rok,Texno,Bozor,Janub,Yoshlar,Zar',
  }),
  future: build({
    name: 'Kelajak 2099', genre: 'Fantastika', price: 350, bg: '#1c1f63', frame: '#070a24', acc: '#4df3ff', line: 'Neon, robotlar va Mars',
    cities: 'Zangzor=gear, Qumloq=desert, Neonobod=battery, Botobod=robot, Bulutkent=cloud, Klonobod=dna, Krio=ice, Drontepa=helicopter, Kiber=laptop, Virtual=goggles, Atlantis=water-wave, Biosfera=seedling, Okeanobod=whale, Orbita=satellite, Oy bazasi=crescent-moon, Mars=volcano, Saturn=ringed-planet, Andromeda=milky-way',
    hubs: 'Uchar taksi=flying-saucer, Giper=bullet-train, Teleport=cyclone, Kosmoport=satellite-antenna', utils: 'Reaktor=atom-symbol, Kislorod=bubbles', spots: 'Start=rocket, Kapsula=pill',
    sets: 'Eski Yer,Neon,Laboratoriya,Tarmoq,Chuqurlik,Koinot,Yulduzlar',
  }),
  ancient: build({
    name: 'Qadimgi dunyo', genre: 'Tarixiy', price: 300, bg: '#8a4b1f', frame: '#32180a', acc: '#ffd98a', line: 'Rim, Bobil va karvonlar',
    cities: 'Troya=horse, Sparta=shield, Karfagen=elephant, Petra=old-key, Memfis=black-cat, Fiva=scorpion, Giza=desert, Nineviya=lion, Ur=amphora, Persepol=crossed-swords, Olimpiya=sports-medal, Korinf=grapes, Delfi=crystal-ball, Afrosiyob=bow-and-arrow, Baqtra=coin, Bobil=hibiscus, Afina=owl, Rim=stadium',
    hubs: 'Karvon=two-hump-camel, Arava=wheel, Kema=canoe, Port=sailboat', utils: 'Olov=diya-lamp, Akveduk=fountain', spots: 'Start=classical-building, Hammom=bathtub',
    sets: 'Jangchilar,Savdogarlar,Nil,Mesopotamiya,Yunon,Sharq,Shon-shuhrat',
  }),
};
export const MAP_KEYS = Object.keys(MAPS);

// Voqealar: UZ ro'yxati events.js da. Bu yerda boshqa xaritalarniki. e: karta ustidagi belgi.
const e = (h, icon, x, ...fx) => ({ h, e: icon, x, do: fx });
const c = (cells, a) => ({ c: cells, a }), r = (cells, k, t = 3) => ({ c: cells, r: k, t });
export const MORE = {
  ny: [
    e('Musobaqa kechasi', 'basketball', 'Medison arenasida final o\'yini! Chipta topolmaganlar devorga qulog\'ini qo\'yib tinglayapti.', c([24], 140), c([21], 60)),
    e('Birja uchib ketdi', 'chart-increasing', 'Uoll-stritda aksiyalar osmonga chiqdi. Brokerlar baqirib, ovozi bo\'g\'ilib qoldi.', c([31], 160)),
    e('Birja quladi', 'chart-decreasing', 'Kimdir tugmani adashib bosdi va birja quladi. Uoll-strit egasi hozir hech kim bilan gaplashmayapti.', c([31], -150), { rich: -60 }),
    e('Yangi yil sharchasi', 'fireworks', 'Tayms-skverda million kishi yangi yilni kutyapti. Hojatxonaga navbat keyingi yilgacha.', r([29], 3), c([29], 80)),
    e('Ko\'prikda tirbandlik', 'bridge-at-night', 'Bruklin ko\'prigida mashinalar uch soatdan beri turibdi. Haydovchilar bir-biri bilan qarindosh bo\'lib ketdi.', c([13, 15], -60), c([4], 50)),
    e('Myuzikl mashhur bo\'ldi', 'performing-arts', 'Brodveydagi yangi myuzikl hammani yig\'latdi, chipta narxi esa yana bir marta.', c([27], 150)),
    e('Kinoga olishyapti', 'clapper-board', 'Tribekada superqahramonlar filmi olinyapti. Portlagan mashina haqiqiy ekan, egasi hali bilmaydi.', r([20], 3), c([20], 50)),
    e('Pitsa urushi', 'pizza', 'Ikki pitsaxona narxni tushira-tushira tekinga berib yubordi. Soho va Chaynataun odamga to\'ldi.', c([19, 22], 80)),
    e('Qor bo\'roni', 'snowflake', 'Bir metr qor yog\'di, shahar to\'xtadi. Faqat bolalar va chana sotuvchilar xursand.', { all: -40 }, c([30], -60)),
    e('Moda haftaligi', 'dress', 'Moda haftaligida hamma g\'alati kiyindi va buni chiroyli dedi. Garment va Soho pul sanayapti.', c([25, 19], 90)),
    e('Jaz festivali', 'saxophone', 'Garlemda ko\'cha jaz festivali. Qo\'shnilar avval politsiya chaqirdi, keyin raqsga tushdi.', c([5, 6], 80)),
    e('Muz qotgan metro', 'metro', 'Metroda konditsioner birinchi marta ishladi va o\'chmay qoldi. Yo\'lovchilar qalpoqda yuribdi.', c([21], -90)),
  ],
  london: [
    e('Qirollik to\'yi', 'crown', 'Shahzoda uylanyapti! Butun London shlyapa kiydi, mehmonxonalar tojdan qimmat bo\'ldi.', c([27, 29, 31], 80)),
    e('Quyuq tuman', 'fog', 'Shunday tuman tushdiki, sayyohlar Big-Benni emas, bir-birini suratga oldi.', c([31, 30], -70)),
    e('Finalga chiqishdi', 'soccer-ball', 'Uemblida final! G\'alabadan keyin butun shahar qo\'shiq aytdi, afsuski hammasi har xil.', c([13], 140), c([21], 40)),
    e('Qulupnay mavsumi', 'strawberry', 'Uimbldonda tennis boshlandi. Qulupnay koptokdan ham tez tugayapti.', r([15], 3), c([15], 50)),
    e('Sirli ish ochildi', 'detective', 'Mashhur izquvar yo\'qolgan marvaridni topdi, u o\'zining cho\'ntagida ekan. Bekker ko\'chasi odamga to\'ldi.', c([29], 150)),
    e('Dinozavr uyg\'ondi', 'sauropod', 'Kensington muzeyida dinozavr skeleti qimirladi. Farrosh ekan, lekin chiptalar tugadi.', r([25], 3)),
    e('Yomg\'ir, yana yomg\'ir', 'umbrella-with-rain-drops', 'Qirq kundan beri yomg\'ir. Londonliklar buni sezmadi, soyabon sotuvchilar esa uy sotib oldi.', { poor: 130 }),
    e('Temza toshdi', 'water-wave', 'Temza qirg\'oqdan chiqdi. Grinvichda qayiqda ishga borish odatga aylandi.', c([1, 27], -60), c([23], 80)),
    e('Karnaval', 'party-popper', 'Notting-xillda karnaval! Musiqa shunchalik balandki, haykallar ham raqsga tushay dedi.', c([20], 130)),
    e('Rok-konsert', 'guitar', 'Brikston va Kamdenda rok kechasi. Qo\'shni buvi shikoyat qilgani chiqib, birinchi qatorda qoldi.', c([3, 8], 80)),
    e('Choy tanqisligi', 'teapot', 'Shaharda choy tugadi. Hamma jim, ko\'chalar bo\'sh, savdo to\'xtadi.', { all: -50 }),
    e('Qizil avtobuslar bepul', 'oncoming-bus', 'Bugun avtobuslar bepul e\'lon qilindi. Avtobus egasi buni gazetadan o\'qib bildi.', c([4], -90), c([19, 22], 50)),
  ],
  paris: [
    e('Sevishganlar kuni', 'heart-with-arrow', 'Parijda bir kunda mingta odam tiz cho\'kdi. Yarmi shunchaki kalitini qidirayotgan ekan. Vandom uzuk sotib charchadi.', c([29], 140), c([31], 60)),
    e('Mona tabassum qildi', 'framed-picture', 'Luvrdagi mashhur xonim kengroq jilmayibdi deyishdi. Navbat daryogacha cho\'zildi.', r([27], 3), c([27], 60)),
    e('Ish tashlash', 'megaphone', 'Parijda ish tashlash. Nimaga qarshiligini hech kim eslolmaydi, lekin metro yurmayapti.', c([21, 14], -80)),
    e('Kruassan rekordi', 'croissant', 'Novvoy uch metrli kruassan pishirdi. Uni ko\'rgani kelganlar yeb ham ketdi.', { all: 50 }),
    e('Eyfel yoritildi', 'sparkles', 'Minoraga yangi chiroqlar qo\'yildi. Endi Parijdagi hamma surat bir xil.', r([31], 2, 4)),
    e('Moda namoyishi', 'high-heeled-shoe', 'Moda namoyishida model xaltacha o\'rniga kruassan ko\'tarib chiqdi. Ertasiga hamma shunday qildi.', c([15, 29], 90)),
    e('Rassomlar qo\'zg\'oloni', 'artist-palette', 'Monmartr rassomlari hamma devorni bo\'yab chiqdi. Shahar hokimi oldin jahli chiqdi, keyin sotib oldi.', c([19, 1], 90)),
    e('Muzeydan o\'g\'irlik', 'detective', 'Orse muzeyidan rasm o\'g\'irlandi. O\'g\'ri ertasiga qaytardi, xonasiga mos kelmabdi.', c([22], -90)),
    e('Uzum hosili', 'grapes', 'Bu yil uzum shunchalik shirinki, asalarilar ta\'tilga chiqdi. Bersi egasi boyidi.', c([3], 160)),
    e('Velomusobaqa', 'bicycle', 'Buyuk velopoyga Parijda tugadi. G\'olib marradan o\'tib ham to\'xtolmadi, Versalgacha bordi.', c([4], 100), c([25], 70)),
    e('Talabalar bayrami', 'graduation-cap', 'Sorbonnada imtihon tugadi. Kutubxona bo\'shadi, kafelar to\'ldi.', c([8, 9, 11], 60)),
    e('Yomg\'irli bahor', 'cloud-with-rain', 'Uch hafta yomg\'ir. Sayyohlar buni romantik dedi, mehmonxona egalari esa qimmat.', c([20, 24], -60)),
  ],
  tokyo: [
    e('Sakura ochildi', 'cherry-blossom', 'Sakura gulladi! Yoyogi bog\'ida o\'tirish uchun joyni kecha band qilish kerak edi.', c([22], 140), c([1], 60)),
    e('Yangi konsol', 'video-game', 'Akixabarada yangi o\'yin konsoli chiqdi. Navbatda turganlar bir-biriga turmushga chiqib ham ulgurdi.', c([9], 150)),
    e('Robot isyoni', 'robot', 'Odaybada robot ofitsiant choychaqa so\'radi. Hammaga yoqib qoldi, endi ijara uch barobar.', r([8], 3)),
    e('Yengil zilzila', 'warning', 'Shahar biroz silkindi. Hech kim qo\'rqmadi, faqat ramen to\'kildi. Tekshiruvga pul ketdi.', { h: -15 }, { all: -20 }),
    e('Sushi olimpiadasi', 'sushi', 'Sukidzida oshpaz bir daqiqada yuzta sushi tayyorladi. Hakamlar yuztasini ham yedi.', c([15], 140)),
    e('Kospley kuni', 'ninja', 'Xarajukuda hamma qahramon kiyimida. Politsiya qaysi ninja haqiqiy ekanini aniqlay olmayapti.', c([17, 24], 80)),
    e('Tayfun', 'tornado', 'Tayfun o\'tdi, soyabonlar Tinch okeaniga uchib ketdi. Reyslar bekor.', c([30], -100), c([8], -50)),
    e('Sadoqatli it', 'dog-face', 'Sibuyada sadoqatli itga yangi haykal qo\'yildi. Haykal yonida uchrashuvlar navbat bilan.', c([24], 130)),
    e('Mushak kechasi', 'fireworks', 'Sumida daryosi ustida o\'n ming mushak otildi. Kimono ijarasi uydan qimmat bo\'ldi.', r([13], 4, 2), c([13], 60)),
    e('Poyezd kechikdi', 'high-speed-train', 'Sinkansen o\'n ikki soniya kechikdi. Boshliq televizorda uzr so\'radi va tovon to\'ladi.', c([14], -120)),
    e('Hammom kuni', 'hot-springs', 'Butun shahar issiq buloqqa bordi. Hamma dam oldi, hamma xursand.', { all: 45 }),
    e('Anime premyerasi', 'clapper-board', 'Yangi anime shahar ko\'chalarida bo\'lib o\'tadi. Muxlislar har bir burilishni topib chiqdi.', c([5, 6], 90), c([29], 60)),
  ],
  future: [
    e('O\'zga sayyoraliklar keldi', 'alien', 'Ular keldi! Urush uchun emas, chegirma uchun. Mars va Oy bazasida bo\'sh xona qolmadi.', c([27, 25], 110)),
    e('Robotlar kasaba uyushmasi', 'robot', 'Botobod robotlari dam olish kunini talab qildi. Nimaga kerakligini o\'zlari ham bilmaydi.', c([6], -80), c([8], -40)),
    e('Quyosh bo\'roni', 'sun', 'Quyosh bo\'roni aloqani uzdi. Odamlar yuz yildan beri birinchi marta derazaga qaradi.', c([24, 30], -90)),
    e('Teleport adashdi', 'cyclone', 'Teleport bir haftadan beri hammani Atlantisga yuboryapti. Atlantis egasi shikoyat qilmayapti.', c([19], 150), c([21], -70)),
    e('Marsda yomg\'ir', 'droplet', 'Marsda birinchi yomg\'ir yog\'di. Kartoshka unib chiqdi, narxlar ham.', r([27], 3)),
    e('Klon janjali', 'dna', 'Klonobodda uchta bir xil hokim saylandi. Uchalasi ham soliqni kamaytirdi.', c([9], 130)),
    e('Neon festivali', 'sparkler', 'Neonobodda yorug\'lik festivali. Kechasi ham quyosh ko\'zoynagi taqishyapti.', c([5], 130), c([12], 50)),
    e('Virus tarqaldi', 'alien-monster', 'Kiber shaharga virus tushdi. Hamma ekranda raqsga tushayotgan mushuk chiqdi.', c([15, 17], -70)),
    e('Dronlar poygasi', 'helicopter', 'Drontepada poyga bo\'ldi. G\'olib marraga uchuvchisidan oldin yetib keldi.', r([13], 4, 2)),
    e('Yangi galaktika', 'milky-way', 'Andromedaga to\'g\'ridan-to\'g\'ri reys ochildi. Yo\'l atigi qirq yil, choy bepul.', c([31], 160)),
    e('Aqlli uylar', 'house-with-garden', 'Uylar o\'zini o\'zi ta\'mirlashni o\'rgandi. Endi ular egasini ham tarbiyalayapti.', { h: 25 }),
    e('Kislorod aksiyasi', 'bubbles', 'Kislorodga bittasiga ikkitasi aksiyasi! Hamma chuqur nafas oldi, stansiya boyidi.', r([23], 3)),
  ],
  ancient: [
    e('Olimpiya o\'yinlari', 'sports-medal', 'Olimpiyada boshlandi! Yuguruvchi shunchalik tez ediki, sandali ertasiga yetib keldi.', c([19], 150)),
    e('Yog\'och ot', 'horse', 'Troya darvozasi oldida katta yog\'och ot paydo bo\'ldi. Ichkariga kiritishdi. Yaxshi fikr emas ekan.', c([1], -90), c([3], 80)),
    e('Nil toshdi', 'water-wave', 'Nil dalalarni to\'ldirdi. Memfis va Fivada bug\'doy odam bo\'yidan oshdi.', c([8, 9], 100)),
    e('Karvon yetib keldi', 'two-hump-camel', 'Ipak karvoni to\'qson kunda yetib keldi. Tuyalar charchagan, savdogarlar baxtli.', c([4], 110), c([24, 25], 60)),
    e('Osma bog\'lar', 'hibiscus', 'Bobildagi osma bog\'lar gulladi. Bog\'bon narvondan tushmay yashayapti.', r([27], 3), c([27], 60)),
    e('Gladiatorlar kechasi', 'crossed-swords', 'Rim arenasida katta jang! Sher tomoshabinlarni ko\'rib o\'zi qochib ketdi.', c([31], 160)),
    e('Bashoratchi gapirdi', 'crystal-ball', 'Delfi bashoratchisi: kimdir boyiydi, kimdir yo\'q, dedi. Hamma aniqligiga qoyil qoldi.', c([22], 100), { rich: -60 }),
    e('Piramida qurilishi', 'desert', 'Gizada yangi piramida boshlandi. Topshirish muddati: yigirma yildan keyin, balki.', r([11], 3, 4)),
    e('Dengiz qaroqchilari', 'pirate-flag', 'Qaroqchilar portni egalladi. Yarmini olib ketishdi, yarmiga chegirma so\'rashdi.', c([30, 21], -80)),
    e('Faylasuflar bahsi', 'owl', 'Afinada ikki faylasuf uch kun bahslashdi. Mavzu esdan chiqdi, lekin tinglovchilar pul to\'ladi.', c([29], 140)),
    e('Filla yurishi', 'elephant', 'Karfagen fillari tog\'dan oshdi. Yo\'l-yo\'lakay hamma uzumni yeb ketdi.', c([5], 110), c([20], -70)),
    e('Suv yo\'li qurildi', 'fountain', 'Akveduk shaharga suv olib keldi. Endi hammomga navbat bor, bahona yo\'q.', r([23], 2), { all: 25 }),
  ],
};
// Hamma xaritaga tushadigan umumiy voqealar
export const COMMON = [
  e('Boylik solig\'i', 'receipt', 'Soliqchi eng boy odamni topib, unga gul bilan kvitansiya olib bordi. Guli tekin ekan.', { rich: -150 }),
  e('Saxiy qo\'shnilar', 'handshake', 'Qo\'shnilar yig\'ilib, eng qiynalgan o\'yinchiga yordam berdi. Kim kambag\'al bo\'lsa, hozir xursand bo\'lsin!', { poor: 150 }),
  e('Katta chegirma', 'shopping-cart', 'Bozorda chegirma e\'lon qilindi. Odam ko\'pligidan sotuvchining o\'zi adashib qoldi.', { all: 50 }),
  e('Tom tekshiruvi', 'hammer-and-wrench', 'Komissiya hamma tomni bittalab tekshirdi. Har bir uy uchun ta\'mir puli to\'lanadi.', { h: -20 }),
  e('Uy narxi oshdi', 'house', 'Uy-joy narxi osmonga chiqdi. Uyi borlar pul oladi, uyi yo\'qlar maslahat.', { h: 25 }),
  e('Umumiy afv', 'unlocked', 'Bayram munosabati bilan zindon eshigi ochildi. Kim ichkarida bo\'lsa, choyini ichib chiqaversin!', { free: 1 }, { all: 30 }),
  e('Bank saxiyligi', 'bank', 'Bank tug\'ilgan kunini nishonlab, qarzlarning beshdan birini kechib yubordi.', { loan: 0.8 }, { all: 20 }),
  e('Foizlar oshdi', 'chart-increasing', 'Bank qattiq gapirdi. Bankdan qarz olganlarning qarzi o\'n besh foizga ko\'paydi.', { loan: 1.15 }, { rich: -40 }),
  e('Mulk ro\'yxati', 'clipboard', 'Amaldorlar hamma mulkni qayta sanab chiqdi. Kimning mulki ko\'p bo\'lsa, hujjat puli ham ko\'p.', { per: -12 }),
  e('Sovg\'alar kuni', 'wrapped-gift', 'Hamma bir-biriga sovg\'a berdi. Yarmi o\'tgan yilgi sovg\'alar, lekin baribir yoqimli.', { all: 40 }),
  e('Omadsiz juma', 'black-cat', 'Bugun hammaning yo\'lini qora mushuk kesib o\'tdi. Mushukka ham qiyin bo\'ldi.', { all: -40 }),
  e('Kambag\'alning omadi', 'four-leaf-clover', 'Eng kambag\'al o\'yinchi yo\'ldan hamyon topib oldi. Egasi noma\'lum, ichi to\'la.', { poor: 120 }),
];
