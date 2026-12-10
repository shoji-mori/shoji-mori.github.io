// The page's words, in Japanese and English. The places' texts (the tour's captions) are the first Disk Lab's (its words.js), which
// the owner approved, rewritten by Gemini 4 Neon at the owner's request of 2026-12-08 with their facts, numbers, colours and terms
// kept (checked against the first ones; the Japanese with the page's half-width parentheses); a text may be a function of the
// model's numbers (n: { snow, rTI, rOut }), and so may a physical value's name (physics.names).

export const WORDS = {
  ja: {
    title: 'Disk Lab',
    tagline: '原始惑星系円盤の模型',
    lang: 'English',
    dock: { places: '場所', look: '見え方', show: '表示', model: 'モデル', cut: '切り口', probe: '探針', time: '時間', talk: '発表', share: '共有' },
    hint: 'ドラッグで回す・スクロールやピンチで寄る・ダブルクリックでそこへ',
    backToStar: '星へ戻る',
    tour: { start: 'ツアーを始める', free: '自由に見る', prev: '前へ', next: '次へ', end: 'ツアーを終える', of: (i, n) => `${i} / ${n}` },
    // (asym: the wind's place's own control, the one-sided wind: the old page's actions.asym)
    caption: { asym: '上下非対称に(Mori, Bai & Tomida 2025)', waves: '惑星の波を強調', noplanet: '惑星を消す', back: 'この眺めに戻る', onward: '次へ:', again: 'はじめから:' },
    // (the stills, without the live model: the old page's words)
    still: {
      nogl: 'このブラウザーでは動くモデルを描けないため(WebGL 2 が必要です)、同じモデルの静止画を表示しています。',
      software: 'この端末の WebGL はソフトウェアで描いていて、動くモデルには遅すぎます。同じモデルの静止画を表示しています。',
      failed: '動くモデルを始められなかったため、同じモデルの静止画を表示しています。',
      forced: '静止画を表示しています。'
    },
    intro: {
      title: '若い星を回る、ガスと塵の円盤',
      text: '惑星が生まれる場所を、星の表面から 500 au のエンベロープまで、一つの模型として歩き回れます。'
    },
    // (the opening: opening.js; its stages' words and the scale's numbers, with the units the stage reads in)
    opening: {
      label: 'オープニング: 地球から、生まれたばかりの星まで',
      skip: 'スキップ',
      replay: 'オープニングを見る',
      sun: '太陽', earth: '地球',
      stages: {
        earth: { title: '地球', text: '直径 約 1万 3千 km' },
        solar: { title: '太陽系', text: '1 au は太陽と地球の距離。海王星までは 30 au' },
        near: { title: '太陽の近くの星々', text: 'いちばん近い星まで 4 光年あまり' },
        galaxy: { title: '天の川銀河', text: '差し渡し 約 10万 光年。太陽は中心から 約 2万 7千 光年' },
        cloud: { title: '星が生まれる雲', text: 'おうし座の分子雲、約 450 光年先' },
        star: { title: '生まれたばかりの星', text: 'ガスと塵の円盤を、落ちこむガスが包みます。ここからが Disk Lab の模型です' }
      },
      scale: (v, unit) => `${v >= 1e8 ? `${v / 1e8}億` : v >= 1e4 ? `${v / 1e4}万` : v} ${unit === 'ly' ? '光年' : unit}`
    },
    places: {
      whole: { short: '全体', title: '円盤の全体',
        text: (n) => `若い星を回る、半径およそ ${n.rOut} au のガスと塵の円盤です。惑星はこうした円盤で生まれます。星の光が反り返った表層を温めますが、赤道面は冷たいままです。円盤を貫く線は磁力線、上に淡く光るのは円盤風です。最初は 10 au に木星質量の惑星を置き、時計を止めています(「時間」の再生ボタンで動き出します)。` },
      wind: { short: '磁場と風', title: '磁場と円盤風',
        text: '円盤を貫く磁力線は、回転にねじられながら外へ開きます。ガスはそれに沿って加速し、円盤風となって上下へ吹き出します。磁場が回転と同じ向きなら、風は片側で強くなります。真横に近い角度から見ているため、星も内側の円盤も、手前の厚い層に隠れています。' },
      snow: { short: 'スノーライン', title: 'スノーライン',
        text: (n) => `スノーラインは約 ${n.snow} au にあります。外側では赤道面の小石が氷をまとい、境界のすぐ外に少したまります。内側では氷が気体に昇華し、むき出しの岩の粒になります。` },
      planet: { short: '惑星', title: '惑星',
        text: '木星質量の惑星がガスを押しのけてギャップを開け、周囲に小さな円盤を持っています。奥で明るく見えるのは、星に照らされたギャップの外壁です。' },
      mm: { short: 'ミリ波', title: 'ミリ波で見る',
        text: 'ALMA が観測するミリ波では、赤道面の小石が光ります。惑星のギャップは暗い溝になり、そのすぐ外にたまった小石が明るい環を作ります。' },
      heat: { short: '温度', title: '円盤の中の温度',
        text: (n) => `星を通る面で円盤の手前半分を切り取り、断面を温度で色分けしました。白い線(τ* = 1)より上は星の光で塵が熱く、その下の内部は低温のままです。約 ${n.rTI} au より内側だけは、降着の熱で赤道面が最も熱くなります。` },
      deadzone: { short: 'デッドゾーン', title: 'デッドゾーン',
        text: '右手前の 4 分の 1 を切り取り、何が起きているかで断面を塗り分けました。紺のデッドゾーンでは磁場がガスをつかめず、乱流も起きません。ガスはすぐ上の薄い層(琥珀色)を通って降着し、そこで磁力線が折れ曲がります。さらにその上から円盤風が吹き出します。' },
      star: { short: '星のそば', title: '星のすぐそば',
        text: '星の磁場が円盤を 0.05 au の位置で押しとどめています。そこからガスは磁力線に沿う弧状のカーテン(桃色)となり、秒速約 400 km で星へ落ちます。' },
      afar: { short: '遠くから', title: '遠くから',
        text: '340 au 離れて見ると、母体の雲の名残(エンベロープ)が回転しながら円盤へ落ち、軸に沿って開いた空洞の壁を星の光が明るく照らします。' }
    },
    // (the view's roll about the line of sight and the point looked at: the first page's rail's View, its rounds 18a and 18e)
    view: {
      title: '眺め', roll: '回転', rollOf: '視線を軸にした眺めの回転', rollReset: '回転を 0° に戻す', rollVal: (d) => `${d}°`,
      aim: '注視点', aimLeft: '注視点を左へ', aimUp: '注視点を上へ', aimDown: '注視点を下へ', aimRight: '注視点を右へ', aimReset: '注視点を星に戻す'
    },
    looks: {
      model: { label: 'モデル', note: '星の光に照らされた円盤。明るさは散乱された星の光と、ガスのかすかな光です。' },
      optical: { label: '可視光', note: '可視光・近赤外線で見た姿。表層と風が散らす星の光(散乱光)が見えます。' },
      mir: { label: '中間赤外', note: '中間赤外線。暖かい表層が自ら光り、内側ほど明るく見えます。' },
      mm: { label: 'ミリ波', note: 'ミリ波。赤道面に沈んだ小石の熱放射です。' },
      co: { label: 'ガス輝線', note: 'ガスが出す輝線。ドップラー効果で、ガスの動きが色と形に現れます。' }
    },
    // the telescope's beam (engine/beam.js): the look panel's switch and its note, and the circle's name at the picture's lower right
    beam: {
      label: '望遠鏡の分解能でぼかす',
      note: (tel, band, arcsec, au) => `オンにすると、${tel}(${band})の分解能 ${arcsec}″ でぼかします。おうし座の距離 140 pc では ${au} au にあたり、これより細かい構造は見分けられません。`,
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
      velocity: '視線速度'
    },
    show: {
      title: '表示するもの',
      gas: 'ガス(本体)', skin: '照らされた表層', wind: '円盤風', jet: 'ジェット', env: 'エンベロープ', field: '磁力線',
      labels: '名札', stars: '背景の星', rail: '縮尺', mark: '右下のロゴ',
      // (the wind's option under its row, the one-sided wind: the old page's show.asym)
      asym: '上下非対称(Mori, Bai & Tomida 2025)',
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
        optical: '可視光では、ガスそのものの光と磁力線は描かれません。これらのスイッチはモデルの見え方で効きます。',
        mir: '中間赤外では、ガスそのものの光・風・ジェット・エンベロープ・磁力線は描かれません。これらのスイッチはモデルの見え方で効きます。',
        mm: 'ミリ波では、ガス・表層・風・ジェット・エンベロープ・磁力線・背景の星は描かれません。これらのスイッチはモデルの見え方で効きます。',
        co: 'ガス輝線では、表層・ジェット・磁力線・背景の星は描かれません。これらのスイッチはモデルの見え方で効きます。ガス・風・エンベロープのスイッチは、輝線を出すガスを選びます。'
      }
    },
    // (the finished picture's quality: engine.js QUALITY, kept on this device)
    quality: {
      title: '画質',
      levels: { low: '低', mid: '中', high: '高', max: '最高' },
      note: '止まった絵の解像度と重ねる枚数です(動いている間は自動で軽くなります)。保存する画像と「発表」の動画にも効き、この端末に記憶されます。'
    },
    // the model's panel: the planets (the old page's words for them, round 8 and its planetsNote)
    model: {
      title: 'モデル', planets: '惑星', planet: (i) => `惑星 ${i}`, orbit: '軌道', mass: '質量',
      orbitOf: (i) => `惑星 ${i} の軌道半径`, massOf: (i) => `惑星 ${i} の質量`, remove: (i) => `惑星 ${i} を外す`,
      place: '惑星を置く', stopPlacing: '置くのをやめる', placing: '円盤をクリック(タップ)した半径に惑星を置きます(Esc でやめる)。',
      placed: (a) => `${a} au に惑星を置きました。`, noRoom: 'そこには置けません(0.05〜20 au、隣の惑星から相互ヒル半径の 4 倍以上)。',
      full: '惑星は 4 つまでです。', none: '惑星はありません。', busy: '計算しています…',
      note: '軌道半径 0.05〜20 au(内側の端は、星の磁場が円盤を切り取る所)、質量は地球の 10 倍から木星の 3 倍(重いほどギャップが深く広く、小石の環は孤立質量を超えるとできます)。隣どうしは相互ヒル半径の 4 倍以上離します(近すぎる軌道は不安定です)。'
    },
    // the model's physical values (the old page's Model section, round 14a, its words; kept in the link only, not on the device,
    // and the outburst's snow line left out: this page has no outburst)
    physics: {
      tab: '物理の値',
      note: '物理の値を変えると、温度、電離、円盤風が式に従って変わります。既定は文献に合わせた値です。変えた値はリンクに入ります。',
      groups: { star: '星', disk: '円盤', heat: '降着と温度', wind: '円盤風', planets: '惑星' },
      names: { lum: '光度 L*', rOut: '円盤の半径 R_out', mdot: '降着率 Ṁ', alphaIn: '乱流の強さ α(熱電離した内側円盤)', tTI: '熱電離の温度',
        lamTI: 'レバーアーム λ(熱電離の縁)', lamOut: (n) => `レバーアーム λ(外側、${n.rOut} au)`, chic: '風の根元 χ_c(r₀ を単位に)', alphaGap: 'ギャップの粘性 α' },
      def: '既定', reset: (name) => `${name}を既定に戻す`, resetAll: 'すべて既定に戻す',
      heat: (d) => `熱電離の縁 ${d.rTI} au、スノーライン ${d.snow} au、1 au の赤道面 ${d.t1} K。デッドゾーンと外側円盤の α は内側との比のまま動きます。`,
      wind: (d) => `星へ届く降着 ${d.star} M☉/年(Ṁ の ${d.fStar} %)。${d.rOut} au を内へ通る流れのうち、${d.share} % を風が運び去ります。`,
      planets: '惑星の数、軌道、質量は「惑星」のタブで変えられます。'
    },
    // the moves, the scenes and the presenter (the old page's round 11a, its words; talk.js)
    talk: {
      title: '発表', moveTitle: '動き',
      moves: { orbit: 'ぐるりと 1 周', rise: '真横から真上へ', powers: '遠くから星まで', planet: '円盤に沿って惑星へ', timelapse: '時間を早送り', looks: '見え方を順に' },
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
      restored: '前の場面に戻しました。',
      oldFound: (n) => `この端末に、前の版の Disk Lab で作った場面が ${n} 件あります。`, oldTake: () => '読み込む',
      keepFailed: '場面を端末に保存できませんでした(このタブを閉じるまでは残ります)。',
      presentHint: '→ で次の場面へ · Esc で終わり',
      last: '最後の場面です。'
    },
    scale: { title: '縮尺', star: '星', mag: '磁気圏', rim: 'ダストの内縁', mri: '乱流域の縁', snow: 'スノーライン', planet: '惑星', disk: '円盤', env: 'エンベロープ' },
    labels: { star: '星', planet: '惑星', gap: 'ギャップ', snow: 'スノーライン', wind: '円盤風', jet: 'ジェット', env: 'エンベロープ', rim: 'ダストの内縁', disk: '円盤', cavity: '空洞' },
    share: {
      title: '共有', link: 'リンクをコピー', copied: 'コピーしました', image: '画像を保存', saving: '仕上げています…',
      note: 'リンクには今の眺めと設定が入ります。',
      large: '画像の文字を大きく',
      letters: '画像には名札、凡例、縮尺の帯も入ります(「文字を大きく」で、画像の短い辺の約 2 % の大きさ。小さい画面ではそのまま)。'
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
      note: 'スライド用の MP4 ファイル(H.264)。1 コマずつ今の画質で描くので、動画の長さより時間がかかります。場面ごとに止まり、動きはここと同じに動いてから止まります。名札、凡例、縮尺の帯、ロゴは、保存する画像と同じに入ります(「共有」の「画像の文字を大きく」も効きます)。',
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
      stuck: '最初のコマが 30 秒たっても整いませんでした', worker: 'モデルの計算が戻ってきませんでした', noPicture: '絵を読み出せませんでした'
    },
    // (plain: the cut alone, no quantity on its face; shows: the quantities' row; face: the cut turned to face the eye again; seeOf,
    // seeReset: the see-through of the face's colours, its slider and its chip back to the default)
    cut: { title: '切り口', none: 'なし', half: '半分', quarter: '4 分の 1', T: '温度', rho: '密度', layers: '領域', plain: '切るだけ',
      shows: '切り口に描く量', face: '切り口をこちらへ向ける', seeOf: '切り口の色の透過(透けて奥が見える割合)', seeReset: '切り口の透過を既定に戻す',
      keyT: '温度(K)', keyRho: 'ガスの密度(1 au の赤道面に対する比)', keyLay: '領域(何が起きている所か)',
      tau1: '星の光が届く深さ(τ* = 1)', snow: 'スノーライン(160 K)', peb: '小石(茶:岩、白:氷)', field: '磁力線',
      lay: { MRI: '乱流(熱電離)', DEAD: 'デッドゾーン', ACC: '降着層', BASE: '風の根元', WIND: '円盤風', WEAK: '弱い乱流', HALL: 'ホール効果の層', JET: 'ジェット',
        ENV: 'エンベロープ(落下が占める所)', MAG: '磁気圏', STREAM: '星へ落ちるガス' },
      note: '手前を切り取り、切り口を選んだ量の色で塗ります(「切るだけ」は塗りません)。切り口は円盤に固定されていて、ドラッグすると円盤ごと回ります。斜めから見る切り口は塗りません。' },
    // The probe. The panel's words (title, hint, off) and the toast's (none) are this page's. The card's are the first Disk Lab's
    // (its words.js, the probe block: rounds 12a, 13e, 14a and 15a), which the owner approved, but for these, where this page differs:
    // head, the old title, for a point on the midplane, and headAt for a point off it (this page reads the cut's face and the gas the
    // ray meets, the old one the midplane under the tap); z, n and tau, this page's rows; noGas, the old `none`; snowInCold, which
    // the old page's midplane points never met (said as snowOutWarm is); hidden names this page's panel (the old page's 「見せるもの」);
    // close closes the card and leaves the probe on (the old page's ended it). aboveTitle is the old page's, for the point nearest
    // the star along a line of sight that meets no gas (its `miss`); the hint's second sentence is the old hint's, said of touching.
    // physics: one sentence per region, some quoting the model's numbers (n: ui.js showReading); M_J, R_H and r_T are shown with
    // the letter below the line.
    probe: { title: '探針', hint: '絵の中の円盤に触れると、そこの値を読みます(切り口を出していれば、切り口の上の値)。惑星に触れるとその惑星を、円盤の上や下なら視線が星に最も近づく所を調べます。', off: '探針をしまう',
      none: 'ここには何もありません', close: '閉じる',
      head: (r) => `探針:R = ${r} au の赤道面`, headAt: (o) => `探針:R = ${o.R} au の赤道面の${o.below ? '下' : '上'} ${o.z} au`,
      aboveTitle: (o) => `探針:円盤の${o.below ? '下' : '上'}、視線が星に最も近づく所 r = ${o.r} au(R = ${o.R} au、|z| = ${o.z} au)`,
      z: '高さ', T: '温度', rho: 'ガスの密度', n: '数密度', sigma: '面密度', H: 'スケールハイト', vK: 'ケプラー速度', P: '公転周期', alpha: '乱流の強さ α', tau: '星からの光学的深さ τ*', region: '領域', water: '水',
      laminar: 'なし(層流)', noGas: '—(円盤のガスはない)', days: '日', yr: '年',
      regions: { inner: '熱で電離した内側の円盤', dead: 'デッドゾーン', acc: '降着層', base: '風の根元', wind: '円盤風', outer: '弱い乱流の外側円盤', hall: 'ホール効果の層', cavity: '磁気圏の空洞', jet: 'ジェット', envelope: 'エンベロープ', outflow: '軸に沿った流出の空洞' },
      physics: {
        inner: (n) => `${n.tTI} K を超えてアルカリ金属が電離し、磁場がガスと結びつきます。磁気回転不安定で強く乱れ(α ≈ ${n.aIn})、降着の熱で円盤が自らを温めています。`,
        dead: '電離が弱く、オーム散逸で磁場がガスと結びつかないため、乱流のない静かな層です(磁気回転不安定が働かない)。降着は上の降着層が担い、小石は赤道面に沈んで内側へ流れていきます。',
        acc: '磁場が曲がり電流が流れる層です。円盤風に角運動量を奪われたガスが、薄い層流となって星へ流れ込みます(ジュール加熱の場所)。デッドゾーンの外では赤道面にあります。',
        base: '磁場が開き、ガスがゆっくり持ち上げられて円盤風になる手前の層です(両極性拡散が効き、乱流はありません)。',
        wind: '星の紫外線で電離したガスが、磁力線に沿って吹き出しています。円盤風は角運動量を運び去り、円盤の降着を駆動します。',
        outer: (n) => `宇宙線が赤道面まで届き磁場は結びつきますが、両極性拡散のため乱流は弱いままです(α ≈ ${n.aOut})。`,
        hall: '磁場が回転と同じ向きのとき、ホール効果で電流の層が片側へ押しやられ、その下で磁場が一方向に巻かれています。',
        cavity: '星の磁場がガス円盤を切り取った内側です。ガスは磁力線に沿って星へ落ちていきます。',
        jet: '星のそばから軸に沿って細く速く吹き出すジェットです。',
        envelope: '母体の雲の名残です。円盤を包み、星と円盤へ落ちてきます。',
        outflow: '軸に沿った流出の空洞です。エンベロープのガスは払われ、円盤風の磁力線もここまでは来ません(ジェットのすぐ外)。'
      },
      snowIn: (r) => `蒸気(スノーライン ${r} au の内側)`, snowOut: (r) => `氷(スノーライン ${r} au の外側)`, snowOutWarm: (r) => `蒸気(スノーライン ${r} au の外側だが、ここは 160 K より暖かい)`,
      snowInCold: (r) => `氷(スノーライン ${r} au の内側だが、ここは 160 K より冷たい)`,
      gap: (o) => `${o.a} au の惑星のギャップの中:ガスは周りの ${o.f} %(ギャップは軌道で深さ ${o.depth} %、半分の深さでの幅 ${o.w} au:Kanagawa et al. 2016)${o.bump ? `。圧力の山(小石が集まる所)は ${o.bump} au` : ''}`, trap: (a) => `${a} au の惑星の外側の圧力の山:小石が集まります`,
      // (a planet's point; the magnetosphere; the wind, the jet, the envelope)
      planetTitle: (a) => `探針:${a} au の惑星`, mass: '質量', hill: 'ヒル半径', qth: '熱的質量(q / h³)',
      gapOf: (o) => `ギャップ(Kanagawa et al. 2016、α = ${o.alpha}、K = ${o.K}):軌道で深さ ${o.depth} %、半分の深さでの幅 ${o.w} au。`,
      bump: (r) => `圧力の山(小石が集まる所):${r} au。`, noGap: '軽すぎて、このモデルではギャップが開きません。',
      cpdOf: (o) => `${o.kind === 'disk' ? '自前の周惑星円盤' : 'まわりの包み'}:半径 ${o.rOut} au(${o.rOutH} R_H)まで、半分の所で約 ${o.T} K、降着率 ${o.mdot}(${o.auto ? '自動:円盤の降着率の 1/10' : '設定した値'})。`,
      rT: '切断半径 r_T', curtains: '降着のカーテン', vff: 'r_T からの自由落下', rCo: '共回転半径',
      curtainsV: (a, b) => `${a}〜${b} au で円盤を離れる磁力線に沿って、星の極から約 25° の所へ`,
      vffV: (here, star) => `ここで ${here} km/s、星の表面で ${star} km/s`, rCoV: (r, d) => `${r} au(星の自転周期 ${d} 日)`,
      windRho: 'ガスの密度(円盤風)', windV: '磁力線に沿った速さ', windRot: '回転の速さ', windFoot: '吹き出した所', windTerm: '終端速度',
      windFootV: (r, lam, bud) => `R = ${r} au、レバーアーム λ ${lam}${bud ? `(質量の勘定では ${bud})` : ''}`,
      jetV: '速さ', envV: '落ちる速さ', noScale: '示しません(モデルに物理的な目盛りがありません)',
      hidden: '今は表示していません(「表示」でオンに)。', inCavity: '軸に沿った流出の空洞の中で、エンベロープのガスは払われています。', beyondEnv: 'モデルが描くエンベロープ(560 au)の外です。',
      // (inside a planet's own disk, or envelope)
      cpd: (o) => `${o.a} au の惑星(${o.m})の${o.kind === 'disk' ? '周惑星円盤' : 'まわりの包み'}の中:惑星から ${o.r}(${o.rH} R_H、外縁は ${o.rOut} R_H)、${o.T} K、H/r ${o.Hr}、降着率 ${o.mdot}`,
      model: (n) => `モデルの値です。見やすさのため円盤は温度から決まる厚みの ${n.hf} 倍に描き、面密度は 1 au で 1700 g/cm² としています。` },
    time: { title: '時間', play: '再生', pause: '一時停止', speed: '速さ',
      note: '寄るほど、見ている半径の公転周期に合わせて時計が遅くなります。', rate: (n) => `今は ×1/${n}。`,
      reduced: '動きを減らす設定のため、時計を止めています。' },
    about: {
      title: 'Disk Lab について',
      text: '原始惑星系円盤の物理モデル(森 昇志 ほか)を、ブラウザの中で光線を追って描いています。円盤の構造、温度、磁場と風、エンベロープは論文に基づく解析的なモデルで、見やすさのための誇張(厚み、明るさの圧縮)を含みます。'
    },
    // (the record of updates, changelog.js: the header's button, long and on a phone short; the version line; the first Disk Lab's)
    news: { btn: '更新履歴', short: '履歴', title: '更新履歴', ver: (v, d) => `Disk Lab v${v}(${d})`, old: '1.14.3 までの履歴(前の版の Disk Lab)' },
    units: { au: 'au' }
  },
  en: {
    title: 'Disk Lab',
    tagline: 'a model of a planet-forming disk',
    lang: '日本語',
    dock: { places: 'Places', look: 'Look', show: 'Show', model: 'Model', cut: 'Cut', probe: 'Probe', time: 'Time', talk: 'Talk', share: 'Share' },
    hint: 'Drag to turn · scroll or pinch to move in · double-click to go there',
    backToStar: 'Back to the star',
    tour: { start: 'Take the tour', free: 'Explore freely', prev: 'Back', next: 'Next', end: 'End the tour', of: (i, n) => `${i} of ${n}` },
    caption: { asym: 'One-sided (Mori, Bai & Tomida 2025)', waves: 'Exaggerate the waves', noplanet: 'Remove the planet', back: 'Back to this view', onward: 'Next: ', again: 'From the start: ' },
    still: {
      nogl: 'This browser can’t draw the live model (it needs WebGL 2), so these are still pictures of the same model.',
      software: 'WebGL here runs in software, too slow for the live model, so these are still pictures of the same model.',
      failed: 'The live model could not start, so these are still pictures of the same model.',
      forced: 'Showing still pictures.'
    },
    intro: {
      title: 'A disk of gas and dust around a young star',
      text: 'Walk through the place where planets form, as one model, from the star’s surface out to the envelope at 500 au.'
    },
    opening: {
      label: 'Opening: from the Earth to a newborn star',
      skip: 'Skip',
      replay: 'Watch the opening',
      sun: 'The Sun', earth: 'The Earth',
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
        text: (n) => `A disk of gas and dust, about ${n.rOut} au in radius, orbits a young star. Planets form in disks like this. Starlight warms the flared surface, while the midplane stays cold. The lines threading the disk are magnetic field lines, and the faint glow above is a disk wind. At first, a Jupiter-mass planet sits at 10 au with the clock stopped (the play button under Time starts it).` },
      wind: { short: 'Field & wind', title: 'Field and wind',
        text: 'Magnetic field lines threading the disk are wound up by its rotation and open outward. Gas accelerates along them and streams off both faces as a wind. When the field aligns with the rotation, the wind blows stronger on one side. From this nearly edge-on view, the dense layers in front hide the star and inner disk.' },
      snow: { short: 'Snow line', title: 'The snow line',
        text: (n) => `The snow line lies near ${n.snow} au. Beyond it, pebbles at the midplane are coated in ice, with a slight pile-up just outside the boundary. Closer in, the ice sublimates into vapour, leaving bare grains of rock.` },
      planet: { short: 'Planet', title: 'The planet',
        text: 'This Jupiter-mass planet pushes gas aside to open a gap and keeps a small disk of its own. Behind it, the gap’s outer wall is brightly lit by starlight.' },
      mm: { short: 'Millimetre', title: 'In millimetre light',
        text: 'At the millimetre wavelengths ALMA observes, pebbles at the midplane glow. The planet’s gap appears as a dark lane, while pebbles trapped just outside it form a bright ring.' },
      heat: { short: 'Heat', title: 'Heat inside the disk',
        text: (n) => `The disk’s near half is sliced away through the star, its cross-section coloured by temperature. Above the white line (τ* = 1), starlight heats the dust, while the interior below stays cool. Only inside about ${n.rTI} au does heat from accretion make the midplane the hottest part.` },
      deadzone: { short: 'Dead zone', title: 'The dead zone',
        text: 'Cutting away the near right quarter reveals the disk’s interior, coloured by what happens in each region. In the navy dead zone, the magnetic field cannot grip the gas, and no turbulence develops. Accretion flows through a thin amber layer just above, where the field lines bend. Above that, the wind is launched.' },
      star: { short: 'The star', title: 'Next to the star',
        text: 'The star’s magnetic field holds the disk back at 0.05 au. From there, gas follows the field lines onto the star in arching pink curtains, falling at about 400 km/s.' },
      afar: { short: 'Afar', title: 'From afar',
        text: 'Viewed from 340 au, the remains of the parent cloud (the envelope) rotate as they fall onto the disk. Starlight illuminates the walls of a cavity along the axis.' }
    },
    view: {
      title: 'View', roll: 'Roll', rollOf: 'Roll of the view about the line of sight', rollReset: 'Roll back to 0°', rollVal: (d) => `${d}°`,
      aim: 'Point looked at', aimLeft: 'Move the point looked at left', aimUp: 'Move the point looked at up', aimDown: 'Move the point looked at down',
      aimRight: 'Move the point looked at right', aimReset: 'Point looked at back to the star'
    },
    looks: {
      model: { label: 'Model', note: 'The disk lit by its star: scattered starlight and the gas’s own faint glow.' },
      optical: { label: 'Visible', note: 'Visible and near-infrared light: starlight scattered by the surface and the wind.' },
      mir: { label: 'Mid-IR', note: 'Mid-infrared: the warm surface glows, brightest close in.' },
      mm: { label: 'Millimetre', note: 'Millimetre: the thermal glow of the pebbles at the midplane.' },
      co: { label: 'Gas line', note: 'An emission line of the gas: its Doppler shift shows how the gas moves.' }
    },
    beam: {
      label: 'Blur to the telescope’s resolution',
      note: (tel, band, arcsec, au) => `When on, the picture is blurred to the resolution of ${tel} at ${band}, ${arcsec}″: ${au} au at the distance of Taurus, 140 pc. Anything finer cannot be told apart.`,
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
      velocity: 'Velocity'
    },
    show: {
      title: 'Show',
      gas: 'Gas (body)', skin: 'Lit surface', wind: 'Wind', jet: 'Jet', env: 'Envelope', field: 'Field lines',
      labels: 'Names', stars: 'Background stars', rail: 'Scale', mark: 'Site mark (lower right)',
      asym: 'One-sided (Mori, Bai & Tomida 2025)',
      pebbles: 'Pebbles', pal: (name) => `${name}: colour and see-through`, palOp: (name) => `${name}: see-through`,
      col: 'Colour', rock: 'Rock', ice: 'Ice', colPart: (name, part) => `${name} (${part.toLowerCase()})`, colOf: (name) => `Colour of the ${name.toLowerCase()} in the model look`, colReset: (name) => `${name}: back to the default colour`, def: 'Default',
      opac: 'See-through', opacOf: (name, k) => `See-through of the ${name.toLowerCase()} (${k === 'jet' ? 'how much dimmer it shines' : k === 'field' ? 'how much fainter the lines are drawn' : 'how far it fades away'})`,
      opacReset: (name) => `${name}: back to no see-through`, opacVal: (p) => `${p} %`,
      opacJet: 'The jet only shines, so its see-through lowers its brightness.',
      windGain: 'Brightness', windGainOf: 'Brightness of the wind in the model look', windGainReset: 'Wind: back to the default brightness',
      starsN: 'Number of stars', starsOf: 'Number of the background’s stars (times the default)', starsReset: 'Stars: back to the default number',
      off: {
        optical: 'In visible light the gas’s own glow and the field lines are not drawn; these switches act in the model look.',
        mir: 'In the mid-infrared the gas’s own glow, the wind, the jet, the envelope and the field lines are not drawn; these switches act in the model look.',
        mm: 'In millimetre light the gas, the lit surface, the wind, the jet, the envelope, the field lines and the background stars are not drawn; these switches act in the model look.',
        co: 'In the gas line the lit surface, the jet, the field lines and the background stars are not drawn; these switches act in the model look. The gas, wind and envelope switches choose the gas that shines in the line.'
      }
    },
    quality: {
      title: 'Quality',
      levels: { low: 'Low', mid: 'Medium', high: 'High', max: 'Max' },
      note: 'Resolution and frames averaged once the view rests (while it moves, resolution adapts on its own). Holds for saved images and videos under Talk too, and is kept on this device.'
    },
    model: {
      title: 'Model', planets: 'Planets', planet: (i) => `Planet ${i}`, orbit: 'Orbit', mass: 'Mass',
      orbitOf: (i) => `Planet ${i}: orbital radius`, massOf: (i) => `Planet ${i}: mass`, remove: (i) => `Remove planet ${i}`,
      place: 'Place a planet', stopPlacing: 'Stop placing', placing: 'Click (or tap) the disk where the planet should orbit (Esc to stop).',
      placed: (a) => `A planet placed at ${a} au.`, noRoom: 'No room there (0.05 to 20 au, and at least four mutual Hill radii from a neighbour).',
      full: 'Four planets at most.', none: 'No planets.', busy: 'Working it out…',
      note: 'Orbits of 0.05 to 20 au (the inner end is where the star\u2019s magnetic field cuts off the disk); masses of 10 Earths to 3 Jupiters (heavier planets open deeper, wider gaps, and those above the pebble isolation mass ring their gaps with pebbles). Neighbours are kept at least four mutual Hill radii apart (closer orbits are unstable).'
    },
    physics: {
      tab: 'Physics',
      note: 'Change a physical value and the temperature, the ionization and the wind follow by the model\u2019s equations. The defaults are the values from the papers it follows. What you change goes into links.',
      groups: { star: 'The star', disk: 'The disk', heat: 'Accretion and heat', wind: 'The wind', planets: 'Planets' },
      names: { lum: 'Luminosity L*', rOut: 'Disk radius R_out', mdot: 'Accretion rate Ṁ', alphaIn: 'Turbulence α (the thermally ionized inner disk)', tTI: 'Thermal ionization temperature',
        lamTI: 'Lever arm λ (the thermal ionization edge)', lamOut: (n) => `Lever arm λ (the outer disk, ${n.rOut} au)`, chic: 'Wind base χ_c (in units of r₀)', alphaGap: 'Gap viscosity α' },
      def: 'Default', reset: (name) => `${name}: back to the default`, resetAll: 'All back to the defaults',
      heat: (d) => `Thermal ionization edge ${d.rTI} au; snow line ${d.snow} au; the midplane at 1 au ${d.t1} K. The dead zone\u2019s and the outer disk\u2019s α keep their ratios to the inner disk\u2019s.`,
      wind: (d) => `Reaching the star: ${d.star} M☉/yr (${d.fStar} % of Ṁ). Of the flow passing ${d.rOut} au on its way in, the wind carries away ${d.share} %.`,
      planets: 'The planets\u2019 number, orbits and masses are under the Planets tab.'
    },
    talk: {
      title: 'Talk', moveTitle: 'Moves',
      moves: { orbit: 'Orbit once', rise: 'Edge-on to face-on', powers: 'From afar to the star', planet: 'Along the disk to the planet', timelapse: 'Speed up time', looks: 'Each look in turn' },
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
      restored: 'Your earlier scenes are back.',
      oldFound: (n) => (n === 1 ? 'This device has one scene made in the earlier Disk Lab.' : `This device has ${n} scenes made in the earlier Disk Lab.`), oldTake: (n) => (n === 1 ? 'Bring it in' : 'Bring them in'),
      keepFailed: 'The scenes could not be saved on this device (they stay until this tab is closed).',
      presentHint: '→ for the next scene · Esc to end',
      last: 'This is the last scene.'
    },
    scale: { title: 'Scale', star: 'Star', mag: 'Magnetosphere', rim: 'Dust rim', mri: 'Turbulent zone', snow: 'Snow line', planet: 'Planet', disk: 'Disk', env: 'Envelope' },
    labels: { star: 'star', planet: 'planet', gap: 'gap', snow: 'snow line', wind: 'wind', jet: 'jet', env: 'envelope', rim: 'dust rim', disk: 'disk', cavity: 'cavity' },
    share: {
      title: 'Share', link: 'Copy link', copied: 'Copied', image: 'Save image', saving: 'Finishing the picture…',
      note: 'The link holds this view and its settings.',
      large: 'Larger lettering in the image',
      letters: 'The image carries the names, the key and a scale bar too (with Larger lettering, at about 2 % of its shorter side; unchanged on a small screen).'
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
      note: 'An MP4 file (H.264) for slides. Each frame is drawn at the quality now, so it takes longer than the video lasts. It holds at each scene; a move runs as it does here, then holds. The names, the key, the scale bar and the mark are in it as in a saved image (Larger lettering, under Share, holds here too).',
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
      stuck: 'the first frame did not settle in 30 s', worker: 'the model\u2019s computation did not come back', noPicture: 'the picture could not be read'
    },
    cut: { title: 'Cut', none: 'None', half: 'Half', quarter: 'Quarter', T: 'Temperature', rho: 'Density', layers: 'Regions', plain: 'Cut only',
      shows: 'Quantity on the cut face', face: 'Turn the cut to face me', seeOf: 'See-through of the cut face’s colours (how much of what lies behind shows)', seeReset: 'Cut face: back to the default see-through',
      keyT: 'Temperature (K)', keyRho: 'Gas density (relative to the midplane at 1 au)', keyLay: 'Regions (what happens there)',
      tau1: 'Starlight’s depth (τ* = 1)', snow: 'Snow line (160 K)', peb: 'Pebbles (brown: rock, white: ice)', field: 'Field lines',
      lay: { MRI: 'turbulence (thermally ionized)', DEAD: 'dead zone', ACC: 'accretion layer', BASE: 'wind base', WIND: 'disk wind', WEAK: 'weak turbulence', HALL: 'Hall layer',
        JET: 'jet', ENV: 'envelope (where the infall holds)', MAG: 'magnetosphere', STREAM: 'infall onto the star' },
      note: 'The near part is cut away and the cut face coloured by the quantity chosen (“Cut only” leaves it as it is). The cut is fixed in the disk: drag to turn the disk with it. A face seen at a slant is left unpainted.' },
    // (the probe: see the Japanese block above for what is this page's and what the first Disk Lab's)
    probe: { title: 'Probe', hint: 'Touch the disk in the picture to read the model there (on the cut face, if a cut is shown); touch a planet for the planet, or above or below the disk for what lies where the line of sight passes nearest the star.', off: 'Put the probe away',
      none: 'Nothing here', close: 'Close',
      head: (r) => `Probe: the midplane at R = ${r} au`, headAt: (o) => `Probe: ${o.z} au ${o.below ? 'below' : 'above'} the midplane at R = ${o.R} au`,
      aboveTitle: (o) => `Probe: ${o.below ? 'below' : 'above'} the disk, where the line of sight passes nearest the star, r = ${o.r} au (R = ${o.R} au, |z| = ${o.z} au)`,
      z: 'Height', T: 'Temperature', rho: 'Gas density', n: 'Number density', sigma: 'Surface density', H: 'Scale height', vK: 'Keplerian speed', P: 'Orbital period', alpha: 'Turbulence α', tau: 'Optical depth from the star, τ*', region: 'Region', water: 'Water',
      laminar: 'none (laminar)', noGas: '— (no disk gas)', days: 'days', yr: 'yr',
      regions: { inner: 'thermally ionized inner disk', dead: 'dead zone', acc: 'accretion layer', base: 'wind base', wind: 'disk wind', outer: 'weakly turbulent outer disk', hall: 'Hall layer', cavity: 'magnetospheric cavity', jet: 'jet', envelope: 'envelope', outflow: 'outflow cavity' },
      physics: {
        inner: (n) => `Above ${n.tTI} K the alkali metals ionize and the field couples to the gas: the magnetorotational instability stirs it strongly (α ≈ ${n.aIn}), and the accretion’s heat warms the disk from within.`,
        dead: 'Too weakly ionized for the field to couple (Ohmic diffusion): no magnetorotational turbulence, the gas is quiet. The accretion goes on in the layer above; pebbles settle to the midplane and drift inward.',
        acc: 'Where the field bends and a current flows: the gas, losing angular momentum to the wind, flows in toward the star in a thin laminar layer (heated by the current). Beyond the dead zone it lies at the midplane.',
        base: 'The field opens out and the gas is slowly lifted toward the wind (ambipolar diffusion dominates; no turbulence).',
        wind: 'Ionized by the star’s ultraviolet light, the gas flows out along the field lines: the disk wind carries angular momentum away and drives the accretion.',
        outer: (n) => `Cosmic rays reach the midplane, so the field couples, but ambipolar diffusion keeps the turbulence weak (α ≈ ${n.aOut}).`,
        hall: 'With the field aligned with the rotation, the Hall effect pushes the current layer to one side; below it the field is wound one way.',
        cavity: 'Inside the star’s magnetosphere, which truncates the gas disk: the gas falls onto the star along the field lines.',
        jet: 'The narrow, fast jet launched along the axis close to the star.',
        envelope: 'The remains of the parent cloud, falling onto the star and the disk it surrounds.',
        outflow: 'The outflow’s cavity along the axis, cleared of the envelope’s gas; the disk wind’s field lines do not reach it (just outside the jet).'
      },
      snowIn: (r) => `vapour (inside the snow line at ${r} au)`, snowOut: (r) => `ice (outside the snow line at ${r} au)`, snowOutWarm: (r) => `vapour (outside the snow line at ${r} au, but warmer than 160 K here)`,
      snowInCold: (r) => `ice (inside the snow line at ${r} au, but colder than 160 K here)`,
      gap: (o) => `in the gap of the planet at ${o.a} au: the gas at ${o.f} % of its surroundings (the gap ${o.depth} % deep at the orbit, ${o.w} au wide at half depth: Kanagawa et al. 2016)${o.bump ? `; the pressure maximum, where pebbles collect, at ${o.bump} au` : ''}`, trap: (a) => `at the pressure maximum outside the planet at ${a} au: pebbles collect here`,
      planetTitle: (a) => `Probe: the planet at ${a} au`, mass: 'Mass', hill: 'Hill radius', qth: 'Thermal mass (q / h³)',
      gapOf: (o) => `Its gap (Kanagawa et al. 2016, α = ${o.alpha}, K = ${o.K}): ${o.depth} % deep at the orbit, ${o.w} au wide at half depth.`,
      bump: (r) => `The pressure maximum, where pebbles collect: ${r} au.`, noGap: 'Too light to open a gap in the model.',
      cpdOf: (o) => `Its own ${o.kind === 'disk' ? 'circumplanetary disk' : 'envelope'}: out to ${o.rOut} au (${o.rOutH} R_H), about ${o.T} K halfway out, accreting ${o.mdot} (${o.auto ? 'auto: a tenth of the disk’s rate' : 'as set'}).`,
      rT: 'Truncation radius r_T', curtains: 'Accretion curtains', vff: 'Free fall from r_T', rCo: 'Corotation radius',
      curtainsV: (a, b) => `along the field lines leaving the disk at ${a} to ${b} au, onto the star about 25° from its poles`,
      vffV: (here, star) => `${here} km/s here, ${star} km/s at the star’s surface`, rCoV: (r, d) => `${r} au (the star turns in ${d} days)`,
      windRho: 'Gas density (the wind)', windV: 'Speed along the field line', windRot: 'Rotation', windFoot: 'Launched from', windTerm: 'Terminal speed',
      windFootV: (r, lam, bud) => `R = ${r} au, lever arm λ ${lam}${bud ? ` (the mass budget’s ${bud})` : ''}`,
      jetV: 'Speed', envV: 'Speed of the fall', noScale: 'not given (the model has no physical scale for it)',
      hidden: 'Not shown now (turn it on under Show).', inCavity: 'In the outflow’s cavity along the axis, cleared of the envelope’s gas.', beyondEnv: 'Beyond the envelope the model draws (560 au).',
      cpd: (o) => `inside the ${o.kind === 'disk' ? 'circumplanetary disk' : 'envelope'} of the planet at ${o.a} au (${o.m}): ${o.r} from the planet (${o.rH} R_H; its edge at ${o.rOut} R_H), ${o.T} K, H/r ${o.Hr}, accreting ${o.mdot}`,
      model: (n) => `The model’s values (the disk drawn ${n.hf} times as thick as its temperature holds it up, for the picture; the surface density taken as 1700 g/cm² at 1 au).` },
    time: { title: 'Time', play: 'Play', pause: 'Pause', speed: 'Speed',
      note: 'The clock slows as you zoom in, in step with the orbital period at the radius in view.', rate: (n) => ` Now ×1/${n}.`,
      reduced: 'Reduced motion is on, so the clock is stopped.' },
    about: {
      title: 'About Disk Lab',
      text: 'A physical model of a protoplanetary disk (Mori et al.), drawn in your browser by following rays of light through it. The disk’s structure, temperature, field and wind, and the envelope are analytic models from published work, with exaggerations for the eye (the thickness, a compressed brightness).'
    },
    news: { btn: 'What’s new', short: 'New', title: 'What’s new', ver: (v, d) => `Disk Lab v${v} (${d})`, old: 'Earlier versions, up to 1.14.3 (the first Disk Lab)' },
    units: { au: 'au' }
  }
};
