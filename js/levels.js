// The journey: six regions, twenty-four stages with different missions and a final battle in the gang's lair,
// then a second chapter on the salt flats ending with the armoured train, a third on the pearl islands ending
// with the giant submarine, a fourth in the City of Brass ending with the brass giant, endless stages after that,
// a daily challenge everyone shares, and codes for sharing maps made in the editor.
// Maps are 13x13 tiles of 16px:
//   .  sand        #  mud wall     @  fort stone   ~  water       %  palm        -  dune       *  quicksand
//   [ ] ^ _  mud halves (left, right, top, bottom)     { } / \  stone halves
//   T  enemy tower   Q  water skin   L  lantern   B  dhow on the water (two tiles wide)
//   w  open sea for the pirate ship (water that is never filled in)      C  a cage with a prisoner
//   =  the dry bed of a wadi, where the flash floods run
//   :  salt crust, smooth and slippery      r  railway sleepers and rails (ground the armoured train runs on)
//   b v  wooden bridge crossed sideways / up and down (a blast sinks it for a while)      h u  the same planks, too strong to sink
//   m n  copper mirrors standing on the slant of \ and /: shells and beams glance off them
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};

  const REGION_ORDER = ['desert', 'oasis', 'mountains', 'coast', 'oldcity', 'wadi'];
  const REGIONS = {
    desert: { name: 'الصحراء', maqam: 'hijaz', mix: [6, 4, 0, 0, 1], icon: 'dune' },
    oasis: { name: 'الواحات', maqam: 'bayati', mix: [5, 4, 0, 3, 1], icon: 'palm' },
    mountains: { name: 'الجبال', maqam: 'kurd', mix: [4, 4, 3, 2, 2], icon: 'stone' },
    coast: { name: 'الساحل', maqam: 'saba', mix: [4, 4, 3, 3, 3], icon: 'dhow' },
    oldcity: { name: 'المدينة القديمة', maqam: 'rast', mix: [3, 4, 3, 3, 4], icon: 'lantern' },
    wadi: { name: 'وادي السيول', maqam: 'sikah', mix: [4, 4, 3, 3, 4], icon: 'wadi' },
    // the last battle only: a black lava field where the gang's sultan waits (never in arenas or the daily)
    harra: { name: 'حرّة العقارب', maqam: 'hijazkar', mix: [3, 4, 4, 3, 4], icon: 'harra', finale: true },
    // the second chapter: white salt flats and pink brine lakes on the road to the sea
    salt: { name: 'سبخة الملح', maqam: 'ajam', mix: [3, 4, 4, 4, 4], icon: 'salt', chapter: 2 },
    // the third chapter: sandy islands in a turquoise sea, joined by wooden bridges
    pearl: { name: 'جزر اللؤلؤ', maqam: 'nawaathar', mix: [4, 4, 4, 2, 4], icon: 'pearl', chapter: 3 },
    // the fourth chapter: the City of Brass out of the old tales, with its copper mirrors
    brass: { name: 'مدينة النحاس', maqam: 'nikriz', mix: [3, 4, 3, 2, 4], icon: 'brass', chapter: 4 },
  };
  const FINALE = 'harra', CHAPTER2 = 'salt', CHAPTER3 = 'pearl', CHAPTER4 = 'brass';
  const LATER = [FINALE, CHAPTER2, CHAPTER3, CHAPTER4];
  const regionIndex = r => (LATER.includes(r) ? REGION_ORDER.length + LATER.indexOf(r) : REGION_ORDER.indexOf(r));
  // the endless arenas after the journey visit the salt flats and the islands too; the survival arena, with its
  // big land bosses and its building between waves, stays on solid ground
  const ROTATION = REGION_ORDER.concat(CHAPTER2, CHAPTER3, CHAPTER4), DRY = REGION_ORDER.concat(CHAPTER2, CHAPTER4);

  const MISSIONS = {
    defend: { name: 'دافع عن البئر', well: true },
    collect: { name: 'اجمع القِرَب', well: false },
    towers: { name: 'دمّر الأبراج', well: true },
    escort: { name: 'رافق القافلة', well: false },
    survive: { name: 'اصمد حتى الفجر', well: true },
    boss: { name: 'اهزم الزعيم', well: true },
    rescue: { name: 'حرّر الأسرى', well: true },
    vip: { name: 'احمِ القائد سالم', well: false },
    intercept: { name: 'اعترض الغنيمة', well: false },
    tutorial: { name: 'الدرس الأول', well: true },
    duel: { name: 'آخر من يصمد', well: false },
    flag: { name: 'خطف الراية', well: false },
    arena: { name: 'اصمد موجة بعد موجة', well: true },
    hill: { name: 'السيطرة على البئر', well: false },
  };

  // tune: small corrections where playing every stage many times (tests/play.js balance) showed one far harder or
  // easier than its neighbours. well: extra health for the well; spawn: longer (above 1)
  // or shorter waits between raiders; fewer: that many fewer on the field at once;
  // elite: every raider comes as this kind of elite; barrels: how many oil barrels stand about;
  // spare: prisoners who may be lost beyond the usual; tough: extra health for each prisoner; the rest replaces the mission's usual numbers
  const CAMPAIGN = [
    { region: 'desert', mission: 'defend', time: 'day', seed: 11, name: 'طلائع العقارب', brief: 'وصلت طلائع عصابة العقارب إلى أطراف الصحراء. احمِ بئر الواحة ودمّر المركبات المهاجمة.' },
    { region: 'desert', mission: 'collect', time: 'dawn', seed: 23, name: 'قِرَب الفجر', brief: 'بعثرت العاصفة قِرَب الماء في الرمال. اجمعها قبل أن يسرقها الجوّالون.' },
    { region: 'desert', mission: 'towers', time: 'day', seed: 37, name: 'أبراج الرمل', brief: 'بنى العقارب أبراجاً تخرج منها مركباتهم. اهدمها كلها لتتوقف الغارات.' },
    { region: 'desert', mission: 'boss', time: 'dusk', seed: 41, name: 'ملك العقارب', brief: 'ملك العقارب بنفسه يزحف نحو البئر مع الغروب. إذا وقفت في طريقه اندفع نحوك بكلّابتيه، فابتعد عن خطّه حين يرتجف!' },
    { region: 'oasis', mission: 'escort', time: 'dawn', seed: 53, name: 'قافلة التمر', brief: 'قافلة التمر تعبر الواحة مع الفجر. احمِ الجمال حتى تصل إلى الطرف الآخر.' },
    { region: 'oasis', mission: 'rescue', time: 'day', seed: 67, name: 'أسرى الواحة', brief: 'أسر العقارب بعض أهل الواحة وحبسوهم في أقفاص. حطّم الأقفاص، ثم اقترب من كل أسير ليمشي خلفك حتى البئر.' },
    { region: 'oasis', mission: 'survive', time: 'night', seed: 71, tune: { well: 2 }, name: 'ليلة النخيل', brief: 'هجوم ليلي بين النخيل. لا ترى إلا ما يضيئه مصباحك والفوانيس. اصمد حتى الفجر.' },
    { region: 'oasis', mission: 'boss', time: 'dusk', seed: 83, name: 'قلعة البحيرة', brief: 'قلعة متحركة أخرى عند البحيرة، ومعها حرّاسها. أطلق عليها كل ما لديك.' },
    { region: 'mountains', mission: 'towers', time: 'day', seed: 97, name: 'أبراج الجبل', brief: 'تحصّن العقارب بين الصخور. اهدم أبراجهم في الممرات الجبلية.' },
    { region: 'mountains', mission: 'vip', time: 'dawn', seed: 101, name: 'موكب القائد', brief: 'سأخرج بنفسي لأتفقّد مواقعنا في الجبال. احمِ عربتي البيضاء حتى أنهي جولتي، وسأطلق بنفسي على من يعترض طريقي.' },
    { region: 'mountains', mission: 'collect', time: 'day', seed: 113, name: 'ينابيع الجبل', brief: 'نبع الجبل ملأ القِرَب. اجمعها وأعدها إلى الواحة.' },
    { region: 'mountains', mission: 'boss', time: 'dusk', seed: 127, name: 'المنجنيق العملاق', brief: 'نصب العقارب منجنيقاً عملاقاً بين الصخور. يرمي ثلاث صخرات معاً، وبعضها يبقى حيث يسقط. لا تقف في مكان واحد!' },
    { region: 'coast', mission: 'defend', time: 'day', seed: 131, name: 'المرفأ', brief: 'المراكب في المرفأ والعقارب على الساحل. احمِ البئر وأهل الساحل.' },
    { region: 'coast', mission: 'survive', time: 'night', seed: 149, name: 'ليلة الساحل', brief: 'هجوم ليلي على الشاطئ. الفوانيس دليلك حتى يطلع الفجر.' },
    { region: 'coast', mission: 'escort', time: 'dusk', seed: 157, name: 'قافلة اللؤلؤ', brief: 'قافلة تحمل اللؤلؤ من المرفأ إلى المدينة. أوصلها سالمة.' },
    { region: 'coast', mission: 'boss', time: 'dusk', seed: 163, tune: { bossHp: 72 }, name: 'سفينة القراصنة', brief: 'سفينة قراصنة حالفت العقارب وتقصف الساحل من البحر. أطلق عليها من الشاطئ، وابتعد عن مستوى مدافعها الجانبية.' },
    { region: 'oldcity', mission: 'towers', time: 'day', seed: 173, name: 'أسوار المدينة', brief: 'نصب العقارب أبراجهم في أزقة المدينة القديمة. حرّر المدينة منها.' },
    { region: 'oldcity', mission: 'collect', time: 'dawn', seed: 181, name: 'سقاية الحي', brief: 'أهل الحي عطشى. اجمع القِرَب من الأزقة قبل أن يأخذها العقارب.' },
    { region: 'oldcity', mission: 'survive', time: 'night', seed: 191, tune: { seconds: 105, well: 1 }, name: 'ليلة السوق', brief: 'آخر هجوم ليلي على سوق المدينة. اصمد حتى الفجر.' },
    { region: 'oldcity', mission: 'boss', time: 'dusk', seed: 199, name: 'القلعة الكبرى', brief: 'زعيم العقارب بنفسه في القلعة الكبرى. كلما أصبته غضب أكثر: يستدعي رجاله ثم يندفع نحوك. انتصر عليه لتتحرّر المدينة!' },
    { region: 'wadi', mission: 'defend', time: 'day', seed: 211, name: 'مدخل الوادي', brief: 'فرّ من بقي من العقارب إلى وادي السيول. احذر: حين تسمع هدير الماء ابتعد عن مجرى الوادي، فالسيل يجرف كل ما فيه… وقد يجرف العقارب أيضاً!' },
    { region: 'wadi', mission: 'intercept', time: 'dawn', seed: 223, name: 'الغنيمة المسروقة', brief: 'عربات العقارب تهرب بما نهبوه من المدينة. دمّرها قبل أن تخرج من الوادي، وقف في طريقها لتوقفها.' },
    { region: 'wadi', mission: 'survive', time: 'night', seed: 227, tune: { well: 1 }, name: 'ليلة السيل', brief: 'ليلة ممطرة في أعالي الجبال، والسيول تنحدر إلى الوادي. اصمد حتى الفجر، وراقب المجرى.' },
    { region: 'wadi', mission: 'boss', time: 'dusk', seed: 239, tune: { well: 3, bossHp: 115 }, name: 'الحفّار العملاق', brief: 'آخر أسلحة العقارب: حفّار عملاق يغوص تحت الرمل ثم يخرج من تحتك! إذا تشقّقت الأرض حولك فابتعد فوراً، واضربه حين يظهر. بعده لا يبقى إلا سلطان العقارب نفسه!' },
    { region: 'harra', mission: 'boss', time: 'dusk', seed: 251, tune: { bossHp: 135, well: 3 }, final: true, epilogue: 'end', name: 'الملحمة الأخيرة', brief: 'هنا في حرّة العقارب السوداء ينتظر سلطانهم. تعلّم حيل كل زعمائه: يندفع كالملك، ويقصف كالقلعة، ويرمي الصخور كالمنجنيق، ويطلق من جانبيه كالسفينة، ويستدعي رجاله كالزعيم، ثم يغوص كالحفّار. انتصر عليه لتكتمل الرحلة!' },
    // ---------- the second chapter: the sultan's vizier flees across the salt flats with the treasure ----------
    { region: 'salt', mission: 'defend', time: 'day', seed: 263, name: 'حافة السبخة', brief: 'هرب وزير السلطان بكنز الواحات نحو البحر عبر سبخة الملح. القشرة البيضاء اللامعة زلقة: إذا تركت الأزرار انزلقت عربتك قليلاً. احمِ البئر من بقايا العصابة.' },
    { region: 'salt', mission: 'intercept', time: 'dawn', seed: 271, name: 'عربات الكنز', brief: 'عربات الوزير تحمل الكنز على طريق الملح. أوقفها قبل أن تفلت، واحذر الانزلاق عند المنعطفات.' },
    { region: 'salt', mission: 'rescue', time: 'day', seed: 277, tune: { well: 4, cageHp: 4, spawn: 1.6, fewer: 2, spare: 1, tough: 1 }, name: 'أسرى الملّاحات', brief: 'سخّر الوزير الأسرى في جمع الملح. حطّم الأقفاص وقُدهم إلى البئر. وفي حرّ الظهيرة قد يخدعك السراب بمركبات لا وجود لها!' },
    { region: 'salt', mission: 'survive', time: 'night', seed: 283, tune: { well: 2 }, name: 'ليلة البحيرة الوردية', brief: 'ليلة على شاطئ البحيرة الوردية، والعصابة تهاجم من كل جهة. اصمد حتى الفجر.' },
    { region: 'salt', mission: 'escort', time: 'day', seed: 293, name: 'قافلة الملح', brief: 'قافلة الملح تعود إلى الواحات بعد أن طردنا العصابة من الملّاحات. رافقها حتى الطرف الآخر.' },
    { region: 'salt', mission: 'boss', time: 'dusk', seed: 307, tune: { bossHp: 140 }, final: true, epilogue: 'end2', name: 'القطار المدرّع', brief: 'آخر ما بقي للوزير: قطار مدرّع يعبر السبخة على سكّته ويقصف كل ما حوله. لا تقف على السكة حين تسمع صفّارته! دمّر عرباته المسلّحة ثم القاطرة.' },
    // ---------- the third chapter: the vizier slips away to the pearl islands and hides under the sea ----------
    { region: 'pearl', mission: 'defend', time: 'day', seed: 311, name: 'مرفأ المحّار', brief: 'أفلت الوزير من قطاره إلى جزر اللؤلؤ. الجسور الخشبية طريقك بين الجزر، لكن القنابل تغرقها ساعة ثم يصلحها الغوّاصون. احمِ بئر المرفأ، والتقط المحّار فيه لؤلؤ!' },
    { region: 'pearl', mission: 'towers', time: 'day', seed: 337, tune: { well: 5 }, name: 'أبراج المنارة', brief: 'حوّل رجال الوزير منارات الجزر إلى أبراج. اعبر الجسور واهدمها كلها لتعود السفن آمنة.' },
    { region: 'pearl', mission: 'collect', time: 'dawn', seed: 347, name: 'قِرَب الجزر', brief: 'أهل الجزر بلا ماء عذب، والقِرَب مبعثرة على الشواطئ. اجمعها قبل أن يسبقك الجوّالون فوق الجسور.' },
    { region: 'pearl', mission: 'vip', time: 'day', seed: 353, name: 'موكب الجسور', brief: 'سأعبر الجسور بنفسي لأطمئن على الغوّاصين. احمِ عربتي من جزيرة إلى جزيرة حتى أنهي جولتي.' },
    { region: 'pearl', mission: 'survive', time: 'night', seed: 367, tune: { well: 6 }, name: 'ليلة المنارة', brief: 'انطفأت المنارة، والعصابة تعبر الجسور في الظلام. أضواء عربتك تكشف ما أمامك وتكشفك أيضاً، فأطفئها حين تريد أن تختبئ. اصمد حتى الفجر.' },
    { region: 'pearl', mission: 'boss', time: 'dusk', seed: 373, tune: { well: 1 }, final: true, epilogue: 'end3', name: 'الغوّاصة العملاقة', brief: 'الوزير في غوّاصة عملاقة تحت الماء! لا تصيبها وهي غاطسة. راقب الفقاعات لتعرف أين تصعد، واضربها وهي على السطح، وابتعد عن الجسر حين ترى طوربيدها قادماً.' },
    // ---------- the fourth chapter: with the key he hid, the vizier wakes the giant of the City of Brass ----------
    { region: 'brass', mission: 'defend', time: 'day', seed: 431, name: 'بوابة النحاس', brief: 'هذه مدينة النحاس التي حكت عنها الجدّات! مراياها المائلة تردّ القذيفة إلى جهة أخرى، فأصب بها من يختبئ خلف الجدران. لكن احذر: قذائفهم ترتدّ أيضاً.' },
    { region: 'brass', mission: 'rescue', time: 'dawn', seed: 443, tune: { spare: 1, tough: 2 }, name: 'أسرى المرايا', brief: 'حبس الوزير صنّاع النحاس في أقفاص ليصلحوا له المارد. حطّم الأقفاص وأعد الصنّاع إلى البئر.' },
    { region: 'brass', mission: 'towers', time: 'day', seed: 457, tune: { well: 1, towerHp: 24 }, name: 'أبراج المرايا', brief: 'أبراج الوزير تحرس ساحات المدينة. اهدمها كلها، وتذكّر أن القذيفة التي ترتدّ عن المرآة تضرب أقوى.' },
    { region: 'brass', mission: 'intercept', time: 'dusk', seed: 461, tune: { wagons: 6, wagonHp: 9 }, name: 'قافلة التروس', brief: 'عربات الوزير تحمل تروس المارد إلى ساحة القصر. أوقفها قبل أن تخرج من المدينة!' },
    { region: 'brass', mission: 'survive', time: 'night', seed: 479, tune: { well: 3 }, name: 'ليلة الهمس', brief: 'في الليل تهمس تماثيل المدينة، والعصابة تتسلّل بين المرايا. راقب اللمعان واصمد حتى الفجر.' },
    { region: 'brass', mission: 'boss', time: 'dusk', seed: 487, tune: { well: 5 }, final: true, epilogue: 'end4', name: 'مارد النحاس', brief: 'استيقظ المارد! صفائحه تدور حوله وتردّ القذائف، فأطلق من الفراغ بينها. وحين يحمرّ خطّه ابتعد: شعاعه ينعكس في المرايا، وقد يعود إليه هو!' },
  ];

  // Stages that no road leads to: each opens when enough pieces of the treasure map have been dug up
  const SECRETS = [
    { need: 12, reward: 600, level: 12, region: 'oasis', mission: 'defend', time: 'night', seed: 401, tune: { elite: 'ghost', enemies: 18, well: 3 }, name: 'واحة الأشباح',
      brief: 'قادتنا الخريطة إلى واحة منسية لا يعيش فيها إلا الأشباح! كل من يهاجمك هنا يختفي ويظهر، فلا تطلق إلا حين تراه.' },
    { need: 24, reward: 1200, level: 18, region: 'mountains', mission: 'survive', time: 'dusk', seed: 409, tune: { barrels: 14, seconds: 110, well: 2, spawn: 0.8 }, name: 'مخزن البارود',
      brief: 'هنا خبّأ العقارب براميلهم كلها. اتركهم يقتربون منها ثم أطلق… وابتعد أنت عنها!' },
    { need: 37, reward: 2500, level: 24, region: 'oldcity', mission: 'towers', time: 'dusk', seed: 419, tune: { elite: 'gold', well: 3, towerHp: 22 }, name: 'مدينة الذهب المفقودة',
      brief: 'اكتملت الخريطة! هذه مدينة الذهب التي حكى عنها الأجداد. حرّاسها مدرّعون بالذهب، وكل واحد منهم يساوي كيساً من الدراهم.' },
  ];

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  // Tiles that must stay clear for spawns, the well, the boss and the caravan road
  function reserved(x, y, o) {
    if (y === 0 && (x === 0 || x === 6 || x === 12)) return true;
    if (y === 12 && (x === 2 || x === 4 || x === 8 || x === 10)) return true;
    if (o.well && y >= 11 && x >= 5 && x <= 7) return true;
    if (o.boss && y <= 2 && x >= 4 && x <= 8) return true;
    return !!(o.road && o.road.has(x + ',' + y));
  }

  const MIRROR = { '[': ']', ']': '[', '{': '}', '}': '{', m: 'n', n: 'm' };

  // ---------- region painters ----------
  function painter(grid, rand, mirrored) {
    const put = (x, y, ch) => {
      if (x < 0 || y < 0 || x > 12 || y > 12) return;
      grid[y][x] = ch;
      if (mirrored) grid[y][12 - x] = MIRROR[ch] || ch;
    };
    const blob = (x0, y0, w, h, ch, density) => {
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (rand() < (density || 1)) put(x, y, ch);
    };
    const line = (x0, y0, len, horizontal, ch) => {
      for (let i = 0; i < len; i++) put(horizontal ? x0 + i : x0, horizontal ? y0 : y0 + i, ch);
    };
    const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
    return { put, blob, line, ri };
  }

  const PAINT = {
    desert(grid, rand, k) {
      const { blob, line, put, ri } = painter(grid, rand, true);
      for (let i = 0; i < 4 + k * 3; i++) blob(ri(0, 5), ri(1, 10), ri(2, 3), ri(1, 2), '-', 0.85);
      for (let i = 0; i < 3 + k * 3; i++) line(ri(0, 5), ri(1, 10), ri(2, 4), rand() < 0.5, '#');
      for (let i = 0; i < 1 + k * 2; i++) put(ri(1, 5), ri(2, 9), '@');
      for (let i = 0; i < 1 + k; i++) put(ri(1, 5), ri(2, 9), '*');
      for (let i = 0; i < ri(0, 2); i++) put(ri(0, 5), ri(1, 10), '%');
    },
    oasis(grid, rand, k) {
      const { blob, put, ri } = painter(grid, rand, true);
      const py = ri(4, 6);
      blob(5, py, 2, 2, '~');
      for (const [x, y] of [[4, py], [4, py + 1], [5, py - 1], [6, py - 1], [5, py + 2], [6, py + 2]]) if (rand() < 0.75) put(x, y, '%');
      if (rand() < 0.7) { const sx = ri(1, 2), sy = ri(7, 9); blob(sx, sy, 2, 1, '~'); put(sx, sy - 1, '%'); put(sx + 2, sy, '%'); }
      for (let i = 0; i < 2 + k * 2; i++) { const x = ri(0, 4), y = ri(1, 9); blob(x, y, 2, 2, '#', 0.8); }
      for (let i = 0; i < 1 + k; i++) put(ri(2, 5), ri(3, 9), '*');
      for (let i = 0; i < 1 + k * 2; i++) blob(ri(0, 5), ri(1, 10), 2, 1, '-', 0.8);
      for (let i = 0; i < k; i++) put(ri(0, 5), ri(1, 10), '@');
    },
    mountains(grid, rand, k) {
      const { blob, line, put, ri } = painter(grid, rand, true);
      for (let i = 0; i < 3 + k * 2; i++) line(ri(0, 5), ri(1, 10), ri(2, 4), rand() < 0.6, '@');
      for (let i = 0; i < 2 + k; i++) line(ri(0, 5), ri(1, 10), ri(2, 3), rand() < 0.5, '#');
      for (let i = 0; i < 2 + k; i++) blob(ri(0, 5), ri(1, 10), 2, 2, '-', 0.7);
      for (let i = 0; i < 1; i++) put(ri(1, 5), ri(3, 9), '*');
      if (rand() < 0.5) put(ri(1, 4), ri(3, 9), '~');
    },
    coast(grid, rand, k) {
      const { blob, line, put, ri } = painter(grid, rand, false);
      for (let y = 2; y <= 12; y++) { grid[y][0] = '~'; grid[y][1] = '~'; if (rand() < 0.3 && y > 3) grid[y][2] = '~'; }
      grid[3][0] = 'B'; grid[9][0] = 'B';
      for (const y of [3, 9]) { grid[y][1] = '~'; }
      line(0, 6, 3, true, '@');
      for (let y = 2; y <= 11; y++) if (grid[y][2] !== '~' && rand() < 0.35) grid[y][2] = '%';
      const m = painter(grid, rand, false);
      for (let i = 0; i < 3 + k * 2; i++) { const x = ri(4, 11), y = ri(1, 10); m.blob(x, y, 2, 2, '#', 0.75); }
      for (let i = 0; i < 2 + k; i++) blob(ri(4, 11), ri(1, 10), 2, 1, '-', 0.8);
      for (let i = 0; i < k + 1; i++) put(ri(4, 11), ri(2, 9), '@');
      if (rand() < 0.6) put(ri(5, 11), ri(3, 9), '*');
    },
    oldcity(grid, rand, k) {
      const { put, ri } = painter(grid, rand, true);
      for (const y of [2, 5, 8]) {
        for (const x of [1, 4]) {
          if (rand() < 0.15) continue;
          const ch = rand() < 0.2 + k * 0.08 ? '@' : '#';
          const w = rand() < 0.7 ? 2 : 1, h = rand() < 0.7 ? 2 : 1;
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, ch);
        }
      }
      put(6, 4, '~'); put(5, 4, '%');
      for (let i = 0; i < 2; i++) put(ri(0, 5), ri(1, 10), '-');
      if (rand() < 0.5) put(ri(0, 5), ri(1, 10), '*');
    },
  };

  PAINT.wadi = function (grid, rand, k) {
    const { blob, line, put, ri } = painter(grid, rand, true);
    // rocky banks, acacias and ruined walls on both sides of the riverbed
    for (let i = 0; i < 2 + k * 2; i++) line(ri(0, 5), ri(1, 4), ri(2, 3), rand() < 0.6, '#');
    for (let i = 0; i < 2 + k * 2; i++) line(ri(0, 5), ri(9, 10), ri(2, 3), rand() < 0.6, '#');
    for (let i = 0; i < 2 + k; i++) put(ri(0, 5), rand() < 0.5 ? 5 : 8, rand() < 0.55 ? '@' : '%');
    for (let i = 0; i < 1 + k; i++) blob(ri(0, 5), ri(1, 10), 2, 1, '-', 0.8);
    for (let i = 0; i < k; i++) put(ri(1, 5), ri(2, 4), '@');
    if (rand() < 0.5) put(ri(1, 5), ri(9, 10), '*');
    if (rand() < 0.5) { const x = ri(1, 4); put(x, 3, '~'); put(x, 2, '%'); }
    // the dry bed itself, two tiles wide across the whole field
    for (const y of [6, 7]) for (let x = 0; x < 13; x++) grid[y][x] = '=';
    return { wadi: 6 };
  };

  // Black basalt outcrops, pools of glowing lava (water to the engine), ash drifts and the ruined walls of the lair
  PAINT.harra = function (grid, rand, k) {
    const { blob, line, put, ri } = painter(grid, rand, true);
    for (let i = 0; i < 2 + k; i++) blob(ri(0, 4), ri(3, 9), 2, 2, '@', 0.7);
    for (let i = 0; i < 2 + k; i++) { const x = ri(1, 4), y = ri(4, 9); put(x, y, '~'); if (rand() < 0.5) put(x + 1, y, '~'); }
    for (let i = 0; i < 2 + k * 2; i++) line(ri(0, 5), ri(1, 10), ri(2, 3), rand() < 0.5, '#');
    for (let i = 0; i < 1 + k; i++) blob(ri(0, 5), ri(1, 10), 2, 1, '-', 0.8);
    if (rand() < 0.6) put(ri(1, 5), ri(4, 9), '*');
  };

  // White salt crust in wide polygons, pink brine pools, walls of cut salt blocks and basalt boulders
  PAINT.salt = function (grid, rand, k) {
    const { blob, line, put, ri } = painter(grid, rand, true);
    for (let i = 0; i < 4 + k; i++) blob(ri(0, 4), ri(1, 10), ri(2, 3), ri(2, 3), ':', 0.9);
    for (let i = 0; i < 1 + k; i++) { const x = ri(1, 4), y = ri(3, 9); blob(x, y, 2, 1, '~'); if (rand() < 0.5) put(x, y + 1, '~'); }
    for (let i = 0; i < 2 + k * 2; i++) line(ri(0, 5), ri(1, 10), ri(2, 3), rand() < 0.5, '#');
    for (let i = 0; i < 1 + k; i++) put(ri(1, 5), ri(2, 9), '@');
    for (let i = 0; i < 1 + k; i++) blob(ri(0, 5), ri(1, 10), 2, 1, '-', 0.8);
    if (rand() < 0.4) put(ri(1, 5), ri(4, 9), '*');
  };

  // Sandy islands in a turquoise sea: a winding strait from side to side, an inlet or two running off it,
  // and wooden bridges over every crossing
  PAINT.pearl = function (grid, rand, k) {
    const { blob, line, put, ri } = painter(grid, rand, false);
    for (let i = 0; i < 2 + k; i++) line(ri(0, 10), ri(1, 10), ri(2, 3), rand() < 0.5, '#');
    for (let i = 0; i < 2 + k; i++) blob(ri(0, 11), ri(1, 10), 2, 1, '-', 0.8);
    for (let i = 0; i < 1 + k; i++) put(ri(1, 11), ri(2, 9), '@');
    // the strait drifts up and down as it crosses, two tiles wide
    let y0 = ri(4, 6);
    const top = [];
    for (let x = 0; x < 13; x++) { if (x && rand() < 0.3) y0 = Math.max(4, Math.min(7, y0 + (rand() < 0.5 ? 1 : -1))); top.push(y0); grid[y0][x] = '~'; grid[y0 + 1][x] = '~'; }
    // inlets: one up from the strait and one down, on different sides
    const left = rand() < 0.5, up = left ? ri(2, 4) : ri(8, 10), down = left ? ri(9, 10) : ri(2, 3);
    for (let y = 1; y < top[up]; y++) grid[y][up] = '~';
    for (let y = top[down] + 2; y <= 10; y++) grid[y][down] = '~';
    // palms lean over the shore
    for (let y = 1; y < 12; y++) for (let x = 0; x < 13; x++) {
      if (grid[y][x] === '~' || rand() > 0.16) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (grid[y + dy] || [])[x + dx] === '~')) grid[y][x] = '%';
    }
    // bridges: three over the strait, one over each inlet, with a clear step at both ends
    for (const x of [ri(0, 2), ri(5, 7), ri(10, 12)]) {
      let a = 4, b = 8;
      while (a < 9 && grid[a][x] !== '~') a++;
      b = a; while (b < 12 && grid[b][x] === '~' && b - a < 4) b++;
      if (x === up) a = top[x]; if (x === down) b = Math.min(b, top[x] + 2);
      for (let y = a; y < b; y++) grid[y][x] = 'v';
      for (const y of [a - 1, b]) if (grid[y][x] !== '~') grid[y][x] = '.';
    }
    for (const [x, y] of [[up, ri(2, 3)], [down, ri(9, 10)]]) if (grid[y][x] === '~') {
      grid[y][x] = 'b';
      for (const nx of [x - 1, x + 1]) if (grid[y][nx] !== '~') grid[y][nx] = '.';
    }
  };
  // The submarine's lagoon: deep water down both sides and across the middle, with three bridges over it
  function lagoon(grid, rand) {
    const { line, put, ri } = painter(grid, rand, true);
    for (let i = 0; i < 4; i++) line(ri(2, 5), rand() < 0.5 ? ri(1, 3) : ri(8, 10), ri(1, 3), rand() < 0.6, '#');
    for (let i = 0; i < 3; i++) put(ri(2, 5), rand() < 0.5 ? ri(1, 4) : ri(7, 10), '%');
    for (let i = 0; i < 2; i++) put(ri(3, 5), rand() < 0.5 ? ri(2, 3) : ri(8, 9), '-');
    put(ri(3, 5), 8, '@');
    for (let y = 1; y < 13; y++) for (const x of [0, 1, 11, 12]) grid[y][x] = '~';
    for (const y of [5, 6]) for (let x = 0; x < 13; x++) grid[y][x] = x === 3 || x === 6 || x === 9 ? 'v' : '~';
    for (const x of [3, 6, 9]) for (const y of [4, 7]) grid[y][x] = '.';
    for (let x = 0; x < 13; x++) grid[0][x] = '.';
  }

  // The City of Brass: short walls of weathered copper and gold blocks along paved streets, basins of quicksilver,
  // and slanted mirrors out in the open, each with clear ground on all four sides so a shell can come and go
  PAINT.brass = function (grid, rand, k) {
    const { line, put, blob, ri } = painter(grid, rand, true);
    for (const y of [2, 5, 8]) for (const x of [0, 3]) {
      if (rand() < 0.12) continue;
      if (rand() < 0.55) line(x + ri(0, 1), y, ri(2, 3), true, '#'); else line(x + ri(0, 2), y - ri(0, 1), ri(2, 3), false, '#');
    }
    for (let i = 0; i < 1 + k; i++) put(ri(0, 5), ri(2, 9), '@');
    for (let i = 0; i < 2; i++) blob(ri(0, 5), ri(1, 10), 2, 1, '-', 0.8);
    if (rand() < 0.7) { const y = ri(4, 7); put(6, y, '~'); if (rand() < 0.5) { put(5, y, '~'); } }
    glasses(grid, rand, 2 + Math.round(k));
  };
  function glasses(grid, rand, pairs) {
    const { put, ri } = painter(grid, rand, true), done = [];
    for (let tries = 0; tries < 60 && done.length < pairs; tries++) {
      const x = ri(1, 5), y = ri(2, 9);
      if (done.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 3)) continue;
      done.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, '.');
    }
    for (const [x, y] of done) put(x, y, rand() < 0.5 ? 'm' : 'n');
  }
  // The giant's court: a wide open square with mirrors round it and a few low walls to hide behind
  function court(grid, rand) {
    const { put, line, ri } = painter(grid, rand, true);
    line(ri(0, 1), 6, 2, true, '#'); line(ri(3, 4), 9, 2, true, '#'); put(ri(0, 1), 9, '#'); put(ri(0, 2), 3, '#');
    put(0, ri(4, 5), '@'); put(ri(0, 5), 10, '-'); put(ri(1, 4), 5, '-');
    for (const [x, y] of [[2, 4 + ri(0, 1)], [4, 7], [1, 8]]) put(x, y, rand() < 0.5 ? 'm' : 'n');
  }

  // ---------- reachability: steel, water and boats block, everything else can be crossed or shot ----------
  const blocked = ch => ch === '@' || ch === '~' || ch === 'B' || ch === 'w' || ch === 'm' || ch === 'n' || ch === '{' || ch === '}' || ch === '/' || ch === '\\';
  function flood(grid, sx, sy) {
    const seen = new Set([sx + ',' + sy]), queue = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx > 12 || ny > 12 || seen.has(k) || blocked(grid[ny][nx])) continue;
        seen.add(k); queue.push([nx, ny]);
      }
    }
    return seen;
  }
  function connect(grid, targets, rand, sea) {
    for (let guard = 0; guard < 80; guard++) {
      const seen = flood(grid, 4, 12);
      const missing = targets.filter(([x, y]) => !seen.has(x + ',' + y));
      if (!missing.length) return true;
      // Turn a blocking tile on the edge of the reachable area into mud, which can be shot through
      const edge = [];
      for (const k of seen) {
        const [x, y] = k.split(',').map(Number);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx <= 12 && ny <= 12 && blocked(grid[ny][nx]) && grid[ny][nx] !== 'B' && grid[ny][nx] !== 'w') edge.push([nx, ny]);
        }
      }
      if (!edge.length) return false;
      const [tx, ty] = missing[0];
      edge.sort((a, b) => Math.abs(a[0] - tx) + Math.abs(a[1] - ty) - Math.abs(b[0] - tx) - Math.abs(b[1] - ty));
      const [bx, by] = edge[Math.floor(rand() * Math.min(3, edge.length))];
      // out among the islands the way through is another bridge
      if (sea && grid[by][bx] === '~') {
        const land = (x, y) => x >= 0 && y >= 0 && x < 13 && y < 13 && seen.has(x + ',' + y);
        grid[by][bx] = land(bx - 1, by) || land(bx + 1, by) ? 'b' : 'v';
      } else grid[by][bx] = '#';
    }
    return false;
  }

  // ---------- building a stage ----------
  function build(def) {
    const rand = rng(def.seed);
    const regionIdx = regionIndex(def.region);
    const k = Math.min(2, regionIdx * 0.5 + (def.level || 0) * 0.15);
    const grid = Array.from({ length: 13 }, () => Array(13).fill('.'));
    const boss = def.mission === 'boss';
    const sea = def.region === CHAPTER3, deep = boss && sea;
    const square = boss && def.region === CHAPTER4;
    const painted = (deep ? lagoon(grid, rand) : square ? court(grid, rand) : PAINT[def.region](grid, rand, boss ? Math.max(0, k - 0.5) : k)) || {};
    const wadiRow = painted.wadi == null ? null : painted.wadi;
    // The boss is 32px wide: thin the arena out so it has room to move
    if (boss && !deep && !square) for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (grid[y][x] !== '.' && grid[y][x] !== 'B' && grid[y][x] !== '=' && rand() < 0.2) grid[y][x] = '.';
    // The armoured train's line crosses the salt flats two tiles below the gates
    const rails = boss && def.region === CHAPTER2 ? 2 : null;
    // The pirate ship sails the two water tiles down the left edge; the top row stays a way past it
    if (boss && def.region === 'coast') {
      for (let y = 1; y <= 12; y++) { grid[y][0] = 'w'; grid[y][1] = 'w'; }
      for (let x = 0; x <= 3; x++) grid[0][x] = '.';
    }

    let road = null, waypoints = null, stops = null;
    const mark = (x, y) => { if (x >= 0 && x <= 12) road.add(x + ',' + y); };
    if (def.mission === 'vip') {
      // Salem's rounds: in from the left, up, across the top, down, and out to the right, stopping at three posts
      const r0 = 9 + Math.floor(rand() * 2), c1 = 2 + Math.floor(rand() * 2), top = 2 + Math.floor(rand() * 2), c2 = 8 + Math.floor(rand() * 3);
      const r1 = wadiRow != null ? 4 + Math.floor(rand() * 2) : 6 + Math.floor(rand() * 2);
      road = new Set();
      for (let x = 0; x <= c1; x++) mark(x, r0);
      for (let y = top; y <= r0; y++) mark(c1, y);
      for (let x = c1; x <= c2; x++) mark(x, top);
      for (let y = top; y <= r1; y++) mark(c2, y);
      for (let x = c2; x <= 12; x++) mark(x, r1);
      waypoints = [[-1, r0], [c1, r0], [c1, top], [c2, top], [c2, r1], [13, r1]];
      stops = [2, 3, 4];
    }
    // The caravan's road, or the road the gang's loot wagons flee along; in a wadi it fords the riverbed once
    if (def.mission === 'escort' || def.mission === 'intercept') {
      const wet = wadiRow != null;
      const r0 = (wet ? 2 : 3) + Math.floor(rand() * 3), r1 = (wet ? 9 : 7) + Math.floor(rand() * (wet ? 2 : 3)), c1 = 4 + Math.floor(rand() * 5);
      road = new Set();
      for (let x = 0; x <= c1; x++) mark(x, r0);
      for (let y = Math.min(r0, r1); y <= Math.max(r0, r1); y++) mark(c1, y);
      for (let x = c1; x <= 12; x++) mark(x, r1);
      waypoints = [[-1, r0], [c1, r0], [c1, r1], [13, r1]];
    }
    const opts = { well: MISSIONS[def.mission].well, boss, road };
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (reserved(x, y, opts)) {
      if (deep && (grid[y][x] === '~' || grid[y][x] === 'v')) continue;
      // a road over the sea runs on planks too strong to sink
      const planks = sea && road && road.has(x + ',' + y) && '~bv'.includes(grid[y][x]);
      grid[y][x] = planks ? (road.has((x - 1) + ',' + y) && road.has((x + 1) + ',' + y) ? 'h' : 'u') : '.';
    }
    if (rails != null) for (const y of [rails, rails + 1]) for (let x = 0; x < 13; x++) grid[y][x] = 'r';

    const free = (x, y) => grid[y][x] === '.' && !reserved(x, y, opts);
    const targets = [[0, 0], [6, 0], [12, 0]];
    if (opts.well) targets.push([5, 10], [7, 10]);
    if (road) for (const key of road) targets.push(key.split(',').map(Number));

    if (def.mission === 'towers') {
      const n = def.towers || 3;
      const spots = n === 2 ? [[3, 3], [9, 3]] : [[2, 3], [6, 2], [10, 3]];
      for (const [sx, sy] of spots) {
        const x = Math.max(1, Math.min(11, sx + Math.floor(rand() * 3) - 1)), y = Math.max(1, Math.min(5, sy + Math.floor(rand() * 3) - 1));
        grid[y][x] = 'T';
        if (y < 12) grid[y + 1][x] = '.';
        targets.push([x, y + 1]);
      }
    }
    if (def.mission === 'collect') {
      const quads = [[0, 5, 1, 4], [7, 12, 1, 4], [0, 5, 5, 8], [7, 12, 5, 8], [2, 10, 9, 10], [3, 9, 2, 7]];
      // farther from home there are more of them to find
      if (def.level > 8) quads.push([0, 3, 7, 10], [9, 12, 7, 10]);
      for (const [x0, x1, y0, y1] of quads) {
        for (let tries = 0; tries < 30; tries++) {
          const x = x0 + Math.floor(rand() * (x1 - x0 + 1)), y = y0 + Math.floor(rand() * (y1 - y0 + 1));
          if (!free(x, y)) continue;
          grid[y][x] = 'Q'; targets.push([x, y]);
          break;
        }
      }
    }
    if (def.mission === 'rescue') {
      // far from the well, so every prisoner is a trip across the battlefield
      const quads = [[1, 4, 1, 3], [8, 11, 1, 3], [4, 8, 3, 5], [1, 11, 5, 6]].slice(0, (def.level || 0) < 10 ? 3 : 4);
      for (const [x0, x1, y0, y1] of quads) {
        for (let tries = 0; tries < 40; tries++) {
          const x = x0 + Math.floor(rand() * (x1 - x0 + 1)), y = y0 + Math.floor(rand() * (y1 - y0 + 1));
          if (!free(x, y)) continue;
          grid[y][x] = 'C'; targets.push([x, y]);
          break;
        }
      }
    }
    if (def.time === 'night') {
      let placed = 0;
      for (let tries = 0; tries < 80 && placed < 5; tries++) {
        const x = Math.floor(rand() * 13), y = 2 + Math.floor(rand() * 9);
        if (!free(x, y) || grid[y][x] === 'L') continue;
        grid[y][x] = 'L'; placed++;
      }
    }
    connect(grid, targets, rand, sea);
    return { rows: grid.map(r => r.join('')), waypoints, stops, wadi: wadiRow, rails, lagoon: deep };
  }

  function params(mission, regionIdx, level, region) {
    switch (mission) {
      case 'defend': return { enemies: Math.min(24, 12 + level) };
      case 'collect': return { skins: 6 };
      case 'towers': return { towerHp: 5 + regionIdx * 2 };
      case 'escort': return { camels: 3, camelHp: 4 };
      case 'rescue': return { cageHp: 3 + Math.floor(regionIdx / 2) };
      case 'vip': return { vipHp: 8 };
      case 'intercept': return { wagons: 4 + (regionIdx >= 3 ? 1 : 0), wagonHp: 4 + Math.floor(regionIdx / 2) };
      case 'survive': return { seconds: Math.min(120, 60 + regionIdx * 15) };
      case 'boss': return { bossHp: region === FINALE ? 150 : region === CHAPTER2 ? 100 : region === CHAPTER3 ? 120 : region === CHAPTER4 ? 165 : Math.min(110, 50 + regionIdx * 15), boss: BOSS_OF[region] };
    }
    return {};
  }

  function stageFrom(def, n, level) {
    const regionIdx = regionIndex(def.region);
    const towers = def.mission === 'towers' ? (level < 8 ? 2 : 3) : 0;
    const map = build(Object.assign({}, def, { level, towers }));
    return {
      n, name: def.name, region: def.region, mission: def.mission, time: def.time, brief: def.brief,
      rows: map.rows, waypoints: map.waypoints, stops: map.stops, wadi: map.wadi, rails: map.rails, lagoon: map.lagoon, level, regionIdx,
      well: MISSIONS[def.mission].well, mix: REGIONS[def.region].mix,
      params: Object.assign(params(def.mission, regionIdx, level, def.region), def.tune), final: !!def.final, epilogue: def.epilogue || null,
    };
  }

  const BOSS_OF = { desert: 'king', oasis: 'fort', mountains: 'catapult', coast: 'ship', oldcity: 'chief', wadi: 'driller', harra: 'sultan', salt: 'train', pearl: 'sub', brass: 'titan' };
  const MISSION_CYCLE = ['defend', 'collect', 'towers', 'escort', 'rescue', 'survive', 'intercept', 'vip', 'boss'];
  const DEFAULT_BRIEF = {
    defend: 'موجة جديدة من العقارب تقترب. احمِ البئر.',
    collect: 'القِرَب متناثرة في الساحة. اجمعها قبل العدو.',
    towers: 'أبراج جديدة للعقارب. اهدمها كلها.',
    escort: 'قافلة تحتاج حمايتك حتى تعبر.',
    survive: 'ليلة طويلة. اصمد حتى الفجر.',
    boss: 'زعيم جديد للعقارب يقترب. اهزمه!',
    rescue: 'العقارب يحتجزون أسرى في أقفاص. حطّمها وأوصل الأسرى إلى البئر.',
    vip: 'سأتفقّد المواقع اليوم. احمِ عربتي حتى أنهي جولتي.',
    intercept: 'عربات العقارب تهرب بالغنيمة. دمّرها قبل أن تخرج.',
  };
  function generated(n, seed, region, mission, level, name) {
    const time = mission === 'survive' ? 'night' : mission === 'boss' ? 'dusk' : ['day', 'dawn', 'dusk'][seed % 3];
    return stageFrom({ region, mission, time, seed, name, brief: DEFAULT_BRIEF[mission] }, n, level);
  }

  // ---------- sharing editor maps ----------
  // Each 8px block is one of 8 values; runs are packed as 3 bits value + 5 bits length, then base64url
  const CODE_CHARS = '.#@~%-*T';
  function encodeMap(rows) {
    const flat = rows.join('');
    const bytes = [];
    for (let i = 0; i < flat.length;) {
      const v = Math.max(0, CODE_CHARS.indexOf(flat[i]));
      let run = 1;
      while (run < 32 && i + run < flat.length && flat[i + run] === flat[i]) run++;
      bytes.push((v << 5) | (run - 1));
      i += run;
    }
    const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return 'W1' + b64;
  }
  function decodeMap(code) {
    try {
      // the code alone, a link, or a whole message with the link somewhere in it
      const text = String(code).trim(), found = /(?:^|[?&]map=)(W1[\w-]+)/.exec(text.startsWith('W1') ? text.replace(/\s+/g, '') : text);
      if (!found) return null;
      const clean = found[1], bin = atob(clean.slice(2).replace(/-/g, '+').replace(/_/g, '/'));
      let flat = '';
      for (let i = 0; i < bin.length; i++) {
        const b = bin.charCodeAt(i);
        flat += CODE_CHARS[b >> 5].repeat((b & 31) + 1);
      }
      if (flat.length !== 26 * 26) return null;
      return Array.from({ length: 26 }, (_, y) => flat.slice(y * 26, y * 26 + 26));
    } catch (e) {
      return null;
    }
  }

  // The nightmare plays every stage in the mirror: left and right change places, and a road is walked from its
  // other end so that caravans and wagons still come in from the left. The pirate ship keeps to its own shore.
  function mirror(st) {
    if (st.mirrored || st.duel || st.params && st.params.boss === 'ship') return st;
    const w = 12, rows = st.rows.map(r => [...r].reverse().map(c => MIRROR[c] || c).join('').replace(/~B/g, 'B~'));
    const n = st.waypoints && st.waypoints.length;
    return Object.assign({}, st, {
      rows, mirrored: true,
      waypoints: n ? st.waypoints.map(([x, y]) => [w - x, y]).reverse() : st.waypoints,
      stops: n && st.stops ? st.stops.map(i => n - 1 - i).sort((a, b) => a - b) : st.stops,
    });
  }

  function dayKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function seedOf(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  TB.levels = {
    REGION_ORDER, REGIONS, MISSIONS, BOSS_OF, FINALE, CHAPTER2, CHAPTER3, CHAPTER4, ROTATION, mirror,
    count: CAMPAIGN.length,
    // the stages of the second chapter, on the journey map after the final battle
    chapter2: CAMPAIGN.map((d, i) => (d.region === CHAPTER2 ? i + 1 : 0)).filter(Boolean),
    chapter3: CAMPAIGN.map((d, i) => (d.region === CHAPTER3 ? i + 1 : 0)).filter(Boolean),
    chapter4: CAMPAIGN.map((d, i) => (d.region === CHAPTER4 ? i + 1 : 0)).filter(Boolean),
    regionOf: n => CAMPAIGN[Math.min(n, CAMPAIGN.length) - 1].region,
    get(n) {
      if (n <= CAMPAIGN.length) return stageFrom(CAMPAIGN[n - 1], n, n - 1);
      const i = n - CAMPAIGN.length - 1, region = ROTATION[i % ROTATION.length], mission = MISSION_CYCLE[i % MISSION_CYCLE.length];
      return generated(n, n * 7919 + 13, region, mission, Math.min(30, n - 1), REGIONS[region].name + ' ' + (n - CAMPAIGN.length));
    },
    // The secret stages (k from 0) and how many map pieces each needs
    secrets: SECRETS.map(d => ({ need: d.need, reward: d.reward, name: d.name })),
    secret(k) {
      const d = SECRETS[k], st = stageFrom(d, 0, d.level);
      st.secret = k + 1; st.reward = d.reward;
      return st;
    },
    // Every boss of the journey in turn, a little lighter than at home since there is no rest between them
    rush: CAMPAIGN.map((d, i) => (d.mission === 'boss' ? i + 1 : 0)).filter(Boolean),
    rushStage(i) {
      const st = this.get(this.rush[i]);
      st.params = Object.assign({}, st.params, { bossHp: Math.round(st.params.bossHp * 0.65), well: (st.params.well || 0) + 2 });
      st.rush = i + 1; st.n = 0; st.final = false; st.epilogue = null;
      return st;
    },
    daily(key) {
      const k = key || dayKey(), seed = seedOf('waha' + k);
      const region = ROTATION[seed % ROTATION.length], mission = MISSION_CYCLE[(seed >>> 3) % MISSION_CYCLE.length];
      const st = generated(0, seed % 100000 + 1, region, mission, 10, 'تحدي اليوم');
      st.daily = k;
      return st;
    },
    custom(rows) {
      const towers = rows.some(r => r.includes('T'));
      const mission = towers ? 'towers' : 'defend';
      return {
        n: 0, name: 'خريطتي', region: 'desert', mission, time: 'day', brief: 'خريطة من تصميمك. ' + DEFAULT_BRIEF[mission],
        rows, waypoints: null, level: 6, regionIdx: 1, well: true, mix: REGIONS.oasis.mix, custom: true,
        params: mission === 'towers' ? { towerHp: 7 } : { enemies: 20 },
      };
    },
    // Arenas for duels between friends: the same on every side, so no corner is better than another.
    // 'duel' mirrors the map four ways; 'flag' turns it half a circle, with bases in two opposite corners
    arena(mode, seed) {
      // duels stay out of the wadi: no floods in a fair fight
      const rand = rng(seed || 1), region = REGION_ORDER[(seed >>> 2) % 5];
      const grid = Array.from({ length: 13 }, () => Array(13).fill('.'));
      const put = (x, y, ch) => {
        const spots = mode === 'flag' ? [[x, y], [12 - x, 12 - y]] : [[x, y], [12 - x, y], [x, 12 - y], [12 - x, 12 - y]];
        for (const [a, b] of spots) grid[b][a] = ch;
      };
      const pieces = region === 'oasis' ? '##%%~-' : region === 'mountains' ? '##@@--' : region === 'coast' ? '##%~-@' : region === 'oldcity' ? '###@%-' : '###%-@';
      const span = mode === 'flag' ? 12 : 6;
      for (let i = 0; i < (mode === 'flag' ? 26 : 13); i++) {
        const x = Math.floor(rand() * (span + 1)), y = Math.floor(rand() * 7);
        const ch = pieces[Math.floor(rand() * pieces.length)];
        put(x, y, ch);
        if (ch === '#' && rand() < 0.6) put(Math.min(span, x + 1), y, '#');
      }
      // keep the corners (spawns and bases) and a cross of lanes open
      for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
        const corner = (x <= 1 || x >= 11) && (y <= 1 || y >= 11);
        if (corner || x === 6 || y === 6) grid[y][x] = grid[y][x] === '%' || grid[y][x] === '-' ? grid[y][x] : '.';
        if (corner) grid[y][x] = '.';
        // the spring in the middle of the hill stays open ground
        if (mode === 'hill' && Math.abs(x - 6) <= 1 && Math.abs(y - 6) <= 1) grid[y][x] = '.';
      }
      connect(grid, [[0, 0], [12, 0], [0, 12], [12, 12], [6, 6]], rand);
      const name = mode === 'flag' ? 'خطف الراية' : mode === 'hill' ? 'السيطرة على البئر' : 'آخر من يصمد';
      return {
        n: 0, name, region, mission: mode, duel: mode, time: seed % 3 === 1 ? 'dusk' : 'day', brief: name,
        rows: grid.map(r => r.join('')), waypoints: null, level: 0, regionIdx: REGION_ORDER.indexOf(region), well: false, mix: [1, 0, 0, 0, 0], params: {},
      };
    },
    // The survival arena: a well in an open field, raiders from every side, wave after wave
    survival(seed) {
      const sd = seed || 1, region = DRY[sd % DRY.length];
      const st = generated(0, sd % 100000 + 7, region, 'defend', 8, 'ساحة الصمود');
      st.mission = 'arena';
      st.arena = true;
      st.brief = 'موجة تلو موجة من العقارب، وبين كل موجتين يختار كل حارس بطاقة تقوّيه. احموا البئر واصمدوا أطول ما تستطيعون!';
      st.params = {};
      return st;
    },
    // The training ground for the lesson with Commander Salem (26x26 blocks of 8px)
    tutorial() {
      const rows = Array.from({ length: 26 }, () => Array(26).fill('.'));
      for (let x = 5; x <= 12; x++) for (const y of [10, 11]) rows[y][x] = '#';
      for (const [x, y] of [[2, 4], [22, 6], [2, 16], [22, 16]]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rows[y + dy][x + dx] = '%';
      for (let x = 16; x <= 20; x++) rows[13][x] = '-';
      for (const [x, y] of [[20, 9], [21, 9], [20, 10], [21, 10]]) rows[y][x] = '@';
      return {
        n: 0, name: 'الدرس الأول', region: 'desert', mission: 'tutorial', time: 'day', brief: 'درس سريع مع القائد سالم.',
        rows: rows.map(r => r.join('')), waypoints: null, level: 0, regionIdx: 0, well: true, mix: [1, 0, 0, 0, 0], tutorial: true, params: {},
      };
    },
    encodeMap, decodeMap, dayKey, reserved,
  };
})();
