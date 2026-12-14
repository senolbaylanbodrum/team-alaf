import type { WorkoutProgram } from "@/lib/types";

// Egzersiz kütüphanesi: önceki iki projedeki hareketler birleştirildi (tekrarlar ayıklandı) ve her kas grubu tamamlandı.
// Açıklamalar genel antrenman bilgisidir; tıbbi tavsiye değildir. Ağrı/sakatlık durumunda uzmana danışın.

export type ExerciseLevel = "Başlangıç" | "Orta" | "İleri" | "Tüm Seviyeler";

export interface ExerciseItem {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  level: ExerciseLevel;
  description: string;
  safetyTip: string;
  /** "tekrar" varsayılan; süre bazlı hareketlerde "sn" / "dk" (tekrar alanı süre olarak kullanılır) */
  repUnit?: "tekrar" | "sn" | "dk";
  /** Statik (güvenilir, sabit) SVG işaretlemesi. Kullanıcı girdisi ASLA buraya girmez. */
  diagram?: string;
}

export const MUSCLE_GROUPS = ["Tümü", "Göğüs", "Sırt", "Omuz", "Bacak", "Kol", "Karın / Core", "Kardiyo"];

// Eski HTML'deki (soyut, anatomik olmayan) diyagramlar — olduğu gibi korundu.
const SVG = {
  barbellBench: '<svg viewBox="0 0 120 70" class="w-full h-24"><rect x="20" y="48" width="80" height="6" rx="3" fill="#3F3F46"/><circle cx="60" cy="34" r="7" fill="#D4AF37"/><line x1="25" y1="22" x2="95" y2="22" stroke="#F4F4F5" stroke-width="3" stroke-linecap="round"/><circle cx="22" cy="22" r="6" fill="#D4AF37"/><circle cx="98" cy="22" r="6" fill="#D4AF37"/></svg>',
  inclinePress: '<svg viewBox="0 0 120 70" class="w-full h-24"><line x1="30" y1="55" x2="85" y2="35" stroke="#3F3F46" stroke-width="6" stroke-linecap="round"/><circle cx="72" cy="25" r="6" fill="#D4AF37"/><rect x="52" y="12" width="14" height="5" rx="2" fill="#F4F4F5"/></svg>',
  latPulldown: '<svg viewBox="0 0 120 70" class="w-full h-24"><line x1="60" y1="8" x2="60" y2="26" stroke="#D4AF37" stroke-width="2"/><line x1="35" y1="26" x2="85" y2="26" stroke="#F4F4F5" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="40" r="7" fill="#3F3F46"/></svg>',
  bentRow: '<svg viewBox="0 0 120 70" class="w-full h-24"><line x1="40" y1="55" x2="75" y2="30" stroke="#D4AF37" stroke-width="5" stroke-linecap="round"/><circle cx="82" cy="25" r="6" fill="#F4F4F5"/><circle cx="65" cy="50" r="6" fill="#3F3F46"/></svg>',
  squat: '<svg viewBox="0 0 120 70" class="w-full h-24"><circle cx="60" cy="18" r="6" fill="#D4AF37"/><line x1="35" y1="24" x2="85" y2="24" stroke="#F4F4F5" stroke-width="3"/><path d="M60 25 L48 44 L60 60 M60 25 L72 44 L60 60" stroke="#D4AF37" stroke-width="3" fill="none"/></svg>',
  rdl: '<svg viewBox="0 0 120 70" class="w-full h-24"><line x1="55" y1="60" x2="55" y2="38" stroke="#3F3F46" stroke-width="4"/><line x1="55" y1="38" x2="85" y2="28" stroke="#D4AF37" stroke-width="4"/><circle cx="82" cy="48" r="6" fill="#F4F4F5"/></svg>',
  ohp: '<svg viewBox="0 0 120 70" class="w-full h-24"><circle cx="60" cy="30" r="6" fill="#D4AF37"/><line x1="35" y1="14" x2="85" y2="14" stroke="#F4F4F5" stroke-width="3"/><line x1="60" y1="36" x2="60" y2="62" stroke="#3F3F46" stroke-width="4"/></svg>',
  lateral: '<svg viewBox="0 0 120 70" class="w-full h-24"><circle cx="60" cy="24" r="6" fill="#D4AF37"/><line x1="25" y1="32" x2="95" y2="32" stroke="#F4F4F5" stroke-width="3"/><line x1="60" y1="30" x2="60" y2="62" stroke="#3F3F46" stroke-width="4"/></svg>',
  curl: '<svg viewBox="0 0 120 70" class="w-full h-24"><circle cx="60" cy="20" r="6" fill="#D4AF37"/><path d="M52 34 L52 46 L66 36" stroke="#F4F4F5" stroke-width="3" fill="none"/><circle cx="68" cy="35" r="4" fill="#D4AF37"/></svg>',
  plank: '<svg viewBox="0 0 120 70" class="w-full h-24"><line x1="25" y1="45" x2="95" y2="38" stroke="#D4AF37" stroke-width="5" stroke-linecap="round"/><circle cx="98" cy="34" r="5" fill="#F4F4F5"/></svg>',
  cardio: '<svg viewBox="0 0 120 70" class="w-full h-24"><path d="M15 40 H40 L48 22 L56 52 L64 34 H105" stroke="#D4AF37" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
};

// Kas grubuna göre varsayılan basit diyagramlar (özel diyagramı olmayan hareketler için)
const DEFAULT_DIAGRAMS: Record<string, string> = {
  "Göğüs": SVG.barbellBench,
  "Sırt": SVG.latPulldown,
  "Omuz": SVG.lateral,
  "Bacak": SVG.squat,
  "Kol": SVG.curl,
  "Karın / Core": SVG.plank,
  "Kardiyo": SVG.cardio,
};

const GENERIC_DIAGRAM =
  '<svg viewBox="0 0 120 70" class="w-full h-24"><circle cx="60" cy="35" r="10" fill="#D4AF37"/><line x1="30" y1="35" x2="90" y2="35" stroke="#F4F4F5" stroke-width="3" stroke-linecap="round"/></svg>';

export function diagramFor(ex: ExerciseItem): string {
  return ex.diagram ?? DEFAULT_DIAGRAMS[ex.muscle] ?? GENERIC_DIAGRAM;
}

export const EXERCISE_LIBRARY: ExerciseItem[] = [
  // ------------------------------------------------------------ GÖĞÜS
  { id: "ex-bench-press", name: "Dumbbell Bench Press", muscle: "Göğüs", equipment: "Dumbbell + Sehpa", level: "Başlangıç",
    description: "Sırt kürek kemiklerini hafifçe geride sabitleyerek dumbbell'ları göğüs hizasına kontrollü indirip yukarı itin.",
    safetyTip: "Dirsekleri gövdeye yaklaşık 45 derece açıda tutun; ağırlığı kontrolsüzce bırakmayın.", diagram: SVG.barbellBench },
  { id: "ex-barbell-bench", name: "Barbell Bench Press", muscle: "Göğüs", equipment: "Olimpik Bar + Sehpa", level: "Orta",
    description: "Sırt üstü sehpada kürek kemiklerini sabitleyin, barı göğüs ortasına kontrollü indirip yukarı itin.",
    safetyTip: "Ağır setlerde yanınızda bir spotter bulundurun veya güvenlik pimli rack kullanın.", diagram: SVG.barbellBench },
  { id: "ex-incline-press", name: "Incline Dumbbell Press", muscle: "Göğüs", equipment: "Eğimli Sehpa + Dumbbell", level: "Başlangıç",
    description: "30-45 derece eğimli sehpada üst göğüs bölgesine odaklanarak dumbbell'ları kontrollü itin.",
    safetyTip: "Beli aşırı kavislemeden kalça ve üst sırtı sehpada sabit tutun.", diagram: SVG.inclinePress },
  { id: "ex-pushup", name: "Şınav (Push-up)", muscle: "Göğüs", equipment: "Vücut Ağırlığı", level: "Başlangıç",
    description: "Eller omuz genişliğinden biraz geniş, vücut baştan topuğa düz bir çizgide; göğsü yere yaklaştırıp itin.",
    safetyTip: "Kalçanın sarkmasına izin vermeyin; zorlanıyorsanız dizler yerde veya eller yüksekte yapın." },
  { id: "ex-cable-fly", name: "Cable Fly / Dumbbell Fly", muscle: "Göğüs", equipment: "Kablo veya Dumbbell", level: "Orta",
    description: "Dirsekler hafif bükülü, kolları geniş bir yay çizerek göğüs önünde birleştirin ve yavaşça açın.",
    safetyTip: "Omuz önünü zorlamamak için kolları gövde hizasının çok gerisine açmayın; hafif ağırlık seçin." },

  // ------------------------------------------------------------ SIRT
  { id: "ex-lat-pulldown", name: "Lat Pulldown", muscle: "Sırt", equipment: "Kablo İstasyonu", level: "Başlangıç",
    description: "Göğsü hafifçe yukarı açarak barı köprücük kemiği hizasına çekin, sırt kaslarının kasıldığını hissedin.",
    safetyTip: "Gövdeyi geriye savurmayın; barı boyun arkasına çekmeyin.", diagram: SVG.latPulldown },
  { id: "ex-row", name: "Seated Cable Row / Dumbbell Row", muscle: "Sırt", equipment: "Kablo veya Dumbbell", level: "Başlangıç",
    description: "Omurgayı nötr tutarak dirsekleri kalçaya doğru çekin ve kürek kemiklerini birbirine yaklaştırın.",
    safetyTip: "Alt sırtı yuvarlamayın; karın bölgesini hafifçe sıkı tutun." },
  { id: "ex-bent-row", name: "Barbell Bent-Over Row", muscle: "Sırt", equipment: "Olimpik Bar", level: "Orta",
    description: "Omurga nötr, gövde yaklaşık 45 derece önde; barı karın alt bölgesine çekin ve kontrollü indirin.",
    safetyTip: "Sırt yuvarlanıyorsa ağırlığı azaltın; momentum için gövdeyi sallamayın.", diagram: SVG.bentRow },
  { id: "ex-pullup", name: "Barfiks (Pull-up / Yardımlı)", muscle: "Sırt", equipment: "Barfiks Barı / Yardım Lastiği", level: "Orta",
    description: "Omuzları aşağı çekerek başlayın, çeneyi bar hizasına getirecek şekilde çekin ve kontrollü inin.",
    safetyTip: "Kollar tam uzamışken omuzları kulaklara kaçırmayın; zorlanıyorsanız lastikle veya makineyle yardımlı yapın." },
  { id: "ex-back-extension", name: "Back Extension (Sırt Ekstansiyonu)", muscle: "Sırt", equipment: "Hiperekstansiyon Sehpası / Mat", level: "Başlangıç",
    description: "Kalçadan menteşe yaparak gövdeyi nötr omurga çizgisine kadar kaldırın ve yavaş indirin.",
    safetyTip: "Üst noktada beli aşırı geriye bükmeyin; hareket kalçadan gelsin." },

  // ------------------------------------------------------------ OMUZ
  { id: "ex-lateral-raise", name: "Dumbbell Lateral Raise", muscle: "Omuz", equipment: "Dumbbell", level: "Başlangıç",
    description: "Dirseklerde hafif kırıklıkla kolları omuz hizasına kadar yana kaldırın ve yavaşça indirin.",
    safetyTip: "Hafif-orta ağırlık seçin; omuzları kulaklara çekmeyin.", diagram: SVG.lateral },
  { id: "ex-ohp", name: "Overhead Shoulder Press", muscle: "Omuz", equipment: "Dumbbell veya Bar", level: "Orta",
    description: "Karın kaslarını sıkı tutarak ağırlığı omuz hizasından baş üzerine dikey eksende itin.",
    safetyTip: "Belin geriye kavislenmesini engelleyin; üstte dirsekleri sertçe kilitlemeyin.", diagram: SVG.ohp },
  { id: "ex-face-pull", name: "Face Pull", muscle: "Omuz", equipment: "Kablo + Halat", level: "Başlangıç",
    description: "Halatı yüz hizasına doğru çekerek dirsekleri açın; arka omuz ve üst sırt kaslarını çalıştırır.",
    safetyTip: "Hafif ağırlıkla ve kontrollü yapın; boynu öne uzatmayın." },
  { id: "ex-rear-delt-fly", name: "Rear Delt Fly", muscle: "Omuz", equipment: "Dumbbell", level: "Başlangıç",
    description: "Gövdeyi öne eğip kolları yanlara açarak arka omuzu çalıştırın; dirsekler hafif bükülü.",
    safetyTip: "Çok hafif ağırlık yeterlidir; sırtı yuvarlamayın." },

  // ------------------------------------------------------------ BACAK
  { id: "ex-goblet-squat", name: "Goblet Squat", muscle: "Bacak", equipment: "Dumbbell veya Kettlebell", level: "Başlangıç",
    description: "Ağırlığı göğüs önünde tutarak kalçayı geri ve aşağı alçaltın, topuklardan yere basarak kalkın.",
    safetyTip: "Dizler ayak parmak uçlarıyla aynı yöne baksın; topuklar yerden kalkmasın.", diagram: SVG.squat },
  { id: "ex-back-squat", name: "Barbell Back Squat", muscle: "Bacak", equipment: "Olimpik Bar + Rack", level: "Orta",
    description: "Ayaklar omuz genişliğinde; kalçayı geriye ve aşağı indirip dizleri ayak uçlarıyla hizalı tutarak kalkın.",
    safetyTip: "Ağır setlerde güvenlik barlarını ayarlayın veya spotter kullanın; sırtı nötr tutun.", diagram: SVG.squat },
  { id: "ex-rdl", name: "Romanian Deadlift (RDL)", muscle: "Bacak", equipment: "Bar veya Dumbbell", level: "Orta",
    description: "Dizler hafif bükülü, kalçayı geriye iterek arka bacak (hamstring) esnemesini hissedin.",
    safetyTip: "Sırtı düz tutun; esneme bittiğinde zorla aşağı inmeyin.", diagram: SVG.rdl },
  { id: "ex-leg-press", name: "Leg Press", muscle: "Bacak", equipment: "Leg Press Makinesi", level: "Başlangıç",
    description: "Ayaklar platformda omuz genişliğinde; dizleri kontrollü bükerek platformu indirin ve itin.",
    safetyTip: "Üstte dizleri tamamen kilitlemeyin; alt sırtın ve kalçanın sırtlıktan kalkmasına izin vermeyin." },
  { id: "ex-lunge", name: "Yürüyüş / Sabit Lunge", muscle: "Bacak", equipment: "Vücut Ağırlığı veya Dumbbell", level: "Başlangıç",
    description: "Öne adım atıp iki dizi yaklaşık 90 derece bükün; ön ayağın topuğundan iterek başlangıca dönün.",
    safetyTip: "Ön dizi ayak parmak hizasını çok aşmayacak şekilde ve ayakla aynı yöne bakacak şekilde tutun." },
  { id: "ex-hip-thrust", name: "Hip Thrust", muscle: "Bacak", equipment: "Sehpa + Bar veya Dumbbell", level: "Orta",
    description: "Üst sırt sehpada, ayaklar yerde; kalçayı yukarı iterek gövdeyi yere paralel düz bir çizgiye getirin.",
    safetyTip: "Üstte beli aşırı bükmeyin; çene hafif içeride, hareket kalçadan gelsin." },
  { id: "ex-calf-raise", name: "Calf Raise (Baldır)", muscle: "Bacak", equipment: "Makine veya Basamak", level: "Başlangıç",
    description: "Parmak uçlarında yükselip üstte kısa durun, topukları kontrollü olarak aşağı bırakın.",
    safetyTip: "Dengeniz için bir yere tutunun; sekmeden, yavaş tempoda yapın." },

  // ------------------------------------------------------------ KOL
  { id: "ex-bicep-curl", name: "Barbell / Dumbbell Curl", muscle: "Kol", equipment: "Dumbbell veya Bar", level: "Başlangıç",
    description: "Dirsekleri gövde yanında sabit tutarak ön kolları yukarı bükün ve yavaşça indirin.",
    safetyTip: "Gövdeyi sallayarak ivme kazanmayın; ağırlığı kontrolsüz bırakmayın.", diagram: SVG.curl },
  { id: "ex-hammer-curl", name: "Hammer Curl", muscle: "Kol", equipment: "Dumbbell", level: "Başlangıç",
    description: "Avuç içleri birbirine bakacak şekilde (nötr tutuş) dumbbell'ları bükün; ön kol ve pazıyı çalıştırır.",
    safetyTip: "Bileği nötr tutun; omuzları öne atmayın." },
  { id: "ex-tricep-pushdown", name: "Cable Tricep Pushdown", muscle: "Kol", equipment: "Kablo İstasyonu", level: "Başlangıç",
    description: "Dirsekleri sabit tutarak ön kolu aşağı doğru uzatın ve arka kolu (triceps) sıkın.",
    safetyTip: "Omuzların öne düşmesine ve dirseklerin açılmasına izin vermeyin." },
  { id: "ex-overhead-tri", name: "Overhead Triceps Extension", muscle: "Kol", equipment: "Dumbbell veya Kablo", level: "Orta",
    description: "Ağırlığı baş arkasına indirip dirsekleri yukarı sabit tutarak kolu uzatın.",
    safetyTip: "Dirsek eklemini zorlamamak için orta ağırlık seçin; belin kavislenmesini engelleyin." },
  { id: "ex-bench-dip", name: "Bench Dip", muscle: "Kol", equipment: "Sehpa / Bank", level: "Başlangıç",
    description: "Eller sehpada, kalça önde; dirsekleri bükerek vücudu alçaltın ve itin.",
    safetyTip: "Omuz rahatsızlığı hissederseniz bırakın; çok derine inmeyin (üst kol yere paralel yeterli)." },

  // ------------------------------------------------------------ KARIN / CORE
  { id: "ex-plank", name: "Plank (Core Stabilizasyon)", muscle: "Karın / Core", equipment: "Mat", level: "Başlangıç", repUnit: "sn",
    description: "Ön kollar ve ayak parmakları üzerinde baş, sırt ve kalçayı tek düzlemde sabitleyin. Tekrar alanına süreyi (sn) yazın.",
    safetyTip: "Kalçanın sarkması veya yukarı kalkması durumunda seti bitirip formu düzeltin.", diagram: SVG.plank },
  { id: "ex-crunch", name: "Crunch", muscle: "Karın / Core", equipment: "Mat", level: "Başlangıç",
    description: "Sırt üstü, dizler bükülü; omuzları yerden hafifçe kaldırarak karın kaslarını kısaltın.",
    safetyTip: "Boynu elle çekmeyin; hareket karından gelsin, bel yerde kalsın." },
  { id: "ex-leg-raise", name: "Leg Raise (Bacak Kaldırma)", muscle: "Karın / Core", equipment: "Mat veya Barfiks", level: "Orta",
    description: "Bacakları birleşik şekilde yukarı kaldırıp kontrollü indirin; alt karın bölgesini çalıştırır.",
    safetyTip: "Bel yerden kalkıyorsa dizleri bükün veya hareket aralığını azaltın." },
  { id: "ex-dead-bug", name: "Dead Bug", muscle: "Karın / Core", equipment: "Mat", level: "Başlangıç",
    description: "Sırt üstü, kollar ve bacaklar havada; karşı kol-bacağı bel yerden kalkmadan sırayla uzatın.",
    safetyTip: "Bel boşluğunu yere yakın tutun; yavaş ve kontrollü ilerleyin." },
  { id: "ex-side-plank", name: "Side Plank (Yan Plank)", muscle: "Karın / Core", equipment: "Mat", level: "Orta", repUnit: "sn",
    description: "Yan yatıp ön kolunuza yaslanarak kalçayı kaldırın, vücudu düz çizgide tutun. Tekrar alanına süreyi (sn) yazın.",
    safetyTip: "Kalçanın düşmesine izin vermeyin; omuz ağrısı olursa dizler yerde yapın.", diagram: SVG.plank },

  // ------------------------------------------------------------ KARDİYO
  { id: "ex-zone2", name: "Zone 2 Eğimli Yürüyüş / Koşu", muscle: "Kardiyo", equipment: "Koşu Bandı veya Dış Mekan", level: "Tüm Seviyeler", repUnit: "dk",
    description: "Konuşabileceğiniz rahat tempoda 20-35 dakika aerobik kardiyo. Tekrar alanına süreyi (dk) yazın.",
    safetyTip: "Isınarak başlayın; baş dönmesi veya göğüs ağrısı hissederseniz durun ve bir sağlık uzmanına danışın.", diagram: SVG.cardio },
  { id: "ex-rowing", name: "Kürek Makinesi", muscle: "Kardiyo", equipment: "Kürek Ergometresi", level: "Başlangıç", repUnit: "dk",
    description: "Önce bacaklarla iterek, sonra gövde ve kollarla çekin; dönüşü ters sırayla yapın. Süreyi (dk) yazın.",
    safetyTip: "Sırtı yuvarlamayın; gücü bacaklardan alın." },
  { id: "ex-bike", name: "Bisiklet (Sabit / Dış Mekan)", muscle: "Kardiyo", equipment: "Bisiklet", level: "Tüm Seviyeler", repUnit: "dk",
    description: "Düşük eklem yükü ile dayanıklılık geliştiren kardiyo. Süreyi (dk) yazın.",
    safetyTip: "Selenin yüksekliğini dizi tam kilitlemeyecek şekilde ayarlayın; dışarıda kask takın." },
  { id: "ex-jump-rope", name: "İp Atlama", muscle: "Kardiyo", equipment: "Atlama İpi", level: "Orta", repUnit: "dk",
    description: "Bileklerle çevirip ayak uçlarında hafifçe sekerek ritmik atlayın. Süreyi (dk) yazın.",
    safetyTip: "Yumuşak ve düz zemin seçin; bilek, diz veya baldır ağrısı olursa bırakın." },
];

const BY_ID = new Map(EXERCISE_LIBRARY.map((e) => [e.id, e]));

export function getExercise(id: string): ExerciseItem | undefined {
  return BY_ID.get(id);
}

function pe(id: string, sets: number, reps: number, restSeconds: number) {
  const ex = BY_ID.get(id);
  if (!ex) throw new Error(`Bilinmeyen egzersiz: ${id}`);
  return { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, sets, reps, restSeconds };
}

export const STARTER_PROGRAMS: WorkoutProgram[] = [
  {
    id: "starter-fullbody", title: "Full Body Temel Güç", focusArea: "Tüm Vücut & Adaptasyon", createdAt: "",
    exercises: [pe("ex-goblet-squat", 3, 10, 90), pe("ex-bench-press", 3, 10, 90), pe("ex-lat-pulldown", 3, 10, 90), pe("ex-ohp", 3, 8, 90), pe("ex-plank", 3, 30, 60)],
  },
  {
    id: "starter-upper", title: "Üst Vücut Hipertrofi", focusArea: "Göğüs, Sırt, Omuz & Kol", createdAt: "",
    exercises: [pe("ex-incline-press", 3, 10, 90), pe("ex-bent-row", 3, 10, 90), pe("ex-lateral-raise", 3, 12, 60), pe("ex-bicep-curl", 3, 12, 60), pe("ex-tricep-pushdown", 3, 12, 60)],
  },
  {
    id: "starter-lower", title: "Alt Vücut & Kondisyon", focusArea: "Bacak Gücü & Kardiyo", createdAt: "",
    exercises: [pe("ex-back-squat", 3, 8, 120), pe("ex-rdl", 3, 10, 90), pe("ex-lunge", 3, 10, 60), pe("ex-plank", 3, 30, 60), pe("ex-zone2", 1, 20, 0)],
  },
  {
    id: "starter-beginner-3day", title: "Başlangıç Tüm Vücut (3 Gün/Hafta)", focusArea: "Genel Güç & Kondisyon", createdAt: "",
    exercises: [pe("ex-goblet-squat", 3, 10, 90), pe("ex-pushup", 3, 8, 90), pe("ex-row", 3, 10, 90), pe("ex-lateral-raise", 3, 12, 60), pe("ex-dead-bug", 3, 10, 45)],
  },
];
