// Story scenes between the regions: a drawn landscape that slowly drifts, Commander Salem (and now and then
// the region's boss) speaking a few lines typed out letter by letter. Shown once before the first stage of each
// region, before the final battle and after it; the journey map can replay them.
(function () {
  'use strict';
  const TB = window.TB = window.TB || {};
  const INK = '#1A1208';

  // ---------- the script ----------
  const SALEM = 'القائد سالم';
  const SCRIPT = {
    desert: {
      title: 'الفصل الأول', boss: 'king', lines: [
        [0, 'يا حارس، خرجت عصابة العقارب من الحرّة السوداء، وهي تريد آبار الصحراء كلها.'],
        [0, 'بئرنا هنا أول أهدافهم. احمه بدبابتك، ولا تدع مركباتهم تقترب منه.'],
        [1, 'الرمال لي، والماء لي! ومن يقف في طريقي تأكله كلّاباتي!'],
        [0, 'ذاك ملك العقارب. اهزمه، وسنلاحق العصابة حتى وكرها.'],
      ],
    },
    oasis: {
      title: 'الفصل الثاني', boss: 'fort', lines: [
        [0, 'أحسنت يا حارس! هربت العصابة نحو الواحة الخضراء، وأهلها يستغيثون بنا.'],
        [0, 'أسروا الرعاة وسرقوا قِرَب الماء. سنعيد كل شيء إلى أهله.'],
        [1, 'أسواري لا تخترقها قذيفة، وحصني يمشي حيث شاء!'],
      ],
    },
    mountains: {
      title: 'الفصل الثالث', boss: 'catapult', lines: [
        [0, 'الطريق الآن بين الجبال، والعقارب نصبوا منجنيقاً عملاقاً فوق الممرّات.'],
        [0, 'القافلة يجب أن تعبر. احمِ الجمال، وانتبه للصخور تسقط من السماء.'],
        [1, 'صخوري تبلغ كل مكان. لن تعبر قافلة بعد اليوم!'],
      ],
    },
    coast: {
      title: 'الفصل الرابع', boss: 'ship', lines: [
        [0, 'وصلنا الساحل. للعصابة سفينة قراصنة تقصف القرى من البحر.'],
        [0, 'سأمرّ بالقرى لأطمئن على الناس بنفسي، فاحرس عربتي جيداً.'],
        [1, 'البحر بحري، والساحل كله غنيمتي!'],
      ],
    },
    oldcity: {
      title: 'الفصل الخامس', boss: 'chief', lines: [
        [0, 'المدينة القديمة... هنا يجتمع رؤوس العصابة.'],
        [0, 'أبراجهم في كل زقاق. اهدمها، وحرّر الأسرى من أقفاصهم.'],
        [1, 'أنا زعيم العقارب! لن تخرج من أزقّتي سالماً.'],
      ],
    },
    wadi: {
      title: 'الفصل السادس', boss: 'driller', lines: [
        [0, 'سقط الزعيم، لكن العصابة سرقت ذهب الواحات وهربت عبر وادي السيول.'],
        [0, 'إذا سمعت هدير السيل فاخرج من المجرى، وأوقف عربات الغنيمة قبل أن تفلت.'],
        [1, 'تحت الرمل طريقي، ومن تحت قدميك أخرج!'],
      ],
    },
    harra: {
      title: 'الفصل الأخير', boss: 'sultan', lines: [
        [0, 'هذه حرّة العقارب، أرض الحمم السوداء. هنا وكرهم الأخير.'],
        [0, 'سلطانهم تعلّم حيل كل زعمائه. كن مستعداً لكل شيء.'],
        [1, 'جئتَ أخيراً يا حارس! سأريك كل حيلة هزمتها... دفعة واحدة!'],
        [0, 'الواحات كلها خلفك. توكّل على الله وانطلق!'],
      ],
    },
    end: {
      title: 'الخاتمة', art: 'end', lines: [
        [0, 'انتهى زمن العقارب! سقط السلطان، وعاد الماء إلى كل بئر.'],
        [0, 'أهل الواحات يوقدون الفوانيس الليلة ويغنّون باسمك يا بطل الواحة.'],
        [0, 'لكن وزير السلطان هرب بكنز الواحات نحو سبخة الملح... ارتح الليلة يا حارس، فالجزء الثاني ينتظرك!'],
      ],
    },
    // ---------- part two: the salt flats ----------
    salt: {
      title: 'الجزء الثاني', boss: 'train', lines: [
        [0, 'يا حارس، تتبّعنا آثار الوزير حتى سبخة الملح، أرضاً بيضاء تلمع حتى الأفق.'],
        [0, 'القشرة المالحة زلقة؛ إذا تركت المقود انزلقت عربتك. وفي حرّ الظهيرة يخدعك السراب بمركبات لا وجود لها.'],
        [1, 'كنز الواحات صار لي! وقطاري المدرّع سيحمله إلى البحر، فمن يوقف الحديد؟'],
        [0, 'سنوقفه نحن. حرّر الملّاحات أولاً، ثم نلحق بقطاره.'],
      ],
    },
    end2: {
      title: 'خاتمة الجزء الثاني', art: 'end2', lines: [
        [0, 'توقّف القطار المدرّع، وعاد كنز الواحات إلى أهله!'],
        [0, 'قوافل الملح تعبر السبخة آمنة من جديد، والبحيرة الوردية تلمع تحت النجوم.'],
        [0, 'أنت سيّد السبخة يا حارس. لكن الوزير قفز من القطار وأبحر إلى جزر اللؤلؤ... فالجزء الثالث ينتظرك!'],
      ],
    },
    // ---------- part three: the pearl islands ----------
    pearl: {
      title: 'الجزء الثالث', boss: 'sub', lines: [
        [0, 'هذه جزر اللؤلؤ يا حارس: رمل أبيض، وبحر فيروزي، وغوّاصون يجمعون اللؤلؤ منذ أجدادهم.'],
        [0, 'الجسور الخشبية طريقك بين الجزر. القنابل تغرقها، لكن الغوّاصين يصلحونها بعد قليل.'],
        [1, 'خسرتُ السلطان والقطار، فمن يصل إليّ تحت الماء؟ غوّاصتي ستغرق جزركم واحدة بعد واحدة!'],
        [0, 'كل غوّاص يصعد ليتنفّس، وغوّاصته كذلك. راقب الفقاعات!'],
      ],
    },
    end3: {
      title: 'خاتمة الجزء الثالث', art: 'end3', lines: [
        [0, 'طفت الغوّاصة على الماء بلا حراك، وخرج الوزير رافعاً رايته البيضاء!'],
        [0, 'أضاءت المنارة من جديد، وعادت مراكب الغوص تغنّي بين الجزر.'],
        [0, 'هذه أكبر لؤلؤة في البحر، أهداها لك أهل الجزر. أنت سيّد اللؤلؤ يا حارس!'],
        [0, 'لكن الراية كانت خدعة! أفلت الوزير ليلاً ومعه مفتاح نحاسي عتيق... فالجزء الرابع ينتظرك!'],
      ],
    },
    // ---------- part four: the City of Brass ----------
    brass: {
      title: 'الجزء الرابع', boss: 'titan', lines: [
        [0, 'أترى القباب الخضراء يا حارس؟ إنها مدينة النحاس! ظننّاها حكاية من حكايات الجدّات.'],
        [0, 'مراياها المائلة صنعها القدماء ليضيئوا الأزقّة. القذيفة ترتدّ عنها، فأصب بها من يختبئ.'],
        [1, 'مفتاحي يوقظ مارد النحاس! صفائحه تردّ قذائفكم، وشعاعه يصل إلى كل زقاق.'],
        [0, 'كل درع فيه فراغ، وكل شعاع قد يعود إلى صاحبه. هيّا إلى البوابة!'],
      ],
    },
    end4: {
      title: 'خاتمة الجزء الرابع', art: 'end4', lines: [
        [0, 'انطفأت عين المارد، وصار تمثالاً يحرس الساحة كما كان قبل ألف عام.'],
        [0, 'وانكسر المفتاح في يد الوزير، فلم يبقَ له مهرب. هذه المرة سلّمناه إلى قاضي الواحات!'],
        [0, 'أشعل أهل المدينة مصابيحهم، فامتلأت المرايا نوراً. أنت سيّد النحاس يا حارس!'],
        [0, 'ومن ظنّ أنه رأى كل شيء... فليجرّب «الكابوس» من الإعدادات. إلى اللقاء!'],
      ],
    },
  };
  const ORDER = ['desert', 'oasis', 'mountains', 'coast', 'oldcity', 'wadi', 'harra', 'end', 'salt', 'end2', 'pearl', 'end3', 'brass', 'end4'];

  // ---------- the pictures: a 400x225 landscape per region, in layers that move a little ----------
  const lin = (id, stops, vertical) => `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const glow = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".35" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"`;
  const palm = (x, y, h, c) => `<path d="M${x} ${y}Q${x + 2} ${y - h * 0.5} ${x - 1} ${y - h}" stroke="#6E4322" stroke-width="${h / 14}" fill="none" stroke-linecap="round"/>` +
    [[-1, -0.3], [1, -0.2], [-0.8, 0.2], [0.9, 0.3], [0, -0.6]].map(([dx, dy]) => `<path d="M${x - 1} ${y - h}Q${x - 1 + dx * h * 0.35} ${y - h - h * 0.25 + dy * h * 0.1} ${x - 1 + dx * h * 0.55} ${y - h + h * 0.12 + dy * h * 0.2}" stroke="${c}" stroke-width="${h / 9}" fill="none" stroke-linecap="round"/>`).join('');
  const birds = (x, y) => `<g class="drift" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round">` +
    [[0, 0], [14, 6], [28, -2]].map(([dx, dy]) => `<path d="M${x + dx - 5} ${y + dy}Q${x + dx - 2} ${y + dy - 3} ${x + dx} ${y + dy}Q${x + dx + 2} ${y + dy - 3} ${x + dx + 5} ${y + dy}"/>`).join('') + '</g>';
  const cloud = (x, y, s, c) => `<g class="drift slow" fill="${c}" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="${22 * s}" ry="${7 * s}"/><ellipse cx="${x - 10 * s}" cy="${y - 4 * s}" rx="${11 * s}" ry="${7 * s}"/><ellipse cx="${x + 8 * s}" cy="${y - 6 * s}" rx="${13 * s}" ry="${9 * s}"/></g>`;
  const sun = (x, y, r, c) => `<circle class="sun" cx="${x}" cy="${y}" r="${r * 3.2}" fill="url(#sunglow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const tank = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-14" y="-4" width="28" height="9" rx="4" fill="#1C1712"/><path d="M-12 -4L-8 -11H8L12 -4Z" fill="#1F7A45" ${S}/>` +
    `<circle cx="0" cy="-11" r="5.5" fill="#3FB36A" ${S}/><rect x="3" y="-13" width="16" height="3" rx="1.2" fill="#1F7A45" ${S}/><circle cx="-8" cy="1" r="2.2" fill="#625F6B"/><circle cx="0" cy="1" r="2.2" fill="#625F6B"/><circle cx="8" cy="1" r="2.2" fill="#625F6B"/></g>`;

  const ART = {
    desert: () => ({
      defs: lin('sky', [[0, '#F6A55E'], [0.55, '#FBD49A'], [1, '#FCEBC8']], true) + glow('sunglow', '#FFE9A8'),
      body: sun(300, 96, 20, '#FFF3C8') + birds(110, 92) + cloud(90, 40, 1, '#FFE6C2') +
        `<g class="far"><path d="M-20 140Q60 100 140 128T300 118T420 132V225H-20Z" fill="#E7B977"/></g>` +
        `<g class="mid"><path d="M-20 165Q80 128 180 158T420 150V225H-20Z" fill="#DDA45F"/>` +
        `<g transform="translate(250 150)"><ellipse cx="0" cy="8" rx="16" ry="5" fill="#8C8272"/><rect x="-14" y="-6" width="28" height="14" rx="3" fill="#B4AA98" ${S}/><path d="M-12 -6V-24M12 -6V-24M-15 -24H15" stroke="#6E4322" stroke-width="3" stroke-linecap="round"/><path d="M0 -24V-10" stroke="${INK}" stroke-width="1"/><rect x="-3" y="-12" width="6" height="5" fill="#6E4322"/></g>` +
        palm(205, 158, 34, '#2F7A3A') + palm(290, 156, 28, '#3A8A44') + `</g>` +
        `<g class="near"><path d="M-20 200Q100 172 220 196T420 188V225H-20Z" fill="#C88B47"/>` + tank(120, 196, 1.3) + `</g>`,
    }),
    oasis: () => ({
      defs: lin('sky', [[0, '#6FC3E0'], [0.6, '#BFE6EE'], [1, '#FDF4DC']], true) + glow('sunglow', '#FFFFFF') + lin('pool', [[0, '#7FE0E6'], [1, '#1E9AA8']], true),
      body: sun(80, 92, 16, '#FFF8E0') + cloud(260, 70, 1.2, '#FFFFFF') + cloud(150, 50, 0.8, '#F4FBFF') + birds(300, 96) +
        `<g class="far"><path d="M-20 138Q90 116 200 132T420 126V225H-20Z" fill="#CDB57E"/>` + [30, 70, 330, 370].map((x, i) => palm(x, 140, 26 + (i % 2) * 6, '#4E8A3A')).join('') + `</g>` +
        `<g class="mid"><path d="M-20 160Q100 146 200 156T420 150V225H-20Z" fill="#B9A06A"/><ellipse cx="200" cy="168" rx="92" ry="14" fill="url(#pool)" ${S}/>` +
        `<path class="shimmer" d="M140 166H170M200 170H240M180 163H196" stroke="#E6FBFF" stroke-width="2" stroke-linecap="round"/>` +
        [118, 150, 250, 284].map((x, i) => palm(x, 164, 40 + (i % 2) * 8, i % 2 ? '#2F7A3A' : '#3E9A4A')).join('') + `</g>` +
        `<g class="near"><path d="M-20 205Q120 186 230 200T420 196V225H-20Z" fill="#9C8452"/>` + tank(320, 200, 1.3) + `</g>`,
    }),
    mountains: () => ({
      defs: lin('sky', [[0, '#9C94CF'], [0.55, '#D9B7C4'], [1, '#F6CDA2']], true) + glow('sunglow', '#FFE2B8'),
      body: sun(310, 90, 18, '#FFE8C6') + birds(80, 60) +
        `<g class="far"><path d="M-20 150L40 80L80 120L130 60L190 130L240 70L300 125L350 85L420 140V225H-20Z" fill="#6E6A86"/><path d="M130 60L118 78L140 74ZM240 70L230 86L252 82Z" fill="#EDE8F4"/></g>` +
        `<g class="mid"><path d="M-20 175L60 120L110 160L170 110L240 165L300 125L420 170V225H-20Z" fill="#8C7280"/>` +
        `<path d="M170 225Q190 180 230 165" stroke="#C9A98A" stroke-width="10" fill="none"/>` +
        `<g transform="translate(95 118)"><rect x="-4" y="-18" width="8" height="22" fill="#6E4322" ${S}/><path d="M0 -18L26 -34" stroke="#9C6431" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="-36" r="6" fill="#8C8272" ${S}/></g></g>` +
        `<g class="near"><path d="M-20 205L50 182L120 200L200 184L280 204L420 186V225H-20Z" fill="#6B5560"/>` +
        [[60, 200], [84, 198], [108, 201]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-6" rx="9" ry="6" fill="#C9A26B" ${S}/><path d="M-6 -11Q-2 -17 2 -11" fill="#C9A26B" ${S}/><path d="M7 -9Q12 -14 12 -18" stroke="#C9A26B" stroke-width="3" stroke-linecap="round"/><path d="M-6 0V4M5 0V4" stroke="${INK}" stroke-width="1.6"/></g>`).join('') + `</g>`,
    }),
    coast: () => ({
      defs: lin('sky', [[0, '#7EC4F0'], [0.6, '#CDEBF7'], [1, '#FFF1D6']], true) + glow('sunglow', '#FFFFFF') + lin('sea', [[0, '#3CA7C8'], [1, '#1B6F92']], true),
      body: sun(90, 94, 16, '#FFFBEA') + cloud(280, 66, 1.1, '#FFFFFF') + birds(220, 90) +
        `<g class="far"><rect x="-20" y="120" width="440" height="60" fill="url(#sea)"/><path class="waves" d="M-20 132Q0 128 20 132T60 132T100 132T140 132T180 132T220 132T260 132T300 132T340 132T380 132T420 132" stroke="#B8ECF7" stroke-width="1.6" fill="none"/>` +
        `<g class="sail" transform="translate(300 122)"><path d="M-26 0H26L18 9H-18Z" fill="#7A4A24" ${S}/><path d="M0 0V-40" stroke="${INK}" stroke-width="2"/><path d="M0 -38Q24 -22 0 -4Z" fill="#E8DCC0" ${S}/><path d="M2 -40L14 -36L2 -32Z" fill="#D2412E"/></g></g>` +
        `<g class="mid"><path d="M-20 172Q100 150 220 166T420 160V225H-20Z" fill="#EAD3A0"/><path class="waves" d="M-20 160Q60 150 140 158T300 156T420 152" stroke="#FFFFFF" stroke-width="2" fill="none" opacity=".8"/>` +
        `<g transform="translate(70 160)"><rect x="-16" y="-14" width="32" height="16" fill="#E9DCC0" ${S}/><path d="M-18 -14H18L0 -26Z" fill="#B0763E" ${S}/><rect x="-4" y="-8" width="8" height="10" fill="#6E4322"/></g>` + palm(110, 166, 30, '#2F7A3A') + `</g>` +
        `<g class="near"><path d="M-20 205Q110 190 240 202T420 198V225H-20Z" fill="#D8B77A"/>` +
        `<g transform="translate(200 198) scale(1.3)"><rect x="-14" y="-4" width="28" height="9" rx="4" fill="#4A4038"/><rect x="-11" y="-12" width="22" height="10" rx="3" fill="#F6F2E8" ${S}/><rect x="-7" y="-10" width="14" height="4" fill="#9CC7DB"/><path d="M12 -12V-24" stroke="${INK}" stroke-width="1.2"/><path d="M12 -24L20 -21L12 -18Z" fill="#1F8A55"/></g></g>`,
    }),
    oldcity: () => ({
      defs: lin('sky', [[0, '#2E2A66'], [0.55, '#8A5A8C'], [1, '#E8996A']], true) + glow('sunglow', '#FFD9A0'),
      body: `<circle cx="320" cy="82" r="12" fill="#FFF4D6"/><circle cx="325" cy="78" r="11" fill="#4A3A78"/>` +
        [[40, 30], [90, 20], [150, 44], [220, 26], [370, 30], [270, 60]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.3" fill="#FFF4D6"/>`).join('') +
        `<g class="far" fill="#3A2F62"><rect x="-20" y="120" width="440" height="105"/>` +
        [[20, 100, 30], [70, 90, 26], [130, 104, 34], [200, 84, 40], [270, 98, 30], [330, 88, 28], [380, 102, 30]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${140 - y}"/>`).join('') +
        `<path d="M200 84Q220 50 240 84Z"/><rect x="250" y="40" width="8" height="60"/><path d="M248 40L254 28L260 40Z"/><rect x="90" y="56" width="7" height="40"/><path d="M88 56L93.5 46L99 56Z"/></g>` +
        `<g class="mid"><path d="M-20 150H420V225H-20Z" fill="#2A2550"/>` +
        [[30, 112], [80, 104], [140, 116], [212, 100], [226, 100], [280, 112], [340, 104], [392, 116]].map(([x, y]) => `<rect class="window" x="${x}" y="${y}" width="5" height="7" rx="2.5" fill="#FFD36B"/>`).join('') +
        `<g transform="translate(160 160)"><rect x="-12" y="-40" width="24" height="40" fill="#4A3A6E" ${S}/><path d="M-14 -40H14L0 -54Z" fill="#D2412E" ${S}/><path d="M-6 -22H6" stroke="#FFD36B" stroke-width="2"/></g></g>` +
        `<g class="near"><path d="M-20 200H420V225H-20Z" fill="#1E1A3C"/>` + tank(300, 198, 1.3) +
        [[60, 186], [100, 190]].map(([x, y]) => `<g class="lantern" transform="translate(${x} ${y})"><path d="M0 -24V-14" stroke="${INK}"/><rect x="-4" y="-14" width="8" height="10" rx="2" fill="#FFB04A" ${S}/></g>`).join('') + `</g>`,
    }),
    wadi: () => ({
      defs: lin('sky', [[0, '#5E6A7E'], [0.6, '#A9A59A'], [1, '#D8C9AE']], true) + glow('sunglow', '#FFF2D0') + lin('river', [[0, '#C8EEFF'], [1, '#6FB6D8']], true) + lin('gold', [[0, '#FFE08A'], [1, '#A8761A']], true),
      body: cloud(120, 40, 1.4, '#7E8798') + cloud(300, 30, 1.6, '#6F7889') +
        `<g class="rain" stroke="#C9D4E2" stroke-width="1" opacity=".6">` + Array.from({ length: 14 }, (_, i) => `<path d="M${40 + i * 26} ${50 + (i % 3) * 6}L${34 + i * 26} ${80 + (i % 3) * 6}"/>`).join('') + `</g>` +
        `<g class="far"><path d="M-20 120L40 104L100 118L170 100L240 116L320 98L420 114V225H-20Z" fill="#8A6440"/></g>` +
        `<g class="mid"><path d="M-20 150L60 136L130 148L200 132L270 146L340 134L420 148V225H-20Z" fill="#A87A4C"/>` +
        `<path d="M-20 176Q100 160 200 172T420 164V196Q300 190 200 198T-20 200Z" fill="#B59A78"/>` +
        `<path class="flow" d="M-20 182Q100 170 200 180T420 172" stroke="url(#river)" stroke-width="7" fill="none" stroke-linecap="round"/>` +
        `<g transform="translate(300 170)"><rect x="-14" y="-12" width="28" height="12" rx="2" fill="#141317" ${S}/><rect x="-8" y="-10" width="12" height="7" fill="url(#gold)"/><circle cx="-9" cy="2" r="3" fill="#38363F"/><circle cx="9" cy="2" r="3" fill="#38363F"/></g></g>` +
        `<g class="near"><path d="M-20 208Q120 196 240 206T420 202V225H-20Z" fill="#7A5A3A"/>` + tank(90, 206, 1.3) + `</g>`,
    }),
    harra: () => ({
      defs: lin('sky', [[0, '#1E1024'], [0.55, '#5A1E2A'], [1, '#C2502A']], true) + glow('sunglow', '#FF8A2A') + glow('lava', '#FF8A2A'),
      body: `<circle class="sun" cx="200" cy="120" r="120" fill="url(#sunglow)" opacity=".5"/>` +
        `<g class="ash" fill="#FFB04A">` + Array.from({ length: 12 }, (_, i) => `<circle cx="${20 + i * 33}" cy="${40 + (i * 37) % 80}" r="1.2"/>`).join('') + `</g>` +
        `<g class="far"><path d="M-20 140L50 96L90 120L150 70L200 104L250 66L310 118L360 92L420 130V225H-20Z" fill="#2A2422"/>` +
        `<path class="flick" d="M150 70L146 90L156 86ZM250 66L246 84L256 80Z" fill="#FF8A2A"/></g>` +
        `<g class="mid"><path d="M-20 170L80 150L160 166L240 146L320 164L420 152V225H-20Z" fill="#3A322E"/>` +
        `<g transform="translate(200 150)" fill="#1A1414" ${S}><rect x="-40" y="-40" width="80" height="40"/><rect x="-52" y="-56" width="18" height="56"/><rect x="34" y="-56" width="18" height="56"/>` +
        `<path d="M-52 -56H-34V-62H-52ZM34 -56H52V-62H34Z"/><path d="M-10 0V-18Q0 -28 10 -18V0Z" fill="#FF8A2A" stroke="none" class="flick"/></g>` +
        `<path d="M200 98V80" stroke="${INK}" stroke-width="2"/><path d="M200 80L220 86L200 92Z" fill="#D2412E"/>` +
        `<path class="flick" d="M20 190Q70 176 120 188M260 192Q320 180 380 190" stroke="#FF8A2A" stroke-width="3" fill="none" stroke-linecap="round"/></g>` +
        `<g class="near"><path d="M-20 208Q120 196 240 206T420 202V225H-20Z" fill="#241E1C"/>` + tank(90, 206, 1.3) + `</g>`,
    }),
    end: () => ({
      defs: lin('sky', [[0, '#141E46'], [0.6, '#3E3A78'], [1, '#C77A5A']], true) + glow('sunglow', '#FFE9A8'),
      body: [[40, 30], [90, 20], [150, 44], [220, 26], [370, 30], [270, 60], [320, 20], [190, 60]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.4" fill="#FFF4D6"/>`).join('') +
        [[90, 60, '#FFD36B'], [300, 50, '#7DFFB0'], [200, 36, '#FF9A6A']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g class="burst" stroke="${c}" stroke-width="2" stroke-linecap="round">` +
          Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return `<path d="M${Math.cos(a) * 6} ${Math.sin(a) * 6}L${Math.cos(a) * 16} ${Math.sin(a) * 16}"/>`; }).join('') + `</g></g>`).join('') +
        `<g class="far"><path d="M-20 140Q90 120 200 134T420 128V225H-20Z" fill="#2E2A50"/>` + [30, 70, 330, 370].map((x, i) => palm(x, 142, 26 + (i % 2) * 6, '#1F4A30')).join('') + `</g>` +
        `<g class="mid"><path d="M-20 165Q100 150 200 160T420 154V225H-20Z" fill="#3A3050"/>` +
        `<g transform="translate(200 160)"><ellipse cx="0" cy="8" rx="20" ry="6" fill="#2A2430"/><rect x="-16" y="-6" width="32" height="14" rx="3" fill="#B4AA98" ${S}/><path d="M-14 -6V-26M14 -6V-26M-17 -26H17" stroke="#6E4322" stroke-width="3" stroke-linecap="round"/><path d="M-12 -2Q0 2 12 -2" stroke="#7FE0E6" stroke-width="2.4" fill="none"/></g>` +
        [[110, 150], [150, 144], [250, 144], [290, 150]].map(([x, y]) => `<g class="lantern" transform="translate(${x} ${y})"><path d="M0 -28V-14" stroke="#6E4322" stroke-width="1.4"/><rect x="-4" y="-14" width="8" height="11" rx="2" fill="#FFD36B" ${S}/></g>`).join('') + `</g>` +
        `<g class="near"><path d="M-20 205Q120 190 240 200T420 196V225H-20Z" fill="#2A2238"/>` + tank(200, 202, 1.4) + `</g>`,
    }),
  };
  // the armoured train side-on, heading left, for the salt flats scenes
  const train = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<path d="M0 0H44V-22H34V-30H28V-22H12L0 -10Z" fill="#4A4E56" ${S}/><rect x="30" y="-36" width="5" height="8" fill="#2E3036" ${S}/><path d="M-6 0L0 -10V0Z" fill="#D2412E" ${S}/>` +
    `<rect x="16" y="-18" width="8" height="6" rx="1" fill="#FFD36B"/>` + [8, 20, 34].map(cx => `<circle cx="${cx}" cy="2" r="5" fill="#2A2C32" ${S}/><circle cx="${cx}" cy="2" r="1.6" fill="#9AA0AA"/>`).join('') +
    [52, 98].map(ox => `<rect x="${ox}" y="-18" width="40" height="18" rx="2" fill="#5A5E66" ${S}/><circle cx="${ox + 20}" cy="-20" r="6" fill="#3A3E46" ${S}/><path d="M${ox + 20} -24L${ox + 8} -30" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="${ox + 8}" cy="2" r="4" fill="#2A2C32" ${S}/><circle cx="${ox + 32}" cy="2" r="4" fill="#2A2C32" ${S}/><path d="M${ox - 8} -6H${ox}" stroke="${INK}" stroke-width="2.4"/>`).join('') + `</g>`;
  Object.assign(ART, {
    salt: () => ({
      defs: lin('sky', [[0, '#7FC6EE'], [0.6, '#CFE9F6'], [1, '#FBEFF3']], true) + glow('sunglow', '#FFFFFF') + lin('brine', [[0, '#F7B9CC'], [1, '#D96A90']], true),
      body: sun(320, 70, 18, '#FFFBEA') + cloud(120, 46, 1, '#FFFFFF') + birds(220, 86) +
        `<g class="far"><path d="M-20 128H420V225H-20Z" fill="#E9E4DC"/><path d="M-20 128H420" stroke="#B9B2A6" stroke-width="2"/>` +
        `<path d="M-20 124H420" stroke="#6B4A2E" stroke-width="2.4" stroke-dasharray="3 4"/>` + train(250, 124, 0.62) +
        `<g class="drift slow" fill="#F4F4F4" opacity=".9"><circle cx="270" cy="96" r="6"/><circle cx="284" cy="88" r="8"/><circle cx="302" cy="80" r="10"/></g></g>` +
        `<g class="mid"><path d="M-20 146H420V225H-20Z" fill="#F4F6F7"/>` +
        [[40, 150, 70, 160], [150, 156, 240, 150], [280, 152, 380, 160]].map(([a, b, c, d]) => `<path d="M${a} ${b}L${(a + c) / 2} ${b - 4}L${c} ${d}L${(a + c) / 2 + 6} ${d + 6}Z" fill="none" stroke="#C3CED6" stroke-width="1.6"/>`).join('') +
        [[70, 150], [96, 152], [340, 150]].map(([x, y]) => `<path d="M${x - 12} ${y}L${x} ${y - 16}L${x + 12} ${y}Z" fill="#FFFFFF" ${S}/>`).join('') +
        `<ellipse cx="210" cy="180" rx="120" ry="14" fill="url(#brine)" ${S}/><path class="drift" d="M150 178Q180 174 210 177M240 182Q262 179 284 182" stroke="#FFE0EA" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>` +
        `<g class="near"><path d="M-20 206Q120 196 240 204T420 200V225H-20Z" fill="#D9D2C4"/>` + tank(90, 204, 1.3) + `</g>`,
    }),
    end2: () => ({
      defs: lin('sky', [[0, '#1A2250'], [0.6, '#4A3A78'], [1, '#E58FA8']], true) + glow('sunglow', '#FFE9A8') + lin('brine', [[0, '#F7B9CC'], [1, '#B04A70']], true),
      body: [[40, 30], [90, 20], [150, 44], [220, 26], [370, 30], [270, 60], [320, 20], [190, 60]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.4" fill="#FFF4D6"/>`).join('') +
        [[110, 56, '#FFD36B'], [290, 44, '#FF9ABF']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g class="burst" stroke="${c}" stroke-width="2" stroke-linecap="round">` +
          Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return `<path d="M${Math.cos(a) * 6} ${Math.sin(a) * 6}L${Math.cos(a) * 16} ${Math.sin(a) * 16}"/>`; }).join('') + `</g></g>`).join('') +
        `<g class="far"><path d="M-20 136H420V225H-20Z" fill="#CFC8D8"/><path d="M-20 132H420" stroke="#4A3A2E" stroke-width="2.4" stroke-dasharray="3 4"/>` +
        `<g transform="translate(300 132)"><path d="M0 0H30V-14L22 -20H6L0 -12Z" fill="#3A3E46" ${S}/><path class="flick" d="M10 -22Q14 -32 8 -40Q20 -34 16 -22Z" fill="#FF8A2A"/></g></g>` +
        `<g class="mid"><path d="M-20 152H420V225H-20Z" fill="#E4E0EA"/><ellipse cx="160" cy="178" rx="130" ry="15" fill="url(#brine)" ${S}/>` +
        [[60, 160], [100, 158], [140, 160]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="9" ry="5" fill="#C9A26B" ${S}/><path d="M6 -3Q12 -12 9 -16" stroke="#C9A26B" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-6" y="-11" width="10" height="6" rx="1.5" fill="#FFFFFF" ${S}/></g>`).join('') +
        [[230, 150], [270, 146]].map(([x, y]) => `<g class="lantern" transform="translate(${x} ${y})"><path d="M0 -28V-14" stroke="#6E4322" stroke-width="1.4"/><rect x="-4" y="-14" width="8" height="11" rx="2" fill="#FFD36B" ${S}/></g>`).join('') + `</g>` +
        `<g class="near"><path d="M-20 206Q120 194 240 202T420 198V225H-20Z" fill="#3A3048"/>` + tank(220, 202, 1.4) + `</g>`,
    }),
  });
  // the colour at the very top of each sky, for screens taller than the picture
  // sandy islands, a plank bridge, a pearling boat, the lighthouse and the vizier's submarine, for part three
  const isle = (x, y, w, h) => `<ellipse cx="${x}" cy="${y + 3}" rx="${w + 6}" ry="${h + 3}" fill="#C9F6FA" opacity=".8"/><ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="#F6E7C6" ${S}/>`;
  const planks = (x0, y0, x1, y1, up) => { const d = `M${x0} ${y0}Q${(x0 + x1) / 2} ${Math.min(y0, y1) - up} ${x1} ${y1}`; return `<path d="${d}" stroke="${INK}" stroke-width="10" fill="none"/><path d="${d}" stroke="#7A5430" stroke-width="7" fill="none"/><path d="${d}" stroke="#D9B27C" stroke-width="6" fill="none" stroke-dasharray="4 1.6"/>`; };
  const boat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -4V-34" stroke="${INK}" stroke-width="2.4"/><path d="M-14 -34Q14 -30 24 -8L2 -4Q-2 -20 -14 -34Z" fill="#FFF6E0" ${S}/><path d="M-22 -4H24L18 5H-15Z" fill="#9C6431" ${S}/></g>`;
  const lighthouse = (x, y, k, lit) => `<g transform="translate(${x} ${y}) scale(${k})">` + (lit ? `<path d="M0 -62L-460 -150V-6ZM0 -62L300 -120V-8Z" fill="#FFF1B0" opacity=".28"/>` : '') +
    `<path d="M-9 0L-6 -54H6L9 0Z" fill="#FFFFFF" ${S}/><path d="M-8.2 -14H8.2L7.6 -25H-7.6ZM-7 -36H7L6.5 -46H-6.5Z" fill="#E0442E"/><rect x="-7" y="-66" width="14" height="12" rx="1.5" fill="${lit ? '#FFE27A' : '#4A5668'}" ${S}/><path d="M-9 -66L0 -75L9 -66Z" fill="#E0442E" ${S}/></g>`;
  const submarine = (x, y, k, flag) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-62 0Q-60 -16 -36 -17H34Q60 -15 70 -1V6H-60Z" fill="#4F8794" ${S}/><path d="M-60 -2H69" stroke="#2F5C68" stroke-width="3"/>` +
    `<path d="M-12 -17L-8 -36H14L18 -17Z" fill="#2F5C68" ${S}/><path d="M-10.5 -25H16.4" stroke="#E0442E" stroke-width="4"/>` + (flag ? `<path d="M3 -36V-62" stroke="${INK}" stroke-width="2"/><path class="flick" d="M4 -61Q14 -66 22 -60T36 -59V-46Q28 -43 21 -47T4 -48Z" fill="#FFFFFF" ${S}/>` : `<path d="M3 -36V-48H12" stroke="${INK}" stroke-width="3.4" fill="none"/>`) +
    [-40, -26, 30, 44].map(cx => `<circle cx="${cx}" cy="-8" r="3.4" fill="#9CE8FF" ${S}/>`).join('') + `</g>`;
  Object.assign(ART, {
    pearl: () => ({
      defs: lin('sky', [[0, '#58C4E8'], [0.6, '#BFEAF2'], [1, '#FDF6DE']], true) + glow('sunglow', '#FFFFFF') + lin('sea', [[0, '#8FE6E6'], [0.35, '#2FB7C4'], [1, '#1B8C9E']], true),
      body: sun(90, 60, 17, '#FFFBEA') + cloud(260, 40, 1.1, '#FFFFFF') + cloud(170, 66, 0.7, '#F4FFFF') + birds(300, 80) +
        `<g class="far"><path d="M-20 118H420V225H-20Z" fill="url(#sea)"/><path d="M-20 118H420" stroke="#6FC9D2" stroke-width="2"/>` + isle(330, 124, 44, 7) + lighthouse(342, 122, 0.62) + palm(316, 122, 20, '#4E9A4A') + `<g class="drift slow">` + boat(210, 126, 0.55) + `</g></g>` +
        `<g class="mid">` + submarine(208, 160, 0.62) + `<path class="shimmer" d="M150 164H190M222 168H262M60 150H88M300 156H330" stroke="#EFFFFF" stroke-width="2.4" stroke-linecap="round"/>` +
        isle(70, 168, 62, 11) + isle(330, 172, 58, 10) + palm(46, 166, 44, '#3E9A4A') + palm(84, 164, 34, '#2F7A3A') + palm(346, 170, 40, '#3E9A4A') + `</g>` +
        `<g class="near">` + planks(120, 194, 280, 194, 16) + `<ellipse cx="60" cy="210" rx="112" ry="22" fill="#F0DDB4" ${S}/><ellipse cx="352" cy="212" rx="100" ry="22" fill="#F0DDB4" ${S}/>` + tank(92, 196, 1.3) + `</g>`,
    }),
    end3: () => ({
      defs: lin('sky', [[0, '#241C54'], [0.55, '#7A3F86'], [1, '#FF9F7A']], true) + glow('sunglow', '#FFD9A0') + lin('sea', [[0, '#FFB08A'], [0.3, '#4A7E9E'], [1, '#173E5E']], true),
      body: [[36, 26], [84, 44], [150, 22], [230, 36], [300, 20], [372, 40], [196, 60]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.4" fill="#FFF4D6"/>`).join('') +
        [[120, 48, '#7FE8E0'], [262, 38, '#FFD36B'], [196, 26, '#FF9ABF']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g class="burst" stroke="${c}" stroke-width="2" stroke-linecap="round">` +
          Array.from({ length: 10 }, (_, k) => { const q = k / 10 * Math.PI * 2; return `<path d="M${(Math.cos(q) * 6).toFixed(1)} ${(Math.sin(q) * 6).toFixed(1)}L${(Math.cos(q) * 15).toFixed(1)} ${(Math.sin(q) * 15).toFixed(1)}"/>`; }).join('') + `</g></g>`).join('') +
        `<g class="far"><path d="M-20 122H420V225H-20Z" fill="url(#sea)"/>` + isle(286, 128, 46, 8) + lighthouse(290, 126, 0.8, true) + `</g>` +
        `<g class="mid">` + submarine(196, 158, 0.72, true) + `<g class="drift slow">` + boat(70, 150, 0.8) + boat(292, 166, 0.7) + `</g><path class="shimmer" d="M120 172H160M230 176H270M30 164H52" stroke="#FFD9B8" stroke-width="2.4" stroke-linecap="round"/></g>` +
        `<g class="near"><path d="M-20 206Q90 188 210 198T420 194V225H-20Z" fill="#C9A878" ${S}/>` + tank(232, 200, 1.4) +
        `<g transform="translate(150 200)"><path d="M-15 0Q0 9 15 0Q12 -5 0 -5T-15 0Z" fill="#C98CA0" ${S}/><circle cx="0" cy="-7" r="7" fill="#FFFFFF" ${S}/><circle class="twinkle" cx="-2.4" cy="-9.4" r="2" fill="#DDE6FF"/></g></g>`,
    }),
  });
  // copper domes, a golden gate, slanted mirrors and the giant, for part four
  const dome = (x, y, k, lit) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-20" y="-22" width="40" height="22" fill="#C8962E" ${S}/><path d="M-22 -22Q-20 -48 0 -58Q20 -48 22 -22Z" fill="#4C9A86" ${S}/><path d="M-13 -28Q-12 -42 -2 -50" stroke="#93DCC6" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M0 -58V-68" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="-69" r="2.6" fill="#F2C24E"/>` + [-11, 0, 11].map(q => `<path d="M${q - 3} -4V-11Q${q} -16 ${q + 3} -11V-4Z" fill="${lit ? '#FFE27A' : '#3A2508'}"/>`).join('') + `</g>`;
  const looking = (x, y, k, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})"><path d="M-10 4H12L8 -2H-6Z" fill="#397A6A" ${S}/><path d="M-6 -2L-2 -30L12 -26L8 -2Z" fill="#C98A2E" ${S}/><path d="M-3 -4L0 -27L10 -24L6 -4Z" fill="#FFE9A0"/><path d="M0 -8L6 -22" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/></g>`;
  const giant = (x, y, k, awake) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-16 0V-22H-4V0ZM4 0V-22H16V0Z" fill="#96681A" ${S}/><path d="M-24 -20L-28 -54Q0 -68 28 -54L24 -20Z" fill="#D2A038" ${S}/><path d="M-26 -36H26" stroke="#4C9A86" stroke-width="4"/>` +
    `<path d="M-30 -52L-40 -22M30 -52L40 -22" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-30 -52L-40 -22M30 -52L40 -22" stroke="#D2A038" stroke-width="10" stroke-linecap="round"/><circle cx="-41" cy="-16" r="7" fill="#C08A2C" ${S}/><circle cx="41" cy="-16" r="7" fill="#C08A2C" ${S}/>` +
    `<path d="M-13 -58Q-13 -82 0 -84Q13 -82 13 -58Z" fill="#E2B24A" ${S}/><rect x="-9" y="-73" width="18" height="6" rx="3" fill="${INK}"/>` + (awake ? `<rect class="flick" x="-7" y="-72" width="14" height="4" rx="2" fill="#FF6A2A"/>` : '') + `<rect x="-9" y="-34" width="18" height="10" rx="2" fill="${awake ? '#FF8A3A' : '#5A3E0E'}" ${S}/></g>`;
  Object.assign(ART, {
    brass: () => ({
      defs: lin('sky', [[0, '#4A3A78'], [0.5, '#C2607A'], [1, '#FFC27A']], true) + glow('sunglow', '#FFD9A0'),
      body: sun(306, 92, 18, '#FFF1C8') + birds(120, 58) + cloud(80, 40, 1, '#8A5A8C') +
        `<g class="far"><path d="M-20 132H420V225H-20Z" fill="#8A5A5E"/>` + dome(40, 134, 0.62) + dome(96, 132, 0.78) + dome(258, 132, 0.7) + dome(372, 134, 0.82) + `</g>` +
        `<g class="mid"><path d="M-20 154H420V225H-20Z" fill="#B7926F"/><path d="M-20 166H420M-20 182H420M40 154L20 225M120 154L108 225M200 154V225M280 154L292 225M360 154L380 225" stroke="#97745A" stroke-width="1.4"/>` +
        giant(190, 178, 0.92, true) + looking(66, 176, 1.05) + looking(330, 176, 1.05, true) + `<path class="flick" d="M194 113L322 158L268 190" stroke="#FFC14A" stroke-width="3.4" fill="none" stroke-linejoin="round" opacity=".85"/></g>` +
        `<g class="near"><path d="M-20 208H420V225H-20Z" fill="#8E6C50"/>` + tank(140, 206, 1.35) + `</g>`,
    }),
    end4: () => ({
      defs: lin('sky', [[0, '#1C1A4A'], [0.6, '#5B3F7A'], [1, '#E58A5A']], true) + glow('sunglow', '#FFD9A0'),
      body: [[30, 24], [84, 40], [146, 20], [236, 34], [306, 22], [374, 44], [200, 52]].map(([x, y]) => `<circle class="twinkle" cx="${x}" cy="${y}" r="1.4" fill="#FFF4D6"/>`).join('') +
        [[110, 52, '#6FE0C0'], [282, 44, '#FFD36B'], [196, 24, '#FF9A6A']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g class="burst" stroke="${c}" stroke-width="2" stroke-linecap="round">` +
          Array.from({ length: 10 }, (_, k) => { const q = k / 10 * Math.PI * 2; return `<path d="M${(Math.cos(q) * 6).toFixed(1)} ${(Math.sin(q) * 6).toFixed(1)}L${(Math.cos(q) * 15).toFixed(1)} ${(Math.sin(q) * 15).toFixed(1)}"/>`; }).join('') + `</g></g>`).join('') +
        `<g class="far"><path d="M-20 134H420V225H-20Z" fill="#4A3050"/>` + dome(44, 136, 0.7, true) + dome(108, 134, 0.85, true) + dome(292, 134, 0.85, true) + dome(362, 136, 0.7, true) + `</g>` +
        `<g class="mid"><path d="M-20 156H420V225H-20Z" fill="#7A5A5A"/>` + giant(200, 172, 0.84) + looking(70, 176, 1) + looking(334, 176, 1, true) + `<path class="shimmer" d="M78 160L200 148L326 160" stroke="#FFE9A0" stroke-width="2.4" fill="none" opacity=".8"/>` +
        [[130, 172], [164, 168], [240, 168], [272, 172]].map(([x, y]) => `<g class="lantern" transform="translate(${x} ${y})"><path d="M0 -28V-14" stroke="#6E4322" stroke-width="1.4"/><rect x="-4" y="-14" width="8" height="11" rx="2" fill="#FFD36B" ${S}/></g>`).join('') + `</g>` +
        `<g class="near"><path d="M-20 208H420V225H-20Z" fill="#3A2438"/>` + tank(206, 206, 1.45) + `</g>`,
    }),
  });
  const SKY0 = { desert: '#F6A55E', oasis: '#6FC3E0', mountains: '#9C94CF', coast: '#7EC4F0', oldcity: '#2E2A66', wadi: '#5E6A7E', harra: '#1E1024', end: '#141E46', salt: '#7FC6EE', end2: '#1A2250', pearl: '#58C4E8', end3: '#241C54', brass: '#4A3A78', end4: '#1C1A4A' };
  function art(key) {
    const a = (ART[key] || ART.desert)();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225" preserveAspectRatio="xMidYMax slice"><defs>${a.defs}</defs><rect width="400" height="225" fill="url(#sky)"/>${a.body}</svg>`;
  }

  // ---------- the player ----------
  let state = null;
  const $ = id => document.getElementById(id);

  // Which scene opens a stage of the journey: the first stage of each region, and the final battle
  function keyFor(stage, L) {
    if (!stage || !stage.n || stage.n > L.count) return null;
    if (stage.n !== 1 && L.get(stage.n - 1).region === stage.region) return null;
    return SCRIPT[stage.region] ? stage.region : null;
  }

  function play(key, done, opts) {
    const sc = SCRIPT[key];
    if (!sc) { if (done) done(); return; }
    opts = opts || {};
    const root = $('scene'), icons = TB.icons;
    $('scene-art').innerHTML = art(sc.art || key);
    $('scene-stage').style.setProperty('--sky0', SKY0[sc.art || key] || '#1A2B48');
    const L = TB.levels, region = L.REGIONS[key];
    $('scene-title').textContent = sc.title + (region ? ' · ' + region.name : '');
    const boss = sc.boss && TB.consts.BOSSES[sc.boss];
    $('scene-boss').src = boss ? icons.url(boss.design === 'boss' ? 'boss' : sc.boss) : '';
    $('scene-boss').hidden = !boss;
    root.classList.remove('boss-on', 'out');
    root.hidden = false;
    // restart the drift animations from the beginning
    void root.offsetWidth;
    root.classList.add('in');
    state = { key, sc, i: -1, done, typing: null, fmt: opts.fmt || (t => t) };
    next();
  }

  function show(i) {
    const st = state, [who, text] = st.sc.lines[i], boss = who === 1 && st.sc.boss;
    const root = $('scene'), B = TB.consts.BOSSES[st.sc.boss];
    root.classList.toggle('boss-on', !!boss);
    $('scene-face').src = boss ? TB.icons.url(B.design === 'boss' ? 'boss' : st.sc.boss) : TB.icons.url('commander');
    $('scene-who').textContent = boss ? B.name : SALEM;
    $('scene-box').classList.toggle('foe', !!boss);
    const line = $('scene-line');
    line.textContent = '';
    clearInterval(st.typing);
    let k = 0;
    st.full = text;
    st.typing = setInterval(() => {
      k += 1;
      line.textContent = text.slice(0, k);
      if (k % 3 === 0 && TB.audio) TB.audio.play('tick');
      if (k >= text.length) { clearInterval(st.typing); st.typing = null; }
    }, 30);
    $('scene-more').textContent = i + 1 < st.sc.lines.length ? '◀' : '✓';
  }

  function next() {
    const st = state;
    if (!st) return;
    if (st.typing) { clearInterval(st.typing); st.typing = null; $('scene-line').textContent = st.full; return; }
    st.i++;
    if (st.i >= st.sc.lines.length) { end(); return; }
    show(st.i);
  }

  function end() {
    const st = state;
    if (!st) return;
    clearInterval(st.typing);
    state = null;
    const root = $('scene');
    root.classList.add('out');
    setTimeout(() => { root.hidden = true; root.classList.remove('in', 'out', 'boss-on'); $('scene-art').innerHTML = ''; if (st.done) st.done(); }, 380);
  }

  function init() {
    const root = $('scene');
    if (!root) return;
    root.addEventListener('click', e => { if (!e.target.closest('#scene-skip')) next(); });
    $('scene-skip').addEventListener('click', e => { e.stopPropagation(); end(); });
    window.addEventListener('keydown', e => {
      if (!state) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(); }
      else if (['Space', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); next(); }
    }, true);
  }

  TB.story = { SCRIPT, ORDER, art, keyFor, play, end, init, active: () => !!state };
})();
