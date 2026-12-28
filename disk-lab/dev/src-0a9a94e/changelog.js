// The page's version and its record of updates, newest first (the owner, 2026-12-09: "show the record of updates somewhere, and the
// version"): the version beside the title and at the end of About, the record in the header's What's new (ui.js text, index.html
// #news), the version in the citation (share.js SITE). The first Disk Lab's rule (its CHANGELOG.md): a new feature or a change of
// the physics raises the second number, a small fix the third; the date is the day it went public (for one not yet public, the day
// it was finished: set again when it goes out). The first Disk Lab's own record, 1.0 to 1.14.3, is at /disk-lab-old/changelog.html (that
// Disk Lab itself at /disk-lab-old/ since 2026-12-10, when this one took /disk-lab/).
// Each change: [its kind, what changed], in the visitor's words, in both languages.

export const CHANGES = [
  {
    v: '2.6', date: '2026-12-26',
    ja: [
      ['惑星ができるまで', '雲がつぶれて円盤ができるところから、ほかの星の惑星まで、惑星形成の 18 の段階を、この円盤の上で順にたどれるようになりました（「学ぶ」）。円盤の誕生と材料、重い円盤の分裂、塵の成長、スノーライン、1 m の壁、微惑星、原始惑星、小石集積、巨大ガス惑星、ギャップの外の小石の輪、惑星の移動、ガスの消失、巨大惑星の軌道の変化、巨大衝突、月の誕生、隕石の年代、系外惑星。前の段階の終わりから次が始まる、ひと続きの話です。日本語と英語の講義・講演のスライドでよく使われる説明を選びました。段階ごとに、動く絵、小さなグラフ、元にした論文があります。「1 / 18」を押すと目次が開きます。大きさや時間は、この模型のガスと温度から計算した目安か、観測の値です。計算していない動きは、文の中で模式図と断っています。途中で円盤を回しても続き、終えると元の惑星、切り口、眺めに戻ります。途中で「発表」を始めると、段階を矢印キーで送れます。'],
      ['拡大鏡', '段階ごとに、円盤の絵では小さすぎて見えないものを、丸い拡大鏡の中で見られます。映すのは、円盤の上の白い輪の中を、同じ時刻に近くで見たところです。くっつく塵、向かい風の中の岩、小石の雲からできる微惑星、小石を食べる原始惑星、とけた地球と月になる破片、隕石の断面など。雲の収縮とガスの消失の段階だけは、反対に、遠くから引いて見た眺めで、四角い枠がいまの画面を示します。押すと大きくなります。円盤、グラフ、拡大鏡の白い輪は、どれも同じものを指しています。'],
      ['映像で見る', '18 の段階を、再生ボタン一つで、最初から最後まで映像のように続けて見られます（約 4 分半。「学ぶ」の「映像で見る」か、段階のカードの「続けて再生」）。操作の部品が消え、題と短い文だけが下に出ます。途中で止める、好きな段階へ飛ぶ、円盤を回す、「くわしく」でその段階のグラフと解説を読む、のどれもできます。空白キーで止まり、左右の矢印キーで段階を送れます。'],
      ['論文との照らし合わせ', '18 の段階と「場所」の絵、グラフ、文を、論文と講義のスライドに照らして見直しました。計算ではない動き、一つの目安にすぎない数字、研究者の間で意見が分かれていることは、文の中でそう断っています。']
    ],
    en: [
      ['How planets form', 'Follow planet formation in eighteen stages on this disk, from a collapsing cloud to the planets of other stars (under Learn): the disk’s birth and what it is made of, a heavy disk that breaks up, growing dust, the snow line, the metre barrier, planetesimals, protoplanets, pebble accretion, gas giants, the ring of pebbles outside a gap, migration, the loss of the gas, the giant planets’ moving orbits, giant impacts, the birth of the Moon, the ages of meteorites, and exoplanets. They are one account: each stage begins where the one before it ends. The explanations are the ones most often used in lectures and talks, in Japanese and in English. Each stage has a moving picture, a small graph and the papers behind it. Press “1 / 18” for the contents. Sizes and times are either measured values or estimates from this model’s gas and temperature; where the motion is not computed, the words say that it is schematic. You can turn the disk at any time, and your own planets, cut and view come back at the end. Start presenting during the story, and the arrow keys step through its stages.'],
      ['Magnifier', 'A round magnifier shows what is far too small to see in the disk itself: the inside of the white ring in the picture, close up and at the same moment. You see dust that sticks, a rock in the headwind, planetesimals forming from a cloud of pebbles, a protoplanet feeding on pebbles, the molten Earth and the debris that becomes the Moon, the cut face of a meteorite. In two stages, the collapsing cloud and the loss of the gas, it shows the view from farther off instead, with the main picture framed in it. Press it to make it larger. The white ring marks the same thing in the disk, in the graph and around the magnifier.'],
      ['Watch as a film', 'One play button runs all eighteen stages on into one another, like a film of about four and a half minutes (“Watch as a film” under Learn, or “Play through” on a stage’s card). The controls go away, and only a title and a sentence stand at the foot. You can stop at any moment, jump to any stage, turn the disk, or press “Read more” for the graph and the words of the stage you are at. The space bar stops and goes on; the left and right arrow keys step through the stages.'],
      ['Checked against papers', 'The pictures, graphs and words of the eighteen stages and of Places have been checked against papers and lecture slides, and corrected. Where a motion is a sketch and not a calculation, a number is one estimate among several, or researchers disagree, the words say so.']
    ]
  },
  {
    v: '2.5', date: '2026-12-24',
    ja: [
      ['電離源', '円盤のガスを何が電離しているかを、色で見られるようになりました。「見え方」と「切り口」の「電離源」で、遠紫外線・X 線・宇宙線・短寿命の放射性核種・熱のうち、その場所で最もよく効くものの色を塗ります。宇宙線はあらゆる向きから飛び込む短い筋、星の遠紫外線と X 線は波の矢印（それが届いた所から、散乱された分が小さな波になって円盤の奥へ広がります）、²⁶Al の崩壊は小さな火花、熱電離は煮え立つガスと、閃光から飛び出す電子で描きます。筋と矢印はガスに止められるにつれて薄れ、遠紫外線・X 線・宇宙線が届く深さの目安を細い破線で示します（どれも「表示」の「電離源の動き」で消せます）。色の明るさは電離度（ガス 1 分子あたりの電子の数）で、模型の密度と温度から計算します。'],
      ['オープニング', '太陽系をゆっくり見せるようになりました。水星から火星まで、続いて海王星までの全体が、惑星の名前と軌道つきで画面に収まります。'],
      ['磁力線', '内側の、熱で電離した乱流の領域では、円盤の中の磁力線が乱れてもつれます。'],
      ['温度', '重い惑星が開けたギャップの中は、星の光が奥まで届くぶん、周りより少し暖かくなります（最初の模型の 10 au で約 16 K）。'],
      ['切り口', '「スノーライン」の名前を、上から見た輪と、断面の水が昇華する 160 K の線の両方に付けました。円盤の外側は、ガスが薄れて包み込むガスに替わる所で終わります（これまでは円盤のない所まで塗っていました）。領域の図では、ホール効果の効く層を描かないことにしました。'],
      ['操作', '矢印キーで、見ている場所を上下左右に動かせます。回すのは Shift と矢印キーです。'],
      ['探針', '触れた場所の数値を読む「探針」はなくしました。温度などの値は、「切り口」の色と凡例で読めます。']
    ],
    en: [
      ['Ionization', 'See what ionizes the disk’s gas. “Ionization” under Look and under Cut paints each place in the colour of its strongest source: far ultraviolet, X-rays, cosmic rays, short-lived radionuclides or heat. Cosmic rays are short streaks from all directions, the star’s far ultraviolet and X-rays fly out as wavy arrows (where they arrive, their scattered light spreads into the disk as smaller ones), decays of ²⁶Al are small sparks, and the hot gas seethes, with flashes that throw off electrons; streaks and arrows fade as the gas stops them, and thin broken lines show about how deep the far ultraviolet, the X-rays and the cosmic rays reach (“Sources in motion” under Show turns them all off). The brightness is the electron fraction, computed from the model’s density and temperature.'],
      ['Opening', 'The flight now lingers on the Solar System: first the planets from Mercury to Mars, then all eight out to Neptune, with their names and orbits.'],
      ['Field lines', 'In the hot, turbulent inner region, where heat ionizes the gas, the magnetic field lines inside the disk are tangled.'],
      ['Temperature', 'Inside a gap opened by a massive planet it is a little warmer than around it, because starlight reaches deeper (about 16 K at 10 au in the first model).'],
      ['Cut', 'The snow line is now named both on its ring seen from above and on the cut, along the 160 K line where water ice sublimates. The disk ends where its gas thins out into the infalling envelope; the colours used to go on where there is no disk. The map of regions no longer shows a Hall layer.'],
      ['Controls', 'The arrow keys move the point you look at. Hold Shift to rotate instead.'],
      ['Probe', 'The probe, which read the numbers at a point, is gone. The colours and the key of a cut show the temperature and the other quantities.']
    ]
  },
  {
    v: '2.4', date: '2026-12-24',
    ja: [
      ['オープニング', '地球の夜の街明かり、天の川銀河の星の集まりと暗い筋、おうし座の雲の細い筋が見えるようになりました（細部は想像で描いています）。最後に現れる円盤は、そのまま動かせます。'],
      ['模型の絵', '円盤の内側と外側を色で分け、星に照らされた面の陰影をはっきりさせました。ジェットは細い芯をもつ光になりました。星のそばでは、星自身の磁力線と、それに沿って落ちるガスの道筋が見えます。円盤へ横から入り込んでも真っ暗にならず、環やギャップがガスを透かして見えます。'],
      ['動き', '円盤を回している間も、時計を動かしている間も、細かい模様が消えません。見え方や切り口を替えると、前の絵が溶けるように次の絵へ移ります。'],
      ['見え方', '可視光・中間赤外・ミリ波では、星のそばから遠くまで、どの距離でも円盤の波やギャップが見えます。見るものが眺めにないとき（望遠鏡のぼかしのほうが眺めより大きい、選んだ速度のガスがない、ガスの中に入り込んだ）は、見える所へ移るボタンが出ます。'],
      ['惑星', '惑星を囲む円盤は、温度に応じた色になり、離れて見ても本当の大きさで見えます（これまでは光の点に変わっていました）。「惑星」と「ミリ波で見る」は、最初の眺めと同じ 10 au の惑星を映します。惑星を置けない所では理由を表示し、追加した惑星はすぐに編集できます。'],
      ['名前', 'ギャップ、小石の環、デッドゾーンなど、説明に出てくるものの名前を絵の中に示します。名前を押すと、それがよく見える場所へ移り、解説が開きます。ブラウザーの「戻る」で元の眺めに戻れます。'],
      ['場所と解説', '行き先を絵から選べます。解説の右下の「次へ」で、九つの場所を順にたどれます。見え方や切り口を替えると、解説もその説明に替わります。'],
      ['操作', '「見え方」で、真上・斜め・真横からの眺めを切り替えられます。携帯では、解説やパネルを開くと円盤が空いた側へ寄り、指で下へ払うと閉じます。探針は主な値を先に示し、詳しい数値はボタンで開けます。小石だけを隠すこともできます。'],
      ['モデル', 'モデルパネルのつまみを動かしている間も、絵がついて変わります（これまでは手を止めてからでした）。近くで見ている惑星の軌道を変えると、視点も一緒に移ります。設定画面で風と降着の関係を確認できます。明るい星の周りでスノーラインが途中から平らになる不具合と、円盤の半径を変える順番で小石の集まる位置が変わる不具合を直しました。'],
      ['読み込みと保存', '最初の絵が出るまでが短くなりました。初めて開くときや、携帯回線などで特に早くなります。画像の保存中は進み具合を表示し、場面を読み込んだあとも元の並びに戻せます。模型を動かせない端末には、今の模型の静止画と解説を出します。動画の書き出しは休止しています。'],
      ['修正', '円盤のガスに重なっていた織物や指紋のような細かい縞、4 分の 1 の切り口の左に出ていた黒い三角、星のまわりの硬い円の縁をなくしました。磁力線は切り口で滑らかになり、円盤を横から見ても途中で切れません。「円盤の中の温度」から移るときに暗くなることもなくなりました。']
    ],
    en: [
      ['Opening', 'City lights show on the Earth’s night side, star clusters and dark lanes in the Milky Way, and fine filaments in the Taurus clouds (the small details are imagined). The disk at the end is the live model, ready to be turned.'],
      ['The model’s picture', 'Colour tells the inner disk from the outer, the sunlit surfaces are shaded more clearly, and the jet has a narrow bright core. Next to the star you see its own magnetic field lines and the paths of the gas that falls along them. Move into the disk from the side and the view no longer goes black: its rings and gaps show through the gas.'],
      ['Motion', 'Fine detail stays in view while you turn the disk or run the clock. When you change the look or the cut, one picture melts into the next.'],
      ['Looks', 'In visible light, the mid-infrared and the millimetre, the disk’s waves and gaps show at every distance, from next to the star to far outside. When the view holds nothing to see (the telescope’s blur is wider than the view, no gas moves at the chosen velocity, or the gas closes around you), a button takes you to where there is something.'],
      ['Planets', 'A planet’s own disk is coloured by its temperature and shows at its true size from farther away, where it used to turn into a point of light. “The planet” and “In millimetre light” show the same planet as the first view, at 10 au. Where no planet can go the model says why, and a new one opens for editing at once.'],
      ['Names', 'The picture names what the text speaks of, such as the gap, the pebble ring and the dead zone. Select a name to go where it shows best and read about it; your browser’s Back button returns to the view you left.'],
      ['Places and texts', 'Choose a place by its picture, or follow Next in the corner of each text through all nine. Change the look or the cut, and the text explains the new one.'],
      ['Controls', 'Switch between face-on, oblique and edge-on views in Look. On a phone, the disk moves clear of the text and the open panel, and you can swipe either down to close it. The probe gives the main values first, the others on request. Pebbles can be hidden on their own.'],
      ['Model', 'The picture follows while you drag a slider of the model; it used to wait until you stopped. Give a planet you are close to another orbit, and the view goes along with it. The settings explain how the wind affects accretion. The snow surface no longer flattens out around bright stars, and pebbles collect in the same place in whatever order you change the disk’s radius.'],
      ['Loading and saving', 'The first picture appears sooner, most noticeably on a first visit and on a mobile connection. Image saving shows its progress, and your previous scenes can be restored after importing a list. Devices that cannot run the live model get stills and texts of the present one. Video export is on hold.'],
      ['Fixes', 'Gone are the fine weave and rings that overlaid the disk’s gas, the black wedge to the left of the quarter cut and the hard-edged circle around the star. The field lines are smooth on a cut and no longer break off when you see the disk from the side, and leaving “Heat inside the disk” no longer darkens the view.']
    ]
  },
  {
    v: '2.3', date: '2026-12-10',
    ja: [
      ['見え方', '観測の見え方に「望遠鏡の分解能でぼかす」スイッチを加えました(初期は切)。可視光は VLT/SPHERE(0.04″)、中間赤外は JWST/MIRI(0.33″)、ミリ波は ALMA(0.035″)、ガス輝線は ALMA(0.15″)の分解能で、おうし座の距離 140 pc にある円盤がどう写るかを示します。右下の円がビームの大きさです。'],
      ['オープニング', '初期設定で開いたときは、毎回オープニングから始まるように(これまでは初回だけ)。いつでも飛ばせます。'],
      ['修正', 'オープニングのあと、右の縮尺の目盛りと名前が上端に重なっていたのを直しました。オープニングの終わりに、同じ計算を毎コマ頼み直していた無駄もなくしました。']
    ],
    en: [
      ['Looks', 'A “Blur to the telescope’s resolution” switch for the observed looks (off at first): visible light at the resolution of VLT/SPHERE (0.04″), mid-infrared of JWST/MIRI (0.33″), millimetre of ALMA (0.035″) and the gas line of ALMA (0.15″), for a disk at the distance of Taurus, 140 pc. The circle at the lower right is the beam.'],
      ['Opening', 'A plain visit now starts with the opening every time (until now the first visit only). Skip it at any time.'],
      ['Fixes', 'After the opening the scale rail’s ticks and names no longer pile up at its top, and the opening’s end no longer asks for the same calculation again every frame.']
    ]
  },
  {
    v: '2.2', date: '2026-12-10',
    ja: [
      ['画面', 'パネルとドックを Liquid Glass の質感に。文字の載る面と小さな操作の 2 段階のガラスに分け、右上のボタンを一つのカプセルにまとめ、ドックで開いているパネルを示す丸い印が滑って動きます。ボタンは押すと少しふくらみ、パネルは押したボタンから開きます。携帯ではパネルが画面の端から浮き、スイッチとスライダーも新しい形に(対応するブラウザーでは小さな操作の縁がわずかに屈折します)。'],
      ['画質', '表示パネルで、止まった絵の画質を 4 段階(低・中・高・最高)から選べるように。保存する画像と動画にも効き、この端末に記憶されます。'],
      ['オープニング', '円盤の半径や円盤風・表示の設定を変えてから「オープニングを見る」を押したときも、最後の生まれたての星の姿がそのまま今の模型につながるように。'],
      ['省電力', 'タブが裏に回っている間は描画を止め、時計を動かしたまま操作がないときはしばらくして自動で休止(触れると再開)。時計だけが動く間のコマ数を抑え、GPU の負荷と電池の消費を減らしました。'],
      ['ページ', 'アドレスを /disk-lab/ に変えました(これまでの /disk-lab-next/ へのリンクもここに来ます)。前の版の Disk Lab は /disk-lab-old/ で引き続き開けます。'],
      ['修正', '同じタブでリンクを開き直したり履歴を戻ったりしたとき、眺めだけでなく見え方や切り口、惑星、物理の値もリンクどおり切り替わるように。別の解像度の画面へ窓を移したときも画素密度に追従し、発表モードで拡大した縮尺の目盛りとドラッグがずれないように。ブラウザーの保存領域が使えない設定でも動くようにし、GPU リソースの後片付けを改善。']
    ],
    en: [
      ['Interface', 'Liquid Glass panels and controls: two glass weights for reading surfaces and floating controls, a single capsule for the top-right tools, and a sliding pill indicator in the dock. Buttons swell a little when pressed, and a panel opens from the button that opened it. On phones the panel floats clear of the screen’s edges, and the switches and sliders take a new shape (with subtle rim refraction on the small controls where the browser supports it).'],
      ['Quality', 'Choose the finished picture’s quality in four steps (Low, Medium, High, Max) in the Show panel; holds for saved images and videos too, and is kept on this device.'],
      ['Opening', 'Replaying “Watch the opening” after changing the disk’s radius, wind or display settings now couples the final newborn-star frames directly to the live model.'],
      ['Power', 'Drawing pauses while the tab is hidden, a running clock rests automatically when left idle (waking on the next input), and clock-only animation caps its frame rate to save GPU load and battery.'],
      ['Page', 'The address is now /disk-lab/ (links to /disk-lab-next/ still arrive here). The first Disk Lab stays open at /disk-lab-old/.'],
      ['Fixes', 'Following a link or stepping back in the same tab now restores the look, cut, planets and physical values as well as the view. Moving the window between displays tracks changes in pixel density, and the enlarged scale rail in presenter mode keeps its marks and dragging aligned. Works when browser storage is blocked, and cleans up GPU resources across the opening and context resets.']
    ]
  },
  {
    v: '2.1', date: '2026-12-10',
    ja: [
      ['オープニング', 'はじめて開いたとき、地球から太陽系、天の川銀河へ出て、おうし座の生まれたての星へ寄る約 26 秒のオープニングを流すように。いつでも飛ばせ、場所パネルの「オープニングを見る」でもう一度見られます(動きを減らす設定では静止画で)。'],
      ['切り口', '切った円盤をドラッグで回せるように(切り口が円盤と一緒に回ります)。何も塗らずにモデルを切るだけの「切るだけ」を加え、切り口の色を少し透かしました(切り口パネルのつまみで変えられます)。スノーラインは温度の切り口だけに。4 分の 1 の切り口で左の面がちらつかないように。'],
      ['モデル', 'モデルパネルの「物理の値」で円盤の半径を変えられるように(10〜100 au)。エンベロープの空洞が、円盤風の外まで外へ開いたお椀形に(遠くから見ると、平らな天井のコップのような形になっていました)。見え方「モデル」のエンベロープを半分の明るさに。'],
      ['操作', 'パネルを半透過に(開いたままでも絵の色が見えます)。見え方パネルの「眺め」に、注視点を星へ戻す「既定」。時計を 1.2 倍の速さに。'],
      ['文', 'ツアーの説明を書き直しました。'],
      ['ページ', '左上のサイトの印と名前からサイトへ戻れるように。版と、この更新履歴を表示。']
    ],
    en: [
      ['Opening', 'On a first visit, a flight of about 26 s from the Earth out through the Solar System and the Milky Way to a newborn star in Taurus. Skip it at any time; “Watch the opening” in the Places panel plays it again (as stills where reduced motion is asked for).'],
      ['Cut', 'Drag to turn the cut disk: the cut now turns with it. “Cut only” cuts the model with nothing painted on the face, and the faces are a little see-through (a slider in the Cut panel). The snow line on the temperature cut alone. The quarter cut’s left face no longer flickers.'],
      ['Model', 'The disk’s radius in the Model panel’s Physics (10–100 au). The envelope’s cavity opens outward past the disk wind, a bowl (from afar it looked like a cup with a flat top). The envelope at half its brightness in the Model look.'],
      ['Controls', 'See-through panels: the picture’s colours show under an open one. A Default button in the Look panel’s View brings the point looked at back to the star. The clock runs 1.2 times faster.'],
      ['Texts', 'The tour’s captions rewritten.'],
      ['Page', 'A link back to the site from the mark and name at top left, the version, and this record of updates.']
    ]
  },
  {
    v: '2.0', date: '2026-12-08',
    ja: [
      ['作り直し', 'Disk Lab を一から作り直した最初の版。物理モデルは前の版(1.14.3)と同じで、描き方と画面を新しくしました。'],
      ['内容', '九つの場所とツアー、五つの見え方、切り口と探針、惑星と物理の値、時間、場面と発表、画像と動画の保存、リンクと QR コード。前の版のリンクと場面も開けます。']
    ],
    en: [
      ['Rebuilt', 'Disk Lab rebuilt from scratch: the physics of the earlier version (1.14.3), drawn and presented anew.'],
      ['Contents', 'Nine places and a tour, five looks, cuts and a probe, planets and physical values, time, scenes and talks, saving pictures and videos, links and QR codes. Links and scenes from the earlier version open here too.']
    ]
  }
];

export const VERSION = CHANGES[0].v + "-dev", RELEASED = CHANGES[0].date;

// The version beside the title and at the end of About, and the header's What's new with its record, in the language chosen: for
// the live page (ui.js text) and the stills (stills.js show), which has no ui. Each change's kind in bold before it.
export function versionText(w, lang) {
  const $ = (s) => document.querySelector(s), el = (tag, ...kids) => { const n = document.createElement(tag); n.append(...kids); return n; };
  $('#ver').textContent = 'v' + VERSION;
  $('#about .ver').textContent = $('#news .ver').textContent = w.news.ver(VERSION, RELEASED);
  $('#newsBtn .long').textContent = w.news.btn;
  $('#newsBtn .short').textContent = w.news.short;
  $('#news h2').textContent = w.news.title;
  $('#news .log').replaceChildren(...CHANGES.map((c) => el('section', el('h3', 'v' + c.v, el('small', c.date)),
    el('ul', ...c[lang].map(([kind, text]) => el('li', el('b', kind), text))))));
  $('#news .old a').textContent = w.news.old;
}
// (opened at its newest)
export function openNews() {
  const d = document.getElementById('news');
  d.showModal();
  d.querySelector('.log').scrollTop = 0;
}
