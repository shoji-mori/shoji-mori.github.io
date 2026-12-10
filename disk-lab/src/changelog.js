// The page's version and its record of updates, newest first (the owner, 2026-12-09: "show the record of updates somewhere, and the
// version"): the version beside the title and at the end of About, the record in the header's What's new (ui.js text, index.html
// #news), the version in the citation (share.js SITE). The first Disk Lab's rule (its CHANGELOG.md): a new feature or a change of
// the physics raises the second number, a small fix the third; the date is the day it went public (for one not yet public, the day
// it was finished: set again when it goes out). The first Disk Lab's own record, 1.0 to 1.14.3, is at /disk-lab-old/changelog.html (that
// Disk Lab itself at /disk-lab-old/ since 2026-12-10, when this one took /disk-lab/).
// Each change: [its kind, what changed], in the visitor's words, in both languages.

export const CHANGES = [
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

export const VERSION = CHANGES[0].v, RELEASED = CHANGES[0].date;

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
