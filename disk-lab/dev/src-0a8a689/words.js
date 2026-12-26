// The page's words, in Japanese and English. The places' texts (the tour's captions) are the first Disk Lab's (its words.js), which
// the owner approved, rewritten by Gemini 4 Neon at the owner's request of 2026-12-08 with their facts, numbers, colours and terms
// kept (checked against the first ones; the Japanese with the page's half-width parentheses); a text may be a function of the
// model's numbers (n: { snow, rTI, rOut }), and so may a physical value's name (physics.names).

// a number stays on one line with its unit (1 万 au, 250 years)
export const tied = (s) => s.replace(/([\d万億]) (?=[^\s\d(])/g, '$1\u00a0');

export const WORDS = {
  ja: {
    title: 'Disk Lab',
    tagline: '原始惑星系円盤の模型',
    lang: 'English',
    dock: { places: '場所', look: '見え方', show: '表示', model: 'モデル', cut: '切り口', time: '時間', talk: '発表', share: '共有' },
    hint: 'ドラッグで回転　スクロールで拡大・縮小　名前をクリックで解説',
    touchHint: '指で回転　2本指で拡大　名前をタップで解説', controls: '円盤の操作',
    backToStar: '星へ戻る', riseOut: '円盤のガスから出る', close: '閉じる',
    tour: { start: 'ツアーを始める', prev: '前へ', next: '次へ', end: 'ツアーを終える', of: (i, n) => `${i} / ${n}` },
    // (asym: the wind's place's own control, the one-sided wind: the old page's actions.asym)
    caption: { asym: '上下非対称に(Mori, Bai & Tomida 2025)', waves: '惑星の波を強調', noplanet: '惑星を消す', back: 'この眺めに戻る', backTo: (t) => `「${t}」に戻る`, onward: '次へ:', again: 'はじめから:' },
    // (how planets form, in eighteen stages: story.js. n: the model's numbers, storyNumbers; yr: a time in years, for reading)
    story: {
      start: '惑星ができるまで', end: '終える', again: 'もう一度', since: (t) => `はじめから 約${t}`, took: (t) => `ここまで 約${t}`, gone: (t) => `ガスが消えてから 約${t}`, aged: (t) => `星が生まれてから 約${t}`, after: (t) => `衝突から 約${t}`, first: (t) => `最初の固体から 約${t}`,
      yr: (v) => { const r = (x) => +x.toPrecision(2); if (v < 0.95) { const d = v * 365.25; return d < 1 ? `${Math.max(1, Math.round(24 * d))}時間` : d < 60 ? `${Math.round(d)}日` : `${Math.round(12 * v)}か月`; } return v >= 0.995e8 ? `${r(v / 1e8)}億年` : v >= 0.995e4 ? `${r(v / 1e4)}万年` : `${r(v).toLocaleString('en')}年`; },
      ladder: '大きさ', rungs: [['塵', '1 µm'], ['小石', 'mm〜cm'], ['微惑星', '1〜100 km'], ['原始惑星', '数千 km'], ['惑星', '1万 km〜']],
      source: '計算の元: ',
      sizes: '。粒や天体は見えるように大きく、公転は速く描いています。',
      short: { mercury: '水', venus: '金', earth: '地', mars: '火', jupiter: '木', saturn: '土', uranus: '天', neptune: '海' },
      contents: '目次', chapters: ['円盤ができる', '塵から微惑星へ', '惑星が育つ', '惑星系ができあがる'],
      marks: { line: 'スノーライン', peak: '圧力の山', belt: '小惑星帯' },
      lens: { title: '拡大鏡', larger: '拡大鏡を大きくする', smaller: '拡大鏡を小さくする',
        birth: '差し渡し約 1 万 au の雲の芯が、つぶれて平たくなる', matter: '円盤の重さを 100 粒で: 青 水素、金 ヘリウム、塵は 1 粒', life: '同じ年ごろの星たち。円盤がひとつずつ消えていく',
        settle: '1 µm ほどの粒が、触れた所でくっつく', snow: '氷の小石(mm〜cm)が線を越えると、氷は蒸気になり岩の粒が残る', drift: '1 m ほどの岩と、ガスの向かい風', trap: '電波望遠鏡で見たようす(模式図)。左下の白は見分けられる細かさ',
        clump: '小石の群れがつぶれて微惑星に(二つがくっついた形の例)', oligarch: '重力が、小さな天体の道を曲げて引き寄せる', pebble: 'ガスで勢いを失った小石が落ちてくる(計算した道筋、橙はつかまるもの)', gas: '芯とガスの衣。やがてガスの惑星へ',
        unstable: '腕の一部が縮んで、一気にガスの惑星へ', migrate: '星のすぐそばを数日で回る「ホット・ジュピター」', impact: '原始惑星どうしがぶつかり、とけ合う', moon: '火星ほどの天体がぶつかり、飛び散ったものが月になる', scatter: '氷の巨大惑星が、小さな氷の天体を投げ飛ばす', ages: '隕石を切った面。白い粒が CAI、丸い粒がコンドルール', worlds: '同じ縮尺で: 木星型、海王星より小さい惑星、大きな岩の惑星、地球' },
      stages: {
        birth: { title: '雲がつぶれて、円盤ができる',
          text: '星は、冷たいガスと塵の雲の濃い所(分子雲コア、差し渡し 1 万 au ほど)が、自分の重さでつぶれて生まれます。雲はごくゆっくり回っていて、縮むほど速く回ります。腕を縮めたスケート選手と同じです。軌道を回る速さに追いつくと、ガスはもう内へ落ちられず、星を回る円盤になります。線は、そうして落ちてくるガスの道筋です。グラフの 2 本の線が出会う所が、円盤の縁です。(実際には磁場が回転を弱めるので、円盤はこれより小さくなりえます)',
          src: 'Ulrich 1976' },
        matter: { title: '材料は、ガスと 1 % の塵',
          text: '若い星を回る円盤は、重さの約 99 % が水素とヘリウムのガス、残りの約 1 % が塵です。地球も、木星の芯も、もとはこの塵でした。重ねた線は太陽系の惑星の軌道です。グラフの灰色の線は、電波で観測された 12 の若い円盤のガスの量で(塵の量を測り、その 100 倍とみたもの)、この模型(青)はその範囲に入ります。円盤ごとに 10 倍以上も違うので、できる惑星も違ってくると考えられます。',
          src: 'Andrews et al. 2010' },
        life: { title: '円盤の寿命は、数百万年',
          text: '円盤のガスは、いつまでもあるわけではありません。星へ落ちたり、風になって出ていったり、星の紫外線や X 線に温められて逃げたりします。同じころに生まれた星の集団を調べると、円盤をもつ星の割合は、約 250 万年で 1/e(37 % ほど)に減ります。近くの軽い星に限ると、半分は 500 万〜1000 万年もつという新しい見積もりもあります。木星のようなガスの惑星は、この間にできなければなりません。',
          src: 'Mamajek 2009; Pfalzner et al. 2022' },
        settle: { title: '塵がくっつき、沈む',
          text: (n, yr) => `塵はぶつかるとくっつき、大きくなるほどガスの乱れに運ばれにくくなって、円盤の中央の面へ沈みます。内側ほど公転が速く塵も濃いので、先に育ちます。この模型で cm の小石になるまで、1 au で約${yr(n.small1)}、10 au で約${yr(n.small10)}です。くっつき続けた場合の計算で、実際には、ぶつかって跳ね返ったり割れたりして、mm〜cm で頭打ちになりやすいと考えられています。`,
          src: 'Birnstiel et al. 2012; Youdin & Lithwick 2007' },
        snow: { title: 'スノーラインの外は、材料が多い',
          text: (n) => `水が凍る所から外では、岩に氷が加わり、固体がこの模型で 2 倍に増えます。材料の多い外側では大きな芯が育ちやすく、木星のような惑星が外側に、岩の惑星が内側にある理由とされています。内へ流れる小石(水色)は、線を越えると氷を失い、岩の粒(橙)が残ります。線は、星が暗くなり、落ちるガスが減るにつれて内へ動きます。磁場がガスを落とす円盤では約 60 万年で地球の軌道の内側に入り、乱流で温まる円盤では約 1000 万年かかります。それなのに地球に水が少ないのはなぜか。まだ解けていない謎です。(この模型の円盤では、線は約 ${n.snow} au にあります)`,
          src: 'Mori et al. 2021' },
        drift: { title: '1 m の壁: 育つ前に星へ落ちる',
          text: (n, yr) => `ガスは圧力にも支えられ、固体よりわずかに遅く回ります。固体は向かい風(5 au で秒速約 ${Math.round(n.wind)} m)で勢いを失い、星へ落ちていきます。最も速く落ちるのが 1 m ほどの岩(橙)で、5 au からでも約${yr(n.fall)}しかもちません。細かい塵はガスに運ばれ、10 km の天体(白)は重くて風がほとんど効きません。落ちる前に、どうやってこの大きさを越えるのか。長年の難問です。(絵で回る回数は、実際の約 ${Math.round(n.turns / 10) * 10} 周よりずっと少なくしています)`,
          src: 'Weidenschilling 1977; Johansen et al. 2014' },
        trap: { title: '圧力の山が、小石を止める',
          text: '小石は、ガスの圧力が高いほうへ流れます。ふつうは内側ほど圧力が高いので、星へ落ちてしまいます。ところが、惑星がギャップを開けると、その外の縁に圧力の山ができ、小石はそこに集まって止まります。アルマ望遠鏡が若い円盤に次々と見つけた明るい輪は、こうして塵がたまった所とみられます(拡大鏡は、この円盤を電波で見たようすの模式図です)。輪のでき方にはほかの説もあり、輪があれば惑星がいるとは限りません。小石のたまった輪は、次の「微惑星」が生まれる場所としても有力です。',
          src: 'Whipple 1972; Pinilla et al. 2012; Andrews et al. 2018' },
        clump: { title: '小石が集まり、微惑星になる',
          text: '有力な答えは、小石の群れが一気に固まる道です。小石が濃い所では、小石がガスを引きずって向かい風が弱まり、後ろから来た小石が追いついて、さらに濃くなります(ストリーミング不安定性)。濃い筋が自分の重力でつぶれると、1 m の段階を飛び越えて、100 km ほどの微惑星が生まれます。ふんわりした塵がくっつき続ける道なども研究されていて、決着はついていません。(動きは模式図です)',
          src: 'Youdin & Goodman 2005; Johansen et al. 2014' },
        oligarch: { title: '早い者勝ちで、原始惑星へ',
          text: (n, yr) => `微惑星は、重いものほど周りを強く引き寄せ、ますます速く育ちます(暴走成長)。抜け出したものどうしは間隔をあけて並び(寡占成長)、手の届く微惑星を食べ尽くすと止まります。1 au では地球の約 ${n.iso1.toFixed(1)} 倍まで約${yr(n.time1)}、5 au では約 ${Math.round(n.iso5)} 倍まで約${yr(n.time5)}かかり、円盤のガスが消える数百万年に間に合いません。外側の芯を間に合わせる道として有力なのが、次の「小石集積」です。`,
          src: 'Kokubo & Ida 2012' },
        pebble: { title: '小石を食べて、速く育つ',
          text: (n, yr) => `原始惑星のそばを通る小石は、ガスの抵抗で勢いを失い、らせんを描いて落ちてきます。ガスがほとんど効かない微惑星よりずっと広い範囲から集められるので、速く育ちます(小石集積)。1 年に地球の 1 万分の 1 の重さの小石が流れてくるとすると、5.2 au の原始惑星は約${yr(n.quick)}で地球の約 ${Math.round(n.hold)} 倍になる計算で、ガスが消える前に間に合います。そこまで重くなると、まわりのガスに圧力の山をつくって小石を止めます。成長はいったん止まり、内側の惑星にも小石が届かなくなります。`,
          src: 'Lambrechts & Johansen 2012; Lambrechts et al. 2014; Drążkowska et al. 2023' },
        gas: { title: '芯がガスをまとい、木星になる',
          text: '固体の芯が地球の 10 倍ほどになると、まとったガスが自分の重さを支えきれずに縮み、周りのガスがなだれ込みます。地球の 318 倍ある木星は、大部分がこのガスです。重くなった惑星は周りのガスを押しのけ、軌道に沿ってギャップを開けます。若い星 PDS 70 では、ギャップの中でガスを集める惑星が実際に見つかりました。木星の大きな月は、このとき木星を囲んだ円盤で生まれたと考えられています。天王星や海王星は、芯が育つのが遅く、ガスを少ししかまとえなかったと考えられています。グラフは、ガスが消える前に間に合うかの競争です。',
          src: 'Kokubo & Ida 2012; Mamajek 2009; Haffert et al. 2019' },
        unstable: { title: '別の道: 円盤が自分の重さで割れる',
          text: (n) => `ガスの惑星には、もうひとつのでき方が考えられています。円盤がとても重いと、ガスが引き合う力が圧力と回転に勝って、渦の腕ができます。腕がすばやく冷えると、ちぎれて塊になり、芯がなくても短い時間で惑星になりえます。目安は Q という数で、1 ほどを下回ると起こります。この模型の Q は 5 以上なので起こりませんが、円盤が ${n.many} 倍重ければ 1 を切ります。若く重い円盤の、星から遠い所で起こりうる道です。ただ、巨大惑星は重い元素の多い星に多く、多くの惑星には芯から育つ道のほうが合うと考えられています。(腕と塊の動きは模式図です)`,
          src: 'Toomre 1964; Fischer & Valenti 2005; Kratter & Lodato 2016' },
        migrate: { title: '惑星は、動く',
          text: (n, yr) => `惑星はガスに渦巻く波を立て、波の重力に引かれて軌道が変わります。多くは内向きで、地球の 10 倍の芯なら約${yr(n.core)}で星に達する計算です。ギャップを開けると引く力は弱まりますが、止まりはしません。星のすぐそばを回る「ホット・ジュピター」は、外から移ってきたのかもしれません。一緒に移る惑星どうしは、公転の周期が 3:2 のような簡単な比にそろうこともあります(共鳴)。計算どおりなら多くの惑星が落ちてしまうはずで、どこでどう止まるのかは、まだ分かっていません。`,
          src: 'Tanaka et al. 2002; Kanagawa et al. 2018' },
        impact: { title: '巨大衝突で、岩の惑星ができあがる',
          text: '数百万年でガスがなくなると、原始惑星の軌道を円く保っていた力も消えます。軌道は少しずつゆがんで交わり、原始惑星どうしがぶつかって合体し、数千万年から 1 億年かけて数個の岩の惑星になります。地球も、こうした衝突を何度も経たと考えられています。(衝突の順番は模式的に決めたもので、計算ではありません)',
          src: 'Kokubo & Ida 2012' },
        moon: { title: '最後の大衝突から、月が生まれる',
          text: '育ちかけの地球に、火星ほどの大きさの天体が斜めにぶつかりました。とけた岩や蒸気が飛び散り、地球を回る円盤になります。地球の半径の約 3 倍より外なら、地球の重力に引き裂かれずに集まれます。月はそのすぐ外で生まれ、その後ゆっくり遠ざかりました。ある計算では、数か月で月の重さの 4 割、約 100 年で全部が集まります。月の鉄の芯がとても小さいことや、月と地球の酸素の同位体がよく似ていることが、手がかりです。もっと激しい衝突だった、小さめの衝突が何度もあった、という説もあります。',
          src: 'Canup & Asphaug 2001; Canup et al. 2021' },
        scatter: { title: '巨大惑星が、軌道を並べかえる',
          text: 'ガスが消えたころ、木星から海王星までの惑星はいまより狭い範囲に並び、その外に小さな氷の天体がたくさん残っていたと考えられています。惑星がこれを投げ飛ばすたびに、惑星の軌道も少しずつ動きます。海王星は外へ、木星はわずかに内へ。途中で惑星どうしが強く引き合い、軌道が乱れた時期もあったようです(ニースモデル)。ガスが消えてから数千万年以内のこととみられます。氷の天体の残りが、冥王星のいるカイパーベルトです。(動きは模式図で、乱れた時期は描いていません)',
          src: 'Nesvorný 2018' },
        ages: { title: '年代は、隕石が教える',
          text: '隕石の多くは小惑星のかけらで、惑星にならなかった材料を残しています。拡大鏡は、隕石を切った面です(模式図)。白い粒(CAI)は知られている最も古い固体で、45 億 6730 万年前にできました。これを太陽系の始まりとします。丸い粒(コンドルール)は、塵の玉がとけて固まったもので、それから約 300 万年のあいだにできました。鉄隕石は、数十万年のうちに微惑星が生まれ、中がとけて鉄が沈んだ証拠です。火星は約 200 万年で半分まで育ち、月をつくった衝突は 5000 万〜1 億 5000 万年後とされます。(木星の芯の年代は、2 種類の隕石が早くから混ざらなかったことからの推定です)',
          src: 'Connelly et al. 2012; Kruijer et al. 2014, 2017; Dauphas & Pourmand 2011' },
        worlds: { title: '惑星系は、十人十色',
          text: (n) => `ほかの星でも、たくさんの惑星が見つかっています。星のすぐそばを回る木星型の惑星(ホット・ジュピター)、地球より大きく海王星より小さい、太陽系にはない種類の惑星、木星よりずっと遠くを回る重い惑星。絵は、金星の軌道より内側に 6 つの惑星が並ぶケプラー 11 です。グラフの点は、重さが測られた ${(Math.floor(n.worlds / 100) * 100).toLocaleString('en')} 個あまりの惑星です。地球の近くに点が少ないのは、軽い惑星や遠い惑星ほど見つけにくいためでもあります。これほど違う理由を、円盤の重さと寿命、スノーライン、移動、衝突の組み合わせから説明しようとする研究が続いています。`,
          src: 'NASA Exoplanet Archive (2026年12月26日); Lissauer et al. 2013' }
      },
      plots: {
        birth: { title: 'どこまで落ちるか', orbit: '星からの距離 (au)', speed: '速さ (km/s)', spin: 'ガスの回転', orbital: '軌道の速さ', edge: '円盤の縁' },
        matter: { title: '材料の量', orbit: '軌道半径 (au)', column: '面密度 (g/cm²)', gas: 'ガス', solid: '固体', seen: '灰色: 観測された12の円盤' },
        life: { title: '円盤が残っている星の割合', age: '年齢 (100万年)', share: '割合 (%)', near: '近くの軽い星では半分' },
        settle: { title: '塵の大きさ', year: '時間 (年)', size: '大きさ' },
        snow: { title: 'スノーラインは内へ動く', age: '年齢 (年)', orbitY: 'スノーライン (au)', turbulent: '乱流で温まる円盤', magnetic: '磁場で落ちる円盤', earth: '地球の軌道' },
        drift: { title: '星へ落ちるまでの時間', size: '大きさ', fall: '5 au から落ちる時間 (年)', life: 'ガスの寿命', dust: '塵', metre: '1 m', big: '10 km' },
        trap: { title: 'ガスの圧力', orbit: '軌道半径 (au)', press: '圧力 (5 au で 1)', planet: '惑星', peak: '小石が集まる' },
        clump: { title: '1 m の壁を飛び越える', size: '大きさ', fall: '5 au から落ちる時間 (年)', life: 'ガスの寿命', pebble: '小石', planetesimal: '微惑星' },
        oligarch: { title: '原始惑星の重さ', orbit: '軌道半径 (au)', mass: '質量 (地球 = 1)', core: 'ガスをまとえる' },
        pebble: { title: '5.2 au の芯の育ち方', year: '時間 (年)', mass: '質量 (地球 = 1)', pebbles: '小石で', planetesimals: '微惑星で', hold: '小石が止まる', life: 'ガスが消える' },
        gas: { title: 'ガスをまとう速さ', myr: '芯ができてからの時間 (100万年)', mass: '質量 (地球 = 1)', late: 'ガスが消えるころ', jupiter: '木星', cores: ['芯 20', '芯 10', '芯 5'] },
        unstable: { title: '円盤は割れるか', orbit: '軌道半径 (au)', q: 'Q', model: 'この模型', heavy: (k) => `${k} 倍重い円盤`, breaks: '割れる' },
        migrate: { title: '星に達するまでの時間', mass: '惑星の質量 (地球 = 1)', move: '5.2 au からの移動時間 (年)', life: 'ガスの寿命', coreAt: '木星の芯', jupiter: '木星', nogap: 'ギャップがないとき' },
        impact: { title: '衝突の歴史(模式図)', year: 'ガスが消えてからの時間 (年)', orbitY: '軌道半径 (au)' },
        moon: { title: '月の育ち方', time: '衝突からの時間', mass: '月の重さに対する割合 (%)', at: ['1日', '1か月', '1年', '100年'] },
        scatter: { title: '巨大惑星の軌道(模式図)', year: 'ガスが消えてからの時間 (年)', orbitY: '軌道半径 (au)' },
        ages: { title: 'いつ、何ができたか', myr: '最初の固体からの時間 (100万年)', cai: '白い粒 CAI(最初の固体)', iron: '鉄隕石のもとの天体', jupiter: '木星の芯(推定)', chondrule: 'コンドルール', mars: '火星の半分', moon: '月をつくった衝突' },
        worlds: { title: '見つかっている系外惑星', orbit: '軌道半径 (au)', mass: '質量 (地球 = 1)', transit: '星の前を横切る', wobble: '星のふらつき', other: 'ほか' }
      }
    },
    // (the stills, without the live model: stills.js)
    still: {
      label: '静止画',
      nogl: 'このブラウザーでは WebGL 2 を使えないため、静止画を表示しています。',
      software: 'この端末では描画に時間がかかるため、静止画を表示しています。',
      failed: 'モデルを起動できなかったため、静止画を表示しています。',
      forced: '静止画を表示しています。'
    },
    // (the opening: opening.js; its stages' words and the scale's numbers, with the units the stage reads in)
    opening: {
      label: 'オープニング: 地球から、生まれたばかりの星まで',
      skip: 'スキップ',
      replay: 'オープニングを見る',
      sun: '太陽', mercury: '水星', venus: '金星', earth: '地球', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星',
      stages: {
        earth: { title: '地球', text: '直径 約\u00a01万\u00a03千\u00a0km' },
        solar: { title: '太陽系', text: '1 au は太陽と地球の距離。海王星までは 30 au' },
        near: { title: '太陽の近くの星々', text: 'いちばん近い星まで 4 光年あまり' },
        galaxy: { title: '天の川銀河', text: '差し渡し 約\u00a010万\u00a0光年。太陽は中心から 約\u00a02万\u00a07千\u00a0光年' },
        cloud: { title: '星が生まれる雲', text: 'おうし座の分子雲、約\u00a0450\u00a0光年先' },
        star: { title: '生まれたばかりの星', text: 'ガスと塵の円盤を、落ちこむガスが包みます。ここからが Disk Lab の模型です' }
      },
      scale: (v, unit) => `${v >= 1e8 ? `${v / 1e8}億` : v >= 1e4 ? `${v / 1e4}万` : v} ${unit === 'ly' ? '光年' : unit}`
    },
    places: {
      whole: { short: '全体', title: '円盤の全体',
        // (without the live model, stills.js: no clock to start)
        still: (n) => `若い星を回る、半径およそ ${n.rOut} au のガスと塵の円盤です。惑星はこうした円盤で生まれます。星の光が反り返った表層を温めますが、赤道面は冷たいままです。円盤を貫く線は磁力線、上に淡く光るのは円盤風です。10 au に木星質量の惑星があり、惑星が開けた暗いギャップのすぐ外で、集まった小石が明るい環を作っています。`,
        text: (n) => `若い星を回る、半径およそ ${n.rOut} au のガスと塵の円盤です。惑星はこうした円盤で生まれます。星の光が反り返った表層を温めますが、赤道面は冷たいままです。円盤を貫く線は磁力線、上に淡く光るのは円盤風です。最初は 10 au に木星質量の惑星があり、惑星が開けた暗いギャップのすぐ外で、集まった小石が明るい環を作っています。時計は「時間」の再生ボタンで動き出します。` },
      wind: { short: '磁場と風', title: '磁場と円盤風',
        text: '円盤を貫く磁力線は、回転にねじられながら外へ開きます。ガスはそれに沿って加速し、円盤風となって上下へ吹き出します。磁場が回転と同じ向きなら、風は片側で強くなります。真横に近い角度から見ると、星も内側の円盤も、手前の厚い層(暗い帯)に隠れます。その上下に、星の光を散らす円盤の両面が青白く見えます。軸に沿う細い光は、星のそばから速く吹き出すジェットです。' },
      snow: { short: 'スノーライン', title: 'スノーライン',
        text: (n) => `スノーラインは約 ${n.snow} au にあります。外側では赤道面の小石が氷をまとい、境界のすぐ外に少したまって明るい環を作ります。内側では氷が気体に昇華し、むき出しの岩の粒になります。` },
      planet: { short: '惑星', title: '惑星',
        text: '木星質量の惑星がガスを押しのけてギャップ(暗い溝)を開け、周囲に小さな円盤を持っています。その円盤は、惑星に近いほど熱く明るく光ります。左奥の明るい帯は、ギャップのすぐ外に集まった小石の環です。右には、星に近い内側の円盤が見えます。' },
      mm: { short: 'ミリ波', title: 'ミリ波で見る',
        text: 'ALMA が観測するミリ波では、赤道面の小石が光ります。惑星のギャップは暗い溝になり、そのすぐ外にたまった小石が明るい環を作ります。' },
      heat: { short: '温度', title: '円盤の中の温度',
        text: (n) => `星を通る面で円盤の手前半分を切り取り、断面を温度で色分けしました。白い線(τ* = 1)より上は星の光で塵が熱く、その下の内部は低温のままです。約 ${n.rTI} au より内側だけは、降着の熱で赤道面が最も熱くなります。` },
      deadzone: { short: 'デッドゾーン', title: 'デッドゾーン',
        text: '右手前の 4 分の 1 を切り取り、何が起きているかで断面を塗り分けました。紺のデッドゾーンでは磁場がガスをつかめず、乱流も起きません。ガスはすぐ上の薄い層(琥珀色)を通って降着し、そこで磁力線が折れ曲がります。さらにその上から円盤風が吹き出します。' },
      star: { short: '星のそば', title: '星のすぐそば',
        text: '青白い輪は星の磁力線です。星の磁場は円盤を 0.05 au の位置で押しとどめます。そこからガスは磁力線に沿う弧状のカーテン(桃色)となり、秒速約 400 km で星へ落ちます。' },
      afar: { short: '遠くから', title: '遠くから',
        text: '遠く離れると、円盤を取り巻く母体の雲の名残(エンベロープ)が見えてきます。ガスは回転しながら円盤へ落ち、軸に沿って開いた空洞の壁を星の光が照らします。' }
    },
    // (the view's roll about the line of sight and the point looked at: the first page's rail's View, its rounds 18a and 18e)
    view: {
      title: '見る角度', angles: ['真上から', '斜めから', '真横から'], roll: '画面の傾き', rollOf: '視線を軸にした眺めの回転', rollReset: '回転を 0° に戻す', rollVal: (d) => `${d}°`,
      aim: '注視点', aimLeft: '注視点を左へ', aimUp: '注視点を上へ', aimDown: '注視点を下へ', aimRight: '注視点を右へ', aimReset: '注視点を星に戻す'
    },
    looks: {
      model: { label: 'モデル', note: '星の光を散らす微粒子を、内側は暖色、外側は寒色で描きます。温度を調べるには「切り口」を開きます。' },
      // (what ionizes the gas: model/ionize.js, whose numbers these are)
      ion: { label: '電離源', note: '場所ごとに、ガスを最もよく電離するものの色で塗ります。星の遠紫外線と X 線は表面から、宇宙線は外から入り、奥では短寿命の放射性核種(²⁶Al など)が残ります。内側の高温域は熱だけで電離します。どの源が届くかは、模型のガスの密度を積分した柱密度で決まります(惑星のギャップでは X 線が奥まで届きます)。色の明るさは電離度(ガス 1 分子あたりの電子の数)で、切り口の細い線はその 100 倍ごとです。電離度は、電離の速さと、電子がイオンや小さな塵に取り込まれる速さの釣り合いから、場所ごとの密度と温度で計算します。切り口がないときは、上にあるガスの少ない層から順に重ねて見せるので、表面では遠紫外線と X 線の色が、横からは中の層の色が見えます。あらゆる向きに飛ぶ短い筋は宇宙線、星から出る波の矢印は遠紫外線と X 線、それが届いた所から円盤の奥へ広がる小さな波は、ガスや塵に散乱された分です(X 線が奥を電離するのは主にこの散乱光です)。細い破線は、それぞれが届く深さの目安で、上から遠紫外線、X 線、宇宙線です。上にあるガスの量にして、約 0.03、1、96 g/cm² の所です。X 線は、そのあたりで星からの直射が尽き、下へは散乱光だけが弱まりながら進みます。宇宙線は、そこまでに約 85 % が止まります。はっきりした境目ではなく、その前後で少しずつ弱まります。小さな火花は ²⁶Al の崩壊です。内側で煮え立つ赤は熱いガスで、閃光から飛び出す短い線は、熱で原子から外れた電子です(明暗の模様は計算した量ではありません)。筋や矢印は、ガスに止められるにつれて薄れて消えます(数や速さは見やすさで決めました)。仮定した値は、X 線 10³⁰ erg/s・3 keV、宇宙線 10⁻¹⁷ /s、²⁶Al 7.6 × 10⁻¹⁹ /s、遠紫外線の届く深さ 0.03 g/cm² とそこでの電離度 3 × 10⁻⁵、塵は 0.1 µm でガスの質量の 1 万分の 1 です(Bai & Goodman 2009、Okuzumi 2009、Umebayashi & Nakano 2009、Perez-Becker & Chiang 2011、Mori et al. 2019)。宇宙線が星の風に遮られる可能性と、散乱された遠紫外線(とくに Lyα)がより深く届く効果は、計算に入れていません。' },
      optical: { label: '可視光', note: '可視光・近赤外線で見た姿。表層と風が散らす星の光(散乱光)が見えます。' },
      mir: { label: '中間赤外', note: '中間赤外線。暖かい表層が自ら光り、内側ほど明るく見えます。' },
      mm: { label: 'ミリ波', note: 'ミリ波。赤道面に沈んだ小石の熱放射です。' },
      co: { label: 'ガス輝線', note: 'ガスが出す輝線。ドップラー効果で、ガスの動きが色と形に現れます。' }
    },
    // the telescope's beam (engine/beam.js): the look panel's switch and its note, and the circle's name at the picture's lower right
    beam: {
      label: '望遠鏡の分解能でぼかす',
      note: (tel, band, arcsec, au) => `オンにすると、${tel}(${band})の分解能 ${arcsec}″ でぼかします。おうし座の距離 140 pc では ${au} au にあたり、これより細かい構造は見分けられません。`,
      wide: 'いまの眺めは、分解能の 2 倍より狭い範囲です。全体が 1 つにぼやけます。',
      out: '離れて見る',
      mark: 'ビーム'
    },
    // the gas line's maps, its key and its channel (the old page's coModes, coNotes, velocity and its colour bar's words)
    co: {
      maps: 'ガス輝線の表示',
      modes: { chan: 'チャンネル', m1: '平均速度', m0: '積分強度' },
      notes: {
        chan: '視線速度がこの値に近いガスだけが光ります。',
        m1: '平均の視線速度(モーメント 1)。赤は遠ざかり、青は近づくガスです。',
        m0: '輝線の強さを速度について足し合わせたもの(モーメント 0)です。'
      },
      keys: { chan: '輝線の輝度温度(K)', m1: '平均の視線速度(km/s、赤は遠ざかる)', m0: '輝線の積分強度(K km/s)' },
      auto: '範囲:自動', fixed: '範囲:固定',
      velocity: '視線速度',
      none: 'この眺めには、この速度で動くガスがほとんどありません。',
      seek: (v) => `${v} で見る`
    },
    show: {
      title: '表示するもの',
      // (gas: the gas's body and its lit surface on one switch, the gas with the small dust in it: ui.js fillShow)
      gas: 'ガスと微粒子', wind: '円盤風', jet: 'ジェット', env: 'エンベロープ', field: '磁力線', marks: '電離源の動き',
      labels: 'ラベル', stars: '背景の星', rail: '縮尺', mark: '右下のロゴ',
      // (the parts' palettes, ui.js fillShow: the old page's words for them, its rounds 13a, 14a and 18a-18d. pal, palOp: a swatch's and
      // its palette's name, in the model look and in the others, where the palette holds the see-through alone; col, rock, ice: a
      // colour's name on its row, colPart: one of a part's two named in full; opacOf: what the see-through does, by the part;
      // opacJet: the note in the jet's palette; starsN, starsOf: the stars' number, on its row and in full)
      pebbles: '小石', pal: (name) => `${name}の色と透過`, palOp: (name) => `${name}の透過`,
      col: '色', rock: '岩', ice: '氷', colPart: (name, part) => `${name}(${part})`, colOf: (name) => `モデルの見え方での${name}の色`, colReset: (name) => `${name}の色を既定に戻す`, def: '既定',
      opac: '透過', opacOf: (name, k) => `${name}の透過(${k === 'jet' ? '光を弱める割合' : k === 'field' ? '線を薄く描く割合' : '透けて消える割合'})`,
      opacReset: (name) => `${name}の透過を既定(0 %)に戻す`, opacVal: (p) => `${p} %`,
      opacJet: 'ジェットは光るだけなので、透過は明るさを下げます。',
      windGain: '明るさ', windGainOf: 'モデルの見え方での円盤風の明るさ', windGainReset: '円盤風の明るさを既定に戻す',
      starsN: '星の数', starsOf: '背景の星の数(既定の何倍か)', starsReset: '星の数を既定に戻す',
      // (in an observed look: what it does not draw, whose switches act in the model look)
      off: {
        optical: '可視光では、磁力線は描かれません(円盤の表面で微粒子が星の光を散乱します)。磁力線のスイッチはモデルの見え方で効きます。',
        mir: '中間赤外では、風・ジェット・エンベロープ・磁力線は描かれません(円盤の表面で温まった微粒子が光ります)。これらのスイッチはモデルの見え方で効きます。',
        mm: 'ミリ波では、ガス・風・ジェット・エンベロープ・磁力線・背景の星は描かれません。これらのスイッチはモデルの見え方で効きます。',
        co: 'ガス輝線では、ジェット・磁力線・背景の星は描かれません。これらのスイッチはモデルの見え方で効きます。ガス・風・エンベロープのスイッチは、輝線を出すガスを選びます。'
      }
    },
    // (the finished picture's quality: engine.js QUALITY, kept on this device)
    quality: {
      title: '画質',
      levels: { low: '低', mid: '中', high: '高', max: '最高' },
      note: '止まった絵の解像度と重ねる枚数です(動いている間は自動で軽くなります)。保存する画像にも効き、この端末に記憶されます。'
    },
    // the model's panel: the planets (the old page's words for them, round 8 and its planetsNote)
    model: {
      title: 'モデル', planets: '惑星', planet: (i) => `惑星 ${i}`, orbit: '軌道', mass: '質量',
      orbitOf: (i) => `惑星 ${i} の軌道半径`, massOf: (i) => `惑星 ${i} の質量`, remove: (i) => `惑星 ${i} を外す`,
      limit: '隣の惑星との間隔が必要です', massValue: (n, j) => `${j ? '木星' : '地球'}の質量の ${n} 倍`,
      place: '惑星を置く', stopPlacing: '中止', placing: '円盤に触れて惑星の軌道を選びます',
      placed: (a) => `${a} au に惑星を置きました。`,
      orbitRange: '星から 0.05〜20 au の範囲を選んでください。', noOrbit: '少し上から円盤を見て、軌道を選んでください。',
      noRoom: '隣の惑星に近すぎます。別の軌道を選んでください。',
      full: '惑星は 4 つまでです。', none: '惑星はありません。', busy: '計算しています…',
      failed: '描画を更新できませんでした。設定を変えるか、もう一度保存をお試しください。',
      note: '軌道半径 0.05〜20 au(内側の端は、星の磁場が円盤を切り取る所)、質量は地球の 10 倍から木星の 3 倍(重いほどギャップが深く広く、小石の環は孤立質量を超えるとできます)。隣どうしは相互ヒル半径の 4 倍以上離します(近すぎる軌道は不安定です)。'
    },
    // the model's physical values (the old page's Model section, round 14a, its words; kept in the link only, not on the device,
    // and the outburst's snow line left out: this page has no outburst)
    physics: {
      tab: '物理の値',
      note: '物理の値を変えると、温度、電離、円盤風が式に従って変わります。既定は文献に合わせた値です。変えた値はリンクに入ります。',
      groups: { star: '星', disk: '円盤', heat: '降着と温度', wind: '円盤風', planets: '惑星' },
      // The two adjustable values of λ belong to the mass budget. Show the rates at the actual radii.
      names: { lum: '光度 L_*', rOut: '円盤の半径 R_out', mdot: '降着率 Ṁ(熱電離の境界)', alphaIn: '乱流の強さ α(熱電離した内側円盤)', tTI: '熱電離の温度',
        lamTI: 'レバーアーム λ(熱電離の境界)', lamOut: 'レバーアーム λ(円盤外縁)', chic: '風の根元の高さ χ_c', alphaGap: 'ギャップの粘性 α' },
      windNote: '風が単位質量あたりに運ぶ角運動量は、根元のガスの λ 倍です。λ が小さいほど、同じ降着率を保つのに多くのガスが風として流れ出ます。模型では内と外の 2 か所で λ を決め、その間をつなぎます。',
      baseNote: '風の根元では、ある高さまでガスの密度を一定とします。その高さを風の出発点の半径で割った値が χ_c です。小さくすると根元の密度が上がり、風が運ぶガスの総量は変わりません。',
      asym: '円盤の上下で風の強さを変える',
      def: '既定', reset: (name) => `${name}を既定に戻す`, resetAll: 'すべて既定に戻す',
      heat: (d) => `熱電離の境界 (${d.tTI} K) ${d.rTI} au、スノーライン ${d.snow} au、1 au の赤道面 ${d.t1} K。デッドゾーンと外側円盤の α は内側との比のまま動きます。`,
      wind: (d) => `風でガスが失われるため、内側ほど降着率が下がります。\n円盤外縁 (${d.rOut} au)　${d.out} M☉/年\n熱電離の境界 (${d.rTI} au)　${d.mdot} M☉/年\n星に届く量　${d.star} M☉/年`,
      planets: '惑星の数、軌道、質量は「惑星」のタブで変えられます。'
    },
    // the moves, the scenes and the presenter (the old page's round 11a, its words; talk.js)
    talk: {
      title: '発表', moveTitle: '動き',
      moves: { orbit: 'ぐるりと 1 周', rise: '真横から真上へ', powers: '遠くから星まで', planet: '惑星に近づく', timelapse: '時間を早送り', looks: '見え方を順に' },
      pace: { label: '動きの速さ', slow: 'ゆっくり', normal: 'ふつう', fast: '速く' },
      scenesTitle: '場面', add: 'この眺めを加える',
      none: '眺めを決めて「この眺めを加える」を押すと、ここに場面が並びます(見え方、切り口、表示、惑星や物理の値も一緒に)。',
      viewN: (n) => `眺め ${n}`,
      nameOf: (n) => `場面 ${n} の名前`, up: (n) => `場面 ${n} を上へ`, down: (n) => `場面 ${n} を下へ`, remove: (n) => `場面 ${n} を外す`,
      go: '行く', goTo: (n) => `場面 ${n} へ行く`,
      play: '順に再生', stop: '止める', clear: 'すべて外す', clearAgain: 'もう一度押すと外します', restore: '前の並びに戻す',
      copyLink: '場面のリンクをコピー', linkCopied: '場面の並びのリンクをコピーしました。',
      // (the old page's round 11a: the scenes as a file, to be opened elsewhere)
      save: 'ファイルに保存', open: 'ファイルを開く', loaded: (n) => `${n} 場面を開きました。`, loadFailed: 'Disk Lab の場面の並びのファイルではありません。',
      present: '発表する',
      presentNote: '絵だけを全画面にします。→(クリッカーの「次へ」)で次の場面、← で前、B で黒い画面、Q で QR コード、Esc で終わり。場面がなければ 9 か所の見どころを順に。',
      full: (n) => `場面は ${n} までです。`,
      linkFailed: 'このリンクの場面の並びは読めませんでした。',
      fromLink: (n) => `リンクから ${n} 場面を開きました(「発表」)。`,
      restoreCleared: '外した場面を戻す', backupFailed: '今の場面を退避できなかったため、並びを変えずに残しました。',
      restoreFailed: '場面を保存できなかったため、復元を中止しました。元の並びは残っています。',
      restored: '前の場面に戻しました。',
      oldFound: (n) => `この端末に、前の版の Disk Lab で作った場面が ${n} 件あります。`, oldTake: () => '読み込む',
      keepFailed: '場面を端末に保存できませんでした(このタブを閉じるまでは残ります)。',
      presentHint: '→ で次の場面へ · Esc で終わり',
      last: '最後の場面です。'
    },
    scale: { title: '縮尺', span: '画面の中心から上端までの距離', star: '星', mag: '磁気圏', rim: 'ダストの内縁', mri: '乱流域の縁', snow: 'スノーライン', planet: '惑星', disk: '円盤', env: 'エンベロープ' },
    labels: { star: '星', planet: '惑星', gap: 'ギャップ', ring: '小石の環', snow: 'スノーライン', ice: 'スノーライン(160 K)', wind: '円盤風', jet: 'ジェット', env: 'エンベロープ', rim: 'ダストの内縁', disk: '円盤', cavity: '空洞', acc: '星へ落ちるガス', edge: '円盤の内縁', dead: 'デッドゾーン', fuv: '遠紫外線', x: 'X 線', cr: '宇宙線', slr: '短寿命核種', heat: '熱電離' },
    share: {
      title: '共有', link: 'リンクをコピー', copied: 'コピーしました', image: '画像を保存', saving: '画像を仕上げています…',
      // (the saving's progress, per cent of the finished picture's frames; saved, and the file's link where no download began; failed)
      savingAt: (p) => `画像を仕上げています… ${p} %`, saved: '画像ができました。', again: '保存が始まらない場合はこちら', failed: '画像を作れませんでした。もう一度お試しください。',
      blocked: 'コピーできませんでした。', manual: '自動でコピーできませんでした。下の文字をコピーしてください。',
      note: 'リンクには今の眺めと設定が入ります。',
      large: '画像の文字を大きく',
      letters: '画像にはラベル、凡例、縮尺の帯も入ります(「文字を大きく」で、画像の短い辺の約 2 % の大きさ。小さい画面ではそのまま)。'
    },
    // (a lost WebGL context: the old page's words, without its still picture)
    lost: { lost: '描画が中断しました。描き直しています…', failed: '描画を再開できませんでした。ページを読み込み直すと、今の眺めのまま戻ります。', reload: '読み込み直す' },
    // (the old page's rounds 8 and 11c: share.js)
    qr: {
      button: 'QR コード', label: 'リンクの QR コード', close: 'QR コードを閉じる',
      view: '携帯のカメラで読み取ると、この眺めが開きます。',
      scenes: (n) => `携帯のカメラで読み取ると、この ${n} 場面が開きます。`,
      tooLong: (place) => `リンクが長く、離れた携帯で読める QR コードに収まらないため、「${place}」を開くコードにしました(場面や眺めは入りません)。`,
      failed: 'QR コードを作れませんでした。'
    },
    // (the old page's round 8, the owner: the citation in English in Japanese too; the lead stays Japanese)
    cite: {
      title: '引用', lead: '研究、発表、授業、資料に自由に使ってください。出典の明記は要りません。引用するなら、この一行をどうぞ。',
      copy: '引用をコピー', copied: '引用をコピーしました。'
    },
    // (the video, video.js: the old page's round 11b, its words where they still hold)
    video: {
      title: '動画', what: '中身', size: '大きさ', fps: 'コマ数', hold: '場面で止まる時間',
      scenes: (n) => `場面(${n})を順に`, places: '見どころの 9 か所を順に',
      fpsN: (f) => `毎秒 ${f}`, holdS: (s) => `${s} 秒`,
      about: (s) => (s < 90 ? `約 ${Math.max(1, Math.round(s))} 秒` : s < 5400 ? `約 ${Math.round(s / 60)} 分` : `約 ${Math.floor(Math.round(s / 60) / 60)} 時間 ${Math.round(s / 60) % 60} 分`),
      plan: (p, time) => `${p.seconds} 秒、${p.frames} コマ(${p.w} × ${p.h}、毎秒 ${p.fps} コマ)。1 コマに ${p.spp} 枚を平均して描きます。約 ${Math.max(1, Math.round(p.bytes / 1e6))} MB。このコンピューターで${time}(見積もり。作りながら測ります)。`,
      why: (p) => ({
        noEncoder: 'このブラウザーでは動画を作れません(WebCodecs の H.264 のエンコーダーがありません)。コンピューターの Chrome か Edge、または Safari 16.4 以降で作れます。',
        noMotion: '動きを減らす設定(システムの設定)では動画を作れません。動画を形づくる飛行とフェードが、その設定では切られるためです。',
        lost: '描画が中断しているため、動画を作れません。',
        gpu: `この GPU は ${p.w} × ${p.h} の絵を描けません。小さい大きさを選んでください。`,
        codec: `このブラウザーは ${p.w} × ${p.h}・毎秒 ${p.fps} コマの H.264 を作れません。小さい大きさか、毎秒 30 コマを選んでください。`,
        long: `1 本の動画には長すぎます:${p.frames} コマ(7200 コマ、毎秒 30 コマで 4 分まで)。場面を減らすか、止まる時間を短くしてください。`,
        big: `メモリーに収まりません:約 ${(p.bytes / 1e9).toFixed(1)} GB(1.5 GB まで)。小さい大きさか、毎秒 30 コマにしてください。`,
        none: '動画にするものがありません。'
      }[p.why] || p.why),
      go: '動画を作る',
      note: 'スライド用の MP4 ファイル(H.264)。1 コマずつ今の画質で描くので、動画の長さより時間がかかります。場面ごとに止まり、動きはここと同じに動いてから止まります。ラベル、凡例、縮尺の帯、ロゴは、保存する画像と同じに入ります(「共有」の「画像の文字を大きく」も効きます)。',
      making: '動画を作っています', preparing: '最初のコマを準備しています…',
      progress: (i, n, left) => `${n} コマ中 ${i} コマ目${left ? `・残り${left}` : ''}`,
      writing: 'ファイルにまとめています…', cancelling: 'やめています…', cancel: 'やめる',
      front: 'このタブを前に出しておいてください。後ろに回すと、ブラウザーが描画を止めます(戻すと続きます)。',
      done: (name, mb) => `動画を保存しました:${name}(${mb} MB)。`,
      cancelled: '動画づくりをやめました。元の眺めに戻しました。',
      failed: (why) => `動画を作れませんでした(${why})。元の眺めに戻しました。`,
      lost: 'GPU のコンテキストが失われました',
      long: (n, max, min) => `1 本の動画には長すぎます:${n} コマ(${max} コマ、毎秒 30 コマで ${min} 分まで)`,
      big: (gb, max) => `メモリーに収まりません:約 ${gb} GB(${max} GB まで)`,
      timeout: '動画の処理が60秒以内に応答しませんでした',
      stuck: '最初のコマが 30 秒たっても整いませんでした', worker: 'モデルの計算が戻ってきませんでした', noPicture: '絵を読み出せませんでした'
    },
    // (kinds, shows: the two rows' names, how the model is cut and what colours its face; plain: the cut alone, no quantity on its
    // face; face: the cut turned to face the eye again; seeOf, seeReset: the see-through of the face's colours, its slider and its chip
    // back to the default)
    cut: { title: '切り口', kinds: '切り方', none: 'なし', half: '半分', quarter: '4 分の 1', T: '温度', rho: '密度', layers: '領域', ion: '電離源', plain: '塗らない',
      shows: '切り口の色', of: (q) => `切り口: ${q}`, face: '切り口をこちらへ向ける', seeOf: '切り口の色の透過(透けて奥が見える割合)', seeReset: '切り口の透過を既定に戻す',
      keyT: '温度(K)', keyRho: 'ガスの密度(1 au の赤道面に対する比)', keyLay: '領域(何が起きている所か)', keyIon: '電離源(最もよく効くもの)', decade: '細い線:電離度 100 倍ごと', deep: '届く深さの目安(遠紫外線\u00a00.03・X\u00a0線\u00a01・宇宙線\u00a096\u00a0g/cm²)',
      src: { fuv: '遠紫外線', x: 'X 線', cr: '宇宙線', slr: '短寿命核種(²⁶Al)', heat: '熱電離' },
      tau1: '星の光が届く深さ(τ* = 1)', snow: 'スノーライン(160 K)', peb: '小石(茶:岩、白:氷)', field: '磁力線',
      lay: { MRI: '乱流(熱電離)', DEAD: 'デッドゾーン', ACC: '降着層', BASE: '風の根元', WIND: '円盤風', WEAK: '弱い乱流', JET: 'ジェット',
        ENV: 'エンベロープ(落下が占める所)', MAG: '磁気圏', STREAM: '星へ落ちるガス' },
      note: '手前を切り取り、切り口を選んだ量の色で塗ります。切り口は円盤に固定されていて、ドラッグすると円盤ごと回ります。斜めから見る切り口は塗りません。' },
    time: { title: '時間', play: '再生', pause: '一時停止', speed: '速さ',
      note: '寄るほど、見ている半径の公転周期に合わせて時計が遅くなります。', rate: (n) => `今は ×1/${n}。`,
      reduced: '動きを減らす設定のため、時計を止めています。' },
    about: {
      title: 'Disk Lab について', help: '操作方法とモデルの説明',
      how: [
        ['回転・拡大', 'ドラッグで回転します。拡大・縮小にはスクロールか、2本指のピンチ操作を使います。'],
        ['近づく', '見たい場所をダブルクリックするか、2回タップします。'],
        ['知る', '絵の中の名前を押すと、それがよく見える場所へ移り、解説が開きます。ブラウザーの「戻る」で元の眺めに戻れます。'],
        ['色の意味', '「モデル」では円盤の内側を暖色、外側を寒色で描いています。温度分布を見るには「切り口」で「温度」を選びます。'],
        ['キー操作', '1〜9 で場所を選び、矢印で上下左右に動きます(Shift を押しながらで回転)。＋と−で拡大・縮小し、Esc で閉じます。']
      ],
      text: '森 昇志らの論文に基づき、若い星を囲む円盤の構造や温度、磁場、風、周囲のガスを数式で表した模型です。光の通り道をたどって描き、構造を見分けやすいように円盤を厚く、明暗の差を小さくしています。'
    },
    // (the record of updates, changelog.js: the header's button, long and on a phone short; the version line; the first Disk Lab's)
    news: { btn: '更新履歴', short: '履歴', title: '更新履歴', ver: (v, d) => `Disk Lab v${v}(${d})`, old: '1.14.3 までの履歴(前の版の Disk Lab)' },
    units: { au: 'au' }
  },
  en: {
    title: 'Disk Lab',
    tagline: 'a model of a planet-forming disk',
    lang: '日本語',
    dock: { places: 'Places', look: 'Look', show: 'Show', model: 'Model', cut: 'Cut', time: 'Time', talk: 'Talk', share: 'Share' },
    hint: 'Drag to rotate · Scroll to zoom · Click a name to read about it',
    touchHint: 'Drag to rotate · Pinch to zoom · Tap a name', controls: 'Disk controls',
    backToStar: 'Back to the star', riseOut: 'Rise out of the gas', close: 'Close',
    tour: { start: 'Take the tour', prev: 'Back', next: 'Next', end: 'End the tour', of: (i, n) => `${i} of ${n}` },
    caption: { asym: 'One-sided (Mori, Bai & Tomida 2025)', waves: 'Exaggerate the waves', noplanet: 'Remove the planet', back: 'Back to this view', backTo: (t) => `Back to “${t}”`, onward: 'Next: ', again: 'From the start: ' },
    story: {
      start: 'How planets form', end: 'End', again: 'Replay', since: (t) => `About ${t} from the start`, took: (t) => `About ${t} so far`, gone: (t) => `About ${t} after the gas`, aged: (t) => `Star’s age: about ${t}`, after: (t) => `About ${t} after the impact`, first: (t) => `About ${t} after the CAIs`,
      yr: (v) => { const r = (x) => +x.toPrecision(2); if (v < 0.95) { const d = v * 365.25; return d < 1 ? `${Math.max(1, Math.round(24 * d))} hours` : d < 60 ? `${Math.round(d)} days` : `${Math.round(12 * v)} months`; } return v >= 0.995e6 ? `${r(v / 1e6)} million years` : `${r(v).toLocaleString('en')} years`; },
      ladder: 'Size', rungs: [['Dust', '1 µm'], ['Pebbles', 'mm–cm'], ['Planetesimals', '1–100 km'], ['Protoplanets', '1000s of km'], ['Planets', '10⁴ km up']],
      source: 'Based on: ',
      sizes: '. Grains and bodies are drawn far larger, and orbits quicker, than they are.',
      short: { mercury: 'Me', venus: 'V', earth: 'E', mars: 'Ma', jupiter: 'J', saturn: 'S', uranus: 'U', neptune: 'N' },
      contents: 'Contents', chapters: ['The disk', 'From dust to planetesimals', 'Planets grow', 'Planetary systems take shape'],
      marks: { line: 'snow line', peak: 'pressure peak', belt: 'asteroid belt' },
      lens: { title: 'Close-up', larger: 'Enlarge the close-up', smaller: 'Shrink the close-up',
        birth: 'A cloud core, about 10,000 au across, collapses and flattens', matter: 'The disk’s mass as 100 beads: blue hydrogen, gold helium, one of dust', life: 'Stars of one age: their disks go, one by one',
        settle: 'Grains of about 1 µm stick where they touch', snow: 'An icy pebble (mm to cm) crosses the line: the ice turns to vapour, rock is left', drift: 'A rock about 1 m across in the headwind of the gas', trap: 'What a radio telescope would see (schematic). White: its sharpness',
        clump: 'A swarm of pebbles collapses into a planetesimal, here a pair in contact', oligarch: 'Gravity bends the paths of small bodies inward', pebble: 'Pebbles slowed by the gas spiral in (computed). Orange: caught', gas: 'A core and its envelope, then a gas giant',
        unstable: 'A piece of a spiral arm contracts into a giant', migrate: 'A “hot Jupiter”, which circles its star in a few days', impact: 'Two protoplanets collide, melt and merge', moon: 'A body the size of Mars strikes; the debris gathers into the Moon', scatter: 'An ice giant flings small icy bodies away', ages: 'The cut face of a meteorite: white CAIs, round chondrules', worlds: 'Sizes to scale: a Jupiter, a sub-Neptune, a super-Earth, the Earth' },
      stages: {
        birth: { title: 'A cloud collapses into a disk',
          text: 'A star is born when the dense core of a cold cloud of gas and dust, some 10,000 au across, collapses under its own weight. The cloud turns very slowly, and it turns faster as it shrinks, like a skater pulling in their arms. Once the gas moves as fast as an orbit requires, it can fall no farther, and it settles into a disk around the star. The lines are the paths of gas falling in this way. In the graph, the disk’s edge is where the two lines meet. (Magnetic fields slow the spin, so real disks can be smaller than this.)',
          src: 'Ulrich 1976' },
        matter: { title: 'The ingredients: gas and 1% dust',
          text: 'About 99% of the mass of a disk around a young star is hydrogen and helium gas. The remaining 1% or so is dust, and the Earth and the core of Jupiter both began as this dust. The lines laid over the disk are the orbits of the planets in our Solar System. The grey lines in the graph show the gas in twelve young disks observed at radio wavelengths (their dust was measured, and the gas taken to be 100 times as much). This model, in blue, lies within their range. Disks differ from one another by a factor of ten or more, and so, probably, do the planets they make.',
          src: 'Andrews et al. 2010' },
        life: { title: 'A disk lasts a few million years',
          text: 'The gas does not stay forever. Some falls onto the star, some leaves as a wind, and some is heated by the star’s ultraviolet light and X-rays and escapes. In groups of stars born together, the share that still have disks falls to 1/e (about 37%) in some 2.5 million years. A newer estimate, for light stars close to us, is that half of them keep their disks for 5 to 10 million years. Gas giants like Jupiter have to form within this time.',
          src: 'Mamajek 2009; Pfalzner et al. 2022' },
        settle: { title: 'Dust sticks together and sinks',
          text: (n, yr) => `Dust grains stick when they meet. The larger they grow, the less the turbulent gas can keep them up, and they sink to the middle of the disk. The inner disk goes first, because orbits are faster and dust is denser there. In this model, grains reach a centimetre in about ${yr(n.small1)} at 1 au and ${yr(n.small10)} at 10 au. That assumes they always stick. Real grains also bounce and shatter, so growth probably stalls at millimetres to centimetres.`,
          src: 'Birnstiel et al. 2012; Youdin & Lithwick 2007' },
        snow: { title: 'Past the snow line, more to build with',
          text: (n) => `Where water freezes, ice adds to the rock, and there is twice as much solid material in this model. Larger cores can grow there, which is the usual explanation of why giant planets like Jupiter are outside and rocky planets inside. Pebbles drifting inward (blue) lose their ice as they cross the line, and grains of rock (orange) remain. The line itself moves inward as the star dims and less gas flows in. Where magnetic fields drive the flow, it passes the Earth’s orbit after about 600,000 years; where turbulence heats the disk, after about 10 million. How the Earth then stayed so dry is an open question. (In this model’s disk the line is at about ${n.snow} au.)`,
          src: 'Mori et al. 2021' },
        drift: { title: 'The metre barrier: falling into the star',
          text: (n, yr) => `Pressure helps to hold the gas up, so it orbits slightly slower than solid bodies do. Solids feel a headwind (about ${Math.round(n.wind)} m/s at 5 au), lose speed and spiral into the star. Rocks about a metre across (orange) fall fastest: from 5 au they last only about ${yr(n.fall)}. Fine dust is carried along by the gas, and bodies of 10 km (white) are too heavy for the wind to matter. How do solids get past this size before they fall in? It is a long-standing puzzle. (They really go around about ${Math.round(n.turns / 10) * 10} times on the way in, far more than drawn here.)`,
          src: 'Weidenschilling 1977; Johansen et al. 2014' },
        trap: { title: 'A pressure peak holds the pebbles',
          text: 'Pebbles drift toward higher gas pressure. Pressure usually rises toward the star, so they fall in. But when a planet opens a gap, a peak of pressure forms at the gap’s outer edge, and pebbles gather and stay there. The bright rings that the ALMA telescope has found in many young disks are thought to be dust collected in this way (the close-up is a sketch of this disk seen in radio waves). There are other explanations, and a ring does not prove that a planet is there. Rings full of pebbles are also likely birthplaces of planetesimals, which come next.',
          src: 'Whipple 1972; Pinilla et al. 2012; Andrews et al. 2018' },
        clump: { title: 'Pebbles gather into planetesimals',
          text: 'The leading answer is that swarms of pebbles collapse all at once. Where pebbles are dense they drag the gas along, which weakens the headwind. Pebbles coming in from behind catch up, and the crowd grows denser still (the streaming instability). When a dense filament collapses under its own gravity, planetesimals about 100 km across form directly, skipping the metre stage. Other routes, such as fluffy dust that keeps sticking, are also being studied, and the question is still open. (The motion here is schematic.)',
          src: 'Youdin & Goodman 2005; Johansen et al. 2014' },
        oligarch: { title: 'The winners become protoplanets',
          text: (n, yr) => `The heavier a planetesimal is, the more strongly it pulls in its neighbours and the faster it grows (runaway growth). The winners space themselves out (oligarchic growth) and stop once they have eaten everything within reach. At 1 au that is about ${n.iso1.toFixed(1)} Earth masses after ${yr(n.time1)}. At 5 au it is about ${Math.round(n.iso5)} Earth masses, but only after ${yr(n.time5)}, when the disk’s gas is already gone (it lasts a few million years). A promising way to build the outer cores in time comes next: feeding on pebbles.`,
          src: 'Kokubo & Ida 2012' },
        pebble: { title: 'Feeding on pebbles speeds growth',
          text: (n, yr) => `When pebbles pass a protoplanet, the gas slows them and they spiral in. The protoplanet can sweep them up from a far wider region than it can planetesimals, which hardly feel the gas, so it grows faster. With pebbles streaming in at one ten-thousandth of an Earth mass a year, a protoplanet at 5.2 au would reach about ${Math.round(n.hold)} Earth masses in ${yr(n.quick)}: much sooner than on planetesimals alone, and before the gas is gone. At that mass it raises a pressure peak in the gas around it, which stops the pebbles. Its growth pauses, and pebbles no longer reach the planets inside its orbit.`,
          src: 'Lambrechts & Johansen 2012; Lambrechts et al. 2014; Drążkowska et al. 2023' },
        gas: { title: 'A core gathers gas to make a Jupiter',
          text: 'When a solid core reaches about ten Earth masses, the gas around it can no longer hold itself up. It contracts, and more gas pours in. Most of Jupiter, 318 Earth masses in all, is this gas. A planet this heavy pushes the disk’s gas aside and opens a gap along its orbit. Around the young star PDS 70, planets have been seen gathering gas inside such a gap. Jupiter’s large moons are thought to have formed in the disk that surrounded it then. The cores of Uranus and Neptune probably grew too slowly to gather much gas. The graph shows how fast cores of different masses grow: a race against the loss of the gas.',
          src: 'Kokubo & Ida 2012; Mamajek 2009; Haffert et al. 2019' },
        unstable: { title: 'Another way: the disk breaks up',
          text: (n) => `Gas giants may also form in another way. In a very heavy disk, the pull of the gas on itself beats its pressure and its rotation, and spiral arms appear. If an arm cools quickly, it breaks into clumps, and a clump can become a planet in a short time, without a core. A number called Q tells when: below about 1. In this model Q is above 5, so it does not happen; in a disk ${n.many} times as heavy, Q would drop below 1. This may happen far from the star in young, massive disks. But giant planets are more common around stars rich in heavy elements, so growth from a core is thought to suit most of them better. (The arms and clumps here are schematic.)`,
          src: 'Toomre 1964; Fischer & Valenti 2005; Kratter & Lodato 2016' },
        migrate: { title: 'Planets move',
          text: (n, yr) => `A planet raises spiral waves in the gas, and the pull of those waves changes its orbit, usually inward. By this calculation a core of ten Earth masses would reach the star in about ${yr(n.core)}. Opening a gap weakens the pull but does not stop the planet. “Hot Jupiters”, which circle very close to their stars, may have moved in from farther out. Planets that move together can lock into simple ratios of their periods, such as 3:2 (resonance). If the calculation were the whole story, many planets would be lost. Where and how they stop is still not known.`,
          src: 'Tanaka et al. 2002; Kanagawa et al. 2018' },
        impact: { title: 'Giant impacts finish the rocky planets',
          text: 'After a few million years the gas is gone, and with it the force that kept the protoplanets’ orbits round. The orbits slowly stretch until they cross. Protoplanets collide and merge, and in some tens of millions to a hundred million years a few rocky planets are left. The Earth is thought to have gone through several such impacts. (The order of the collisions here is schematic, not computed.)',
          src: 'Kokubo & Ida 2012' },
        moon: { title: 'The last great impact makes the Moon',
          text: 'A body about the size of Mars struck the young Earth at an angle. Molten rock and vapour flew off and formed a disk around the Earth. Beyond about three Earth radii, debris can gather without being torn apart by the Earth’s gravity, so the Moon formed just outside that distance and has slowly moved away since. In one calculation, 40% of the Moon’s mass comes together within months and the rest in about 100 years. The clues include the Moon’s very small iron core and its oxygen isotopes, which closely match the Earth’s. Some researchers favour a more violent impact, or several smaller ones.',
          src: 'Canup & Asphaug 2001; Canup et al. 2021' },
        scatter: { title: 'The giant planets rearrange themselves',
          text: 'When the gas was gone, the four giant planets are thought to have been packed more closely than today, with many small icy bodies left outside them. Each time a planet flings one of these away, its own orbit shifts a little. Neptune moved outward, and Jupiter slightly inward. At some point the planets probably pulled strongly on one another and their orbits were shaken (the Nice model). What is left of the icy bodies is the Kuiper belt, where Pluto is. All this probably happened within some tens of millions of years after the gas went. (The motion is schematic and leaves out the violent phase.)',
          src: 'Nesvorný 2018' },
        ages: { title: 'Meteorites tell the dates',
          text: 'Most meteorites are pieces of asteroids, and they keep material that never became part of a planet. The close-up is the cut face of one (schematic). The white grains (CAIs) are the oldest solids known. They formed 4567.3 million years ago, which is taken as the beginning of the Solar System. The round grains (chondrules) are droplets of melted dust, made over the next 3 million years or so. Iron meteorites show that planetesimals formed within a few hundred thousand years and melted inside, so that their iron sank. Mars reached about half its present size in some 2 million years, and the impact that made the Moon came 50 to 150 million years after the start. (That Jupiter’s core formed within a million years is inferred from two families of meteorites that stopped mixing early on.)',
          src: 'Connelly et al. 2012; Kruijer et al. 2014, 2017; Dauphas & Pourmand 2011' },
        worlds: { title: 'No two systems are alike',
          text: (n) => `Many planets are known around other stars. Some are Jupiters very close to their stars (hot Jupiters). Many are larger than the Earth and smaller than Neptune, a kind that our Solar System lacks. Others are heavy planets far beyond the distance of Jupiter. The picture shows Kepler-11, with six planets inside the orbit of Venus. The dots in the graph are over ${(Math.floor(n.worlds / 100) * 100).toLocaleString('en')} planets whose mass has been measured. There are few near the Earth partly because light or distant planets are hard to find. Researchers are trying to explain this variety by differences in the disk’s mass and lifetime, and by snow lines, migration and impacts.`,
          src: 'NASA Exoplanet Archive (26 December 2026); Lissauer et al. 2013' }
      },
      plots: {
        birth: { title: 'Where the fall stops', orbit: 'Distance from the star (au)', speed: 'Speed (km/s)', spin: 'the gas', orbital: 'an orbit', edge: 'disk’s edge' },
        matter: { title: 'How much material', orbit: 'Orbit (au)', column: 'Surface density (g/cm²)', gas: 'Gas', solid: 'Solids', seen: 'Grey: 12 observed disks' },
        life: { title: 'Stars that still have disks', age: 'Age (million years)', share: 'Share (%)', near: 'light stars nearby: half' },
        settle: { title: 'Size of the grains', year: 'Time (years)', size: 'Size' },
        snow: { title: 'The snow line moves inward', age: 'Age (years)', orbitY: 'Snow line (au)', turbulent: 'heated by turbulence', magnetic: 'driven by magnetic fields', earth: 'Earth’s orbit' },
        drift: { title: 'Time to fall into the star', size: 'Size', fall: 'Fall time from 5 au (years)', life: 'Life of the gas', dust: 'Dust', metre: '1 m', big: '10 km' },
        trap: { title: 'Pressure of the gas', orbit: 'Orbit (au)', press: 'Pressure (1 at 5 au)', planet: 'planet', peak: 'pebbles gather' },
        clump: { title: 'Leaping over the metre barrier', size: 'Size', fall: 'Fall time from 5 au (years)', life: 'Life of the gas', pebble: 'Pebbles', planetesimal: 'Planetesimals' },
        oligarch: { title: 'Mass of the protoplanets', orbit: 'Orbit (au)', mass: 'Mass (Earth = 1)', core: 'Can gather gas' },
        pebble: { title: 'Growth of a core at 5.2 au', year: 'Time (years)', mass: 'Mass (Earth = 1)', pebbles: 'pebbles', planetesimals: 'planetesimals', hold: 'pebbles stop', life: 'gas goes' },
        gas: { title: 'How fast gas is gathered', myr: 'Time since the core formed (Myr)', mass: 'Mass (Earth = 1)', late: 'Gas is going', jupiter: 'Jupiter', cores: ['Core 20', 'Core 10', 'Core 5'] },
        unstable: { title: 'Does the disk break up?', orbit: 'Orbit (au)', q: 'Q', model: 'this model', heavy: (k) => `${k} times as heavy`, breaks: 'breaks up' },
        migrate: { title: 'Time to reach the star', mass: 'Planet’s mass (Earth = 1)', move: 'Migration time from 5.2 au (years)', life: 'Life of the gas', coreAt: 'Jupiter’s core', jupiter: 'Jupiter', nogap: 'Without a gap' },
        impact: { title: 'History of the impacts (schematic)', year: 'Time since the gas went (years)', orbitY: 'Orbit (au)' },
        moon: { title: 'Growth of the Moon', time: 'Time since the impact', mass: 'Share of its mass (%)', at: ['1 d', '1 mo', '1 yr', '100 yr'] },
        scatter: { title: 'The giants’ orbits (schematic)', year: 'Time since the gas went (years)', orbitY: 'Orbit (au)' },
        ages: { title: 'What formed when', myr: 'Time since the first solids (Myr)', cai: 'CAIs (the first solids)', iron: 'Parent bodies of irons', jupiter: 'Jupiter’s core (inferred)', chondrule: 'Chondrules', mars: 'Half of Mars', moon: 'The Moon’s impact' },
        worlds: { title: 'Known planets of other stars', orbit: 'Orbit (au)', mass: 'Mass (Earth = 1)', transit: 'transit', wobble: 'star’s wobble', other: 'other' }
      }
    },
    still: {
      label: 'Still image',
      nogl: 'WebGL 2 is unavailable in this browser, so Disk Lab shows still images.',
      software: 'This device would draw the live model too slowly, so Disk Lab shows still images.',
      failed: 'The live model could not start, so Disk Lab shows still images.',
      forced: 'Disk Lab shows still images here.'
    },
    opening: {
      label: 'Opening: from the Earth to a newborn star',
      skip: 'Skip',
      replay: 'Watch the opening',
      sun: 'The Sun', mercury: 'Mercury', venus: 'Venus', earth: 'The Earth', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune',
      stages: {
        earth: { title: 'The Earth', text: 'About 12,700 km across' },
        solar: { title: 'The Solar System', text: '1 au is the Earth’s distance from the Sun; Neptune orbits at 30 au' },
        near: { title: 'The Sun’s neighbours', text: 'The nearest star is a little over 4 light-years away' },
        galaxy: { title: 'The Milky Way', text: 'About 100,000 light-years across; the Sun lies some 27,000 light-years from its centre' },
        cloud: { title: 'A cloud where stars are born', text: 'The Taurus molecular cloud, about 450 light-years away' },
        star: { title: 'A newborn star', text: 'Its disk of gas and dust, wrapped in infalling gas. From here on, Disk Lab’s model' }
      },
      scale: (v, unit) => `${v.toLocaleString('en-US')} ${unit === 'ly' ? (v === 1 ? 'light-year' : 'light-years') : unit}`
    },
    places: {
      whole: { short: 'Whole disk', title: 'The whole disk',
        still: (n) => `A disk of gas and dust, about ${n.rOut} au in radius, orbits a young star. Planets form in disks like this. Starlight warms the flared surface, while the midplane stays cold. The lines trace the magnetic field, and the faint glow above is a disk wind. A Jupiter-mass planet at 10 au opens the dark gap, and pebbles trapped just outside it form the bright ring.`,
        text: (n) => `A disk of gas and dust, about ${n.rOut} au in radius, orbits a young star. Planets form in disks like this. Starlight warms the flared surface, while the midplane stays cold. The lines trace the magnetic field, and the faint glow above is a disk wind. At first, a Jupiter-mass planet at 10 au opens the dark gap, and pebbles trapped just outside it form the bright ring. The play button under Time starts the clock.` },
      wind: { short: 'Field & wind', title: 'Field and wind',
        text: 'Magnetic field lines threading the disk are wound up by its rotation and open outward. Gas accelerates along them and streams off both faces as a wind. When the field aligns with the rotation, the wind blows stronger on one side. From this nearly edge-on view, the dense layers in front (the dark band) hide the star and inner disk. Above and below it, both faces of the disk scatter the starlight in pale blue. The narrow light along the axis is the jet, launched fast from close to the star.' },
      snow: { short: 'Snow line', title: 'The snow line',
        text: (n) => `The snow line lies near ${n.snow} au. Beyond it, pebbles at the midplane are coated in ice, and a slight pile-up just outside the boundary makes the bright ring. Closer in, the ice sublimates into vapour, leaving bare grains of rock.` },
      planet: { short: 'Planet', title: 'The planet',
        text: 'This Jupiter-mass planet pushes gas aside to open a gap (the dark channel) and keeps a small disk of its own, hotter and brighter toward the planet. The bright band behind it on the left is the ring of pebbles trapped just outside the gap. On the right is the inner disk, closer to the star.' },
      mm: { short: 'Millimetre', title: 'In millimetre light',
        text: 'At the millimetre wavelengths ALMA observes, pebbles at the midplane glow. The planet’s gap appears as a dark lane, while pebbles trapped just outside it form a bright ring.' },
      heat: { short: 'Heat', title: 'Heat inside the disk',
        text: (n) => `The disk’s near half is sliced away through the star, its cross-section coloured by temperature. Above the white line (τ* = 1), starlight heats the dust, while the interior below stays cool. Only inside about ${n.rTI} au does heat from accretion make the midplane the hottest part.` },
      deadzone: { short: 'Dead zone', title: 'The dead zone',
        text: 'Cutting away the near right quarter reveals the disk’s interior, coloured by what happens in each region. In the navy dead zone, the magnetic field cannot grip the gas, and no turbulence develops. Accretion flows through a thin amber layer just above, where the field lines bend. Above that, the wind is launched.' },
      star: { short: 'The star', title: 'Next to the star',
        text: 'The pale blue loops are the star’s magnetic field lines. The field holds the disk back at 0.05 au. From there, gas follows the lines onto the star in arching pink curtains, falling at about 400 km/s.' },
      afar: { short: 'Afar', title: 'From afar',
        text: 'From far away, the remains of the parent cloud (the envelope) appear around the disk. The gas rotates as it falls onto the disk, and starlight illuminates the walls of a cavity along the axis.' }
    },
    view: {
      title: 'View angle', angles: ['Face-on', 'Oblique', 'Edge-on'], roll: 'Roll', rollOf: 'Roll of the view about the line of sight', rollReset: 'Roll back to 0°', rollVal: (d) => `${d}°`,
      aim: 'Centre', aimLeft: 'Move the point looked at left', aimUp: 'Move the point looked at up', aimDown: 'Move the point looked at down',
      aimRight: 'Move the point looked at right', aimReset: 'Point looked at back to the star'
    },
    looks: {
      model: { label: 'Model', note: 'Tiny grains scatter starlight. Warm colours mark the inner disk and cool colours the outer disk. Open Cut to see the temperature.' },
      ion: { label: 'Ionization', note: 'Each place takes the colour of what ionizes its gas the most. The star’s far ultraviolet and X-rays come in through the surface and cosmic rays from outside; deep inside, short-lived radionuclides (²⁶Al above all) are left. The hot inner disk is ionized by its heat alone. Which source gets where follows from the columns of the model’s own gas (in a planet’s gap the X-rays go deeper). The brightness is the electron fraction, the electrons for each molecule of the gas, and the thin lines on the cut mark each factor of 100 in it: from the density and the temperature of each place, where as many electrons are set free as the ions and the small grains take up. Without a cut the layers lie over one another, those with the least gas above them first: the far ultraviolet’s and the X-rays’ colours on the surface, and from the side the layers inside. The short streaks from all directions are cosmic rays, the wavy arrows from the star far ultraviolet and X-rays, and the smaller ones that spread into the disk from where these arrive their light scattered by gas and dust (it is mostly by scattering that X-rays ionize the deeper layers). The thin broken lines are about how deep each reaches, from the top the far ultraviolet, the X-rays and the cosmic rays: under some 0.03, 1 and 96 g/cm² of gas. About there the X-rays straight from the star are used up, and only their scattered light goes on down, ever weaker; of the cosmic rays about 85% are gone. These are no sharp borders: they weaken little by little around them. The small sparks are decays of ²⁶Al; the seething red inside is the hot gas, and the short streaks that leave its flashes are electrons knocked off atoms by the heat (its light and dark patches are not a computed quantity). Streaks and arrows fade as the gas stops them (their number and speed are for the eye). Assumed: X-rays of 10³⁰ erg/s at 3 keV, cosmic rays at 10⁻¹⁷ /s, ²⁶Al at 7.6 × 10⁻¹⁹ /s, far ultraviolet down to 0.03 g/cm² with an electron fraction of 3 × 10⁻⁵ there, and grains of 0.1 µm with a ten-thousandth of the gas’s mass (Bai & Goodman 2009; Okuzumi 2009; Umebayashi & Nakano 2009; Perez-Becker & Chiang 2011; Mori et al. 2019). Not considered: cosmic rays kept out by the star’s wind, and scattered far ultraviolet (Lyα above all) reaching deeper.' },
      optical: { label: 'Visible', note: 'Visible and near-infrared light: starlight scattered by the surface and the wind.' },
      mir: { label: 'Mid-IR', note: 'Mid-infrared: the warm surface glows, brightest close in.' },
      mm: { label: 'Millimetre', note: 'Millimetre: the thermal glow of the pebbles at the midplane.' },
      co: { label: 'Gas line', note: 'An emission line of the gas: its Doppler shift shows how the gas moves.' }
    },
    beam: {
      label: 'Blur to the telescope’s resolution',
      note: (tel, band, arcsec, au) => `When on, the picture is blurred to the resolution of ${tel} at ${band}, ${arcsec}″: ${au} au at the distance of Taurus, 140 pc. Anything finer cannot be told apart.`,
      wide: 'This view spans less than two such widths, so everything in it blurs into one.',
      out: 'See it from farther out',
      mark: 'Beam'
    },
    co: {
      maps: 'Line map',
      modes: { chan: 'Channel', m1: 'Velocity', m0: 'Intensity' },
      notes: {
        chan: 'Only gas moving near this line-of-sight velocity shines.',
        m1: 'Mean line-of-sight velocity (moment 1): red recedes, blue approaches.',
        m0: 'The line’s strength summed over velocity (moment 0).'
      },
      keys: { chan: 'Line brightness temperature\u00a0(K)', m1: 'Mean line-of-sight velocity (km/s, red\u00a0receding)', m0: 'Line integrated intensity (K\u00a0km/s)' },
      auto: 'range: auto', fixed: 'range: fixed',
      velocity: 'Velocity',
      none: 'Hardly any gas in this view moves at this velocity.',
      seek: (v) => `Look at ${v}`
    },
    show: {
      title: 'Show',
      gas: 'Gas + fine dust', wind: 'Wind', jet: 'Jet', env: 'Envelope', field: 'Field lines', marks: 'Sources in motion',
      labels: 'Labels', stars: 'Star field', rail: 'Scale', mark: 'Corner logo',
      pebbles: 'Pebbles', pal: (name) => `${name}: colour and see-through`, palOp: (name) => `${name}: see-through`,
      col: 'Colour', rock: 'Rock', ice: 'Ice', colPart: (name, part) => `${name} (${part.toLowerCase()})`, colOf: (name) => `Colour of the ${name.toLowerCase()} in the model look`, colReset: (name) => `${name}: back to the default colour`, def: 'Default',
      opac: 'See-through', opacOf: (name, k) => `See-through of the ${name.toLowerCase()} (${k === 'jet' ? 'how much dimmer it shines' : k === 'field' ? 'how much fainter the lines are drawn' : 'how far it fades away'})`,
      opacReset: (name) => `${name}: back to no see-through`, opacVal: (p) => `${p} %`,
      opacJet: 'The jet only shines, so its see-through lowers its brightness.',
      windGain: 'Brightness', windGainOf: 'Brightness of the wind in the model look', windGainReset: 'Wind: back to the default brightness',
      starsN: 'Number of stars', starsOf: 'Number of the background’s stars (times the default)', starsReset: 'Stars: back to the default number',
      off: {
        optical: 'In visible light the field lines are not drawn (of the gas, only the surface that scatters the starlight shows); their switch acts in the model look.',
        mir: 'In the mid-infrared the wind, the jet, the envelope and the field lines are not drawn (of the gas, only the warmed surface shows); these switches act in the model look.',
        mm: 'In millimetre light the gas, the wind, the jet, the envelope, the field lines and the star field are not drawn; these switches act in the model look.',
        co: 'In the gas line the jet, the field lines and the star field are not drawn; these switches act in the model look. The gas, wind and envelope switches choose the gas that shines in the line.'
      }
    },
    quality: {
      title: 'Quality',
      levels: { low: 'Low', mid: 'Medium', high: 'High', max: 'Max' },
      note: 'Resolution and frames averaged once the view rests (while it moves, resolution adapts on its own). Holds for saved images too, and is kept on this device.'
    },
    model: {
      title: 'Model', planets: 'Planets', planet: (i) => `Planet ${i}`, orbit: 'Orbit', mass: 'Mass',
      orbitOf: (i) => `Planet ${i}: orbital radius`, massOf: (i) => `Planet ${i}: mass`, remove: (i) => `Remove planet ${i}`,
      limit: 'Limited by nearby orbit', massValue: (n, j) => `${n} ${j ? 'Jupiter' : 'Earth'} ${+n === 1 ? 'mass' : 'masses'}`,
      place: 'Place a planet', stopPlacing: 'Cancel', placing: 'Select a point on the planet’s orbit.',
      placed: (a) => `A planet placed at ${a} au.`,
      orbitRange: 'Choose a radius between 0.05 and 20 au.', noOrbit: 'Tilt the view to see the disk surface, then select an orbit.',
      noRoom: 'Too close to another planet. Choose a different orbit.',
      full: 'Four planets at most.', none: 'No planets.', busy: 'Working it out…',
      failed: 'Could not update the view. Change a setting or try saving again.',
      note: 'Orbits of 0.05 to 20 au (the inner end is where the star\u2019s magnetic field cuts off the disk); masses of 10 Earths to 3 Jupiters (heavier planets open deeper, wider gaps, and those above the pebble isolation mass ring their gaps with pebbles). Neighbours are kept at least four mutual Hill radii apart (closer orbits are unstable).'
    },
    physics: {
      tab: 'Physics',
      note: 'Change a physical value and the temperature, the ionization and the wind follow by the model\u2019s equations. The defaults are the values from the papers it follows. What you change goes into links.',
      groups: { star: 'The star', disk: 'The disk', heat: 'Accretion and heat', wind: 'The wind', planets: 'Planets' },
      names: { lum: 'Luminosity L_*', rOut: 'Disk radius R_out', mdot: 'Accretion rate Ṁ (ionization boundary)', alphaIn: 'Turbulence α (the thermally ionized inner disk)', tTI: 'Thermal ionization temperature',
        lamTI: 'Lever arm λ (ionization boundary)', lamOut: 'Lever arm λ (disk edge)', chic: 'Wind base height χ_c', alphaGap: 'Gap viscosity α' },
      windNote: 'Per unit mass, the wind carries λ times the angular momentum of the gas at its base. A smaller λ requires more gas to escape for the same accretion rate. The model interpolates between the two values of λ.',
      baseNote: 'The density stays constant up to a height of χ_c times the launch radius. Lowering χ_c makes the base denser at the same mass loss rate.',
      asym: 'Unequal winds above and below the disk',
      def: 'Default', reset: (name) => `${name}: back to the default`, resetAll: 'All back to the defaults',
      heat: (d) => `Thermally ionized (above ${d.tTI} K) out to ${d.rTI} au; snow line ${d.snow} au; the midplane at 1 au ${d.t1} K. The dead zone\u2019s and the outer disk\u2019s α keep their ratios to the inner disk\u2019s.`,
      wind: (d) => `As the wind removes gas, the accretion rate falls inward.\nDisk edge (${d.rOut} au)   ${d.out} M☉/yr\nIonization boundary (${d.rTI} au)   ${d.mdot} M☉/yr\nOnto the star   ${d.star} M☉/yr`,
      planets: 'The planets\u2019 number, orbits and masses are under the Planets tab.'
    },
    talk: {
      title: 'Talk', moveTitle: 'Moves',
      moves: { orbit: 'Orbit once', rise: 'Edge-on to face-on', powers: 'From afar to the star', planet: 'Approach the planet', timelapse: 'Speed up time', looks: 'Each look in turn' },
      pace: { label: 'Pace of the moves', slow: 'Slow', normal: 'Normal', fast: 'Quick' },
      scenesTitle: 'Scenes', add: 'Add this view',
      none: 'Set a view and press “Add this view”: your scenes line up here (with the look, the cut, what is shown, and the planets and physical values).',
      viewN: (n) => `View ${n}`,
      nameOf: (n) => `Name of scene ${n}`, up: (n) => `Move scene ${n} up`, down: (n) => `Move scene ${n} down`, remove: (n) => `Remove scene ${n}`,
      go: 'Go', goTo: (n) => `Go to scene ${n}`,
      play: 'Play', stop: 'Stop', clear: 'Remove all', clearAgain: 'Press again to remove all', restore: 'Bring back the earlier list',
      copyLink: 'Copy a link to the scenes', linkCopied: 'A link to these scenes is copied.',
      save: 'Save as a file', open: 'Open a file', loaded: (n) => (n === 1 ? 'One scene opened.' : `${n} scenes opened.`), loadFailed: 'This file is not a list of scenes from Disk Lab.',
      present: 'Present',
      presentNote: 'The picture alone, full screen. → (a clicker’s “next”) for the next scene, ← for the one before, B for a black screen, Q for the QR code, Esc to end. With no scenes, the nine highlights in turn.',
      full: (n) => `${n} scenes at most.`,
      linkFailed: 'The scenes in this link could not be read.',
      fromLink: (n) => (n === 1 ? 'One scene opened from the link (under Talk).' : `${n} scenes opened from the link (under Talk).`),
      restoreFailed: 'Could not save the restored scenes. The original list is still available.',
      restoreCleared: 'Restore removed scenes', backupFailed: 'Could not back up the current scenes. Your list is unchanged.',
      restored: 'Your earlier scenes are back.',
      oldFound: (n) => (n === 1 ? 'This device has one scene made in the earlier Disk Lab.' : `This device has ${n} scenes made in the earlier Disk Lab.`), oldTake: (n) => (n === 1 ? 'Bring it in' : 'Bring them in'),
      keepFailed: 'The scenes could not be saved on this device (they stay until this tab is closed).',
      presentHint: '→ for the next scene · Esc to end',
      last: 'This is the last scene.'
    },
    scale: { title: 'Scale', span: 'Distance from the centre to the top of the view', star: 'Star', mag: 'Magnetosphere', rim: 'Dust rim', mri: 'Turbulent zone', snow: 'Snow line', planet: 'Planet', disk: 'Disk', env: 'Envelope' },
    labels: { star: 'star', planet: 'planet', gap: 'gap', ring: 'pebble ring', snow: 'snow line', ice: 'snow line (160 K)', wind: 'wind', jet: 'jet', env: 'envelope', rim: 'dust rim', disk: 'disk', cavity: 'cavity', acc: 'infalling gas', edge: 'inner edge of the disk', dead: 'dead zone', fuv: 'far ultraviolet', x: 'X-rays', cr: 'cosmic rays', slr: 'radionuclides', heat: 'heat' },
    share: {
      title: 'Share', link: 'Copy link', copied: 'Copied', image: 'Save image', saving: 'Finishing the picture…',
      savingAt: (p) => `Finishing the picture… ${p} %`, saved: 'Image ready.', again: 'Retry download', failed: 'Could not create the image. Please try again.',
      blocked: 'Could not copy.', manual: 'Clipboard access failed. Copy the selected text below.',
      note: 'The link holds this view and its settings.',
      large: 'Larger lettering in the image',
      letters: 'The image carries the labels, the key and a scale bar too (with Larger lettering, at about 2 % of its shorter side; unchanged on a small screen).'
    },
    lost: { lost: 'Drawing was interrupted; drawing it again…', failed: 'Drawing could not resume. Reload the page: the view comes back as it is.', reload: 'Reload' },
    qr: {
      button: 'QR code', label: 'QR code of the link', close: 'Close the QR code',
      view: 'Scan it with a phone’s camera to open this view.',
      scenes: (n) => (n === 1 ? 'Scan it with a phone’s camera to open this scene.' : `Scan it with a phone’s camera to open these ${n} scenes.`),
      tooLong: (place) => `The link is too long for a code that phones can read from afar, so this code opens “${place}” only (not the scenes or the view).`,
      failed: 'The QR code could not be made.'
    },
    cite: {
      title: 'Citation', lead: 'Free to use in research, talks, teaching and materials; no credit required. If you cite it, this line will do.',
      copy: 'Copy the citation', copied: 'Citation copied.'
    },
    video: {
      title: 'Video', what: 'Of', size: 'Size', fps: 'Frames', hold: 'Hold at each scene',
      scenes: (n) => `The scenes (${n}) in turn`, places: 'The nine highlights in turn',
      fpsN: (f) => `${f} a second`, holdS: (s) => `${s} s`,
      about: (s) => (s < 90 ? `about ${Math.max(1, Math.round(s))} s` : s < 5400 ? `about ${Math.round(s / 60)} min` : `about ${Math.floor(Math.round(s / 60) / 60)} h ${Math.round(s / 60) % 60} min`),
      plan: (p, time) => `${p.seconds} s, ${p.frames} frames of ${p.w} × ${p.h} at ${p.fps} a second, each averaging ${p.spp} pictures; about ${Math.max(1, Math.round(p.bytes / 1e6))} MB. ${time[0].toUpperCase() + time.slice(1)} on this computer (estimated; measured as it goes).`,
      why: (p) => ({
        noEncoder: 'This browser cannot make videos (it has no H.264 encoder through WebCodecs). Chrome or Edge, or Safari 16.4 or later, on a computer can.',
        noMotion: 'Not with reduced motion (the system’s setting): the flights and fades a video is made of are cut there.',
        lost: 'Drawing is interrupted, so no video can be made now.',
        gpu: `This GPU cannot draw a picture of ${p.w} × ${p.h}: choose a smaller size.`,
        codec: `This browser cannot encode ${p.w} × ${p.h} at ${p.fps} frames a second in H.264: choose a smaller size, or 30.`,
        long: `Too long for one video: ${p.frames} frames, at most 7200 (4 minutes at 30 a second). Fewer scenes, or shorter holds.`,
        big: `Too large to keep in memory: about ${(p.bytes / 1e9).toFixed(1)} GB, at most 1.5 GB. A smaller size, or 30 frames a second.`,
        none: 'There is nothing to make a video of.'
      }[p.why] || p.why),
      go: 'Make the video',
      note: 'An MP4 file (H.264) for slides. Each frame is drawn at the quality now, so it takes longer than the video lasts. It holds at each scene; a move runs as it does here, then holds. The labels, the key, the scale bar and the mark are in it as in a saved image (Larger lettering, under Share, holds here too).',
      making: 'Making the video', preparing: 'Preparing the first frame…',
      progress: (i, n, left) => `Frame ${i} of ${n}${left ? ` · ${left} left` : ''}`,
      writing: 'Writing the file…', cancelling: 'Cancelling…', cancel: 'Cancel',
      front: 'Keep this tab in front: in the background the browser stops drawing it (it goes on when the tab is back).',
      done: (name, mb) => `The video is saved: ${name} (${mb} MB).`,
      cancelled: 'The video was cancelled; the view is as it was.',
      failed: (why) => `The video could not be made (${why}); the view is as it was.`,
      lost: 'the GPU’s context was lost',
      long: (n, max, min) => `too long for one video: ${n} frames, at most ${max} (${min} minutes at 30 a second)`,
      big: (gb, max) => `too large to keep in memory: about ${gb} GB, at most ${max} GB`,
      timeout: 'no response for 60 seconds during export',
      stuck: 'the first frame did not settle in 30 s', worker: 'the model\u2019s computation did not come back', noPicture: 'the picture could not be read'
    },
    cut: { title: 'Cut', kinds: 'Cut', none: 'None', half: 'Half', quarter: 'Quarter', T: 'Temperature', rho: 'Density', layers: 'Regions', ion: 'Ionization', plain: 'No colour',
      shows: 'Face colour', of: (q) => `Cut: ${q.toLowerCase()}`, face: 'Turn the cut to face me', seeOf: 'See-through of the cut face’s colours (how much of what lies behind shows)', seeReset: 'Cut face: back to the default see-through',
      keyT: 'Temperature (K)', keyRho: 'Gas density (relative to the midplane at 1 au)', keyLay: 'Regions (what happens there)', keyIon: 'Ionization (the strongest source)', decade: 'Thin lines: electron fraction, every factor of 100', deep: 'Depths reached (UV\u00a00.03, X-rays\u00a01, cosmic\u00a0rays\u00a096\u00a0g/cm²)',
      src: { fuv: 'far ultraviolet', x: 'X-rays', cr: 'cosmic rays', slr: 'radionuclides (²⁶Al)', heat: 'heat' },
      tau1: 'Starlight’s depth (τ* = 1)', snow: 'Snow line (160 K)', peb: 'Pebbles (brown: rock, white: ice)', field: 'Field lines',
      lay: { MRI: 'turbulence (thermally ionized)', DEAD: 'dead zone', ACC: 'accretion layer', BASE: 'wind base', WIND: 'disk wind', WEAK: 'weak turbulence',
        JET: 'jet', ENV: 'envelope (where the infall holds)', MAG: 'magnetosphere', STREAM: 'infall onto the star' },
      note: 'The near part is cut away and the cut face coloured by the quantity chosen. The cut is fixed in the disk: drag to turn the disk with it. A face seen at a slant is left unpainted.' },
    time: { title: 'Time', play: 'Play', pause: 'Pause', speed: 'Speed',
      note: 'The clock slows as you zoom in, in step with the orbital period at the radius in view.', rate: (n) => ` Now ×1/${n}.`,
      reduced: 'Reduced motion is on, so the clock is stopped.' },
    about: {
      title: 'About Disk Lab', help: 'Controls and model guide',
      how: [
        ['Rotate & zoom', 'Drag to rotate. Scroll or pinch to zoom in and out.'],
        ['Move closer', 'Double-click or double-tap a point of interest.'],
        ['Learn', 'Select a name in the picture to go where it shows best and read about it. Your browser’s Back button returns to the view you left.'],
        ['Colour', 'The Model view uses warm colours for the inner disk and cool colours for the outer disk. To see the temperature, choose Cut and then Temperature.'],
        ['Keyboard', 'Use 1–9 for places, the arrow keys to move (with Shift, to rotate), + and − to zoom, and Esc to close.']
      ],
      text: 'Disk Lab traces light through an analytic model of a young star’s disk, its temperature, magnetic field, wind and surrounding envelope, based on published work by Mori and colleagues. The disk is drawn thicker and the brightness range compressed to reveal structure.'
    },
    news: { btn: 'What’s new', short: 'New', title: 'What’s new', ver: (v, d) => `Disk Lab v${v} (${d})`, old: 'Earlier versions, up to 1.14.3 (the first Disk Lab)' },
    units: { au: 'au' }
  }
};
