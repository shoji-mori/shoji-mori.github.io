// The page's version and its record of updates, newest first (the owner, 2026-12-09: "show the record of updates somewhere, and the
// version"): the version beside the title and at the end of About, the record in the header's What's new (ui.js text, index.html
// #news), the version in the citation (share.js SITE). The first Disk Lab's rule (its CHANGELOG.md): a new feature or a change of
// the physics raises the second number, a small fix the third; the date is the day it went public (for one not yet public, the day
// it was finished: set again when it goes out). The first Disk Lab's own record, 1.0 to 1.14.3, is at /disk-lab-old/changelog.html (that
// Disk Lab itself at /disk-lab-old/ since 2026-12-10, when this one took /disk-lab/).
// Each change: [its kind, what changed], in the visitor's words, in both languages.

export const CHANGES = [
  {
    v: '2.7', date: '2026-12-31',
    ja: [
      ['円盤の物理', '「わずかな電離と衝突」を二つの場面に分けました(全 11 場面)。「電離と再結合」では、電子とイオンができてから、再結合や塵への付着で失われるまでの反応を、拡大鏡で順に示します。「ガスと磁場の結びつき」では、荷電粒子が受けた力が分子へ伝わる仕組みと、結びつきの強さ(エルザッサー数)を、断面とグラフで示します。'],
      ['学習', '拡大鏡の向きを、映している場所と一緒に星のまわりを回る視点にそろえました。星と光は常に左にあり、軌道を進む向きは画面の奥です。その場所が軌道のどこにあっても、円盤を回して見ても、拡大鏡の中の向きと光は変わりません。円盤を見下ろす角度を変えたときだけ、拡大鏡の中も同じだけ傾きます。'],
      ['ご意見', '不具合の報告、機能の要望、質問などを、画面の上の「ご意見」から送れるようになりました。画像も 3 枚まで付けられます。送った内容の控えは、お使いのブラウザーに残ります。']
    ],
    en: [
      ['Physics of the disk', '“Weak ionization and collisions” is now two scenes (eleven in all). In “Ionization and recombination”, the magnifier shows, one reaction at a time, how electrons and ions form and how they are lost by recombination or on dust. “Coupling of gas and magnetic field” explains how the force on the charged particles is passed on to the molecules, and shows the strength of the coupling (the Elsasser number) in the cut and in a graph.'],
      ['Learn', 'The magnifier now looks from a viewpoint that goes round the star with the place it shows. The star and its light are always on the left, and the direction of orbital motion is into the picture. The view and the light in it stay the same wherever the place is on its orbit, and when you turn the disk. Only when you change the height from which you look at the disk does the magnifier tilt with it.'],
      ['Feedback', 'You can now send bug reports, requests and questions with “Feedback” at the top of the page, with up to three pictures. A copy of what you send is kept in your browser.']
    ]
  },
  {
    v: '2.6', date: '2026-12-31',
    ja: [
      ['惑星ができるまで', '惑星形成を 18 の段階に分けて、順に説明するようになりました(「学習」)。内容は、円盤の形成と材料、重い円盤の分裂、塵の成長、スノーライン、1 m の壁、微惑星、原始惑星、小石集積、巨大ガス惑星、ギャップの外側の小石の環、惑星の移動、ガスの消失、巨大惑星の軌道の変化、巨大衝突、月の形成、隕石の年代、系外惑星です。各段階は、前の段階の終わりから始まります。段階を移っても、眺める角度はそのまま引き継ぎます。説明は、日本語と英語の講義・講演のスライドでよく使われるものを選びました。段階ごとに、動く絵、小さなグラフ、参考文献があります。「1 / 18」を押すと目次が開きます。大きさや時間は、この模型のガスと温度から計算した目安か、観測の値です。計算していない動きは、文の中に模式図と書いています。説明の途中でも円盤を回転できます。説明は円盤の標準の設定で行い、終了すると、元の設定、惑星、切り口、視点に戻ります。途中で「発表」を始めると、矢印キーで段階を移動できます。'],
      ['円盤の物理', '「学習」に、円盤のガスが星へ降着する仕組みを説明する 10 の場面を加えました。角運動量の受け渡し、磁気回転不安定性(MRI)、乱流による降着、円盤風の加速、円盤風駆動降着、わずかな電離と衝突、オーム散逸、ホール効果、両極性拡散、円盤の領域を扱います。非理想 MHD 効果の場面では、電子・イオン・分子のどれが磁力線と一緒に動くかを、拡大鏡で比べられます。各場面に、動く絵、グラフ、参考文献があります。映像として再生する(約 2 分)ことも、「発表」で使うこともできます。学習のメイン画面の「惑星形成」「円盤の物理」で切り替えます。'],
      ['内側の高温の乱流域', '星の近くの、高温で乱流のある領域の外縁を、降着率から決めるようにしました(Wang et al. 2026 の局所計算を参考にした目安)。最初の設定では約 0.2 au です。これまでは、乱流の加熱だけで 1000 K になる半径(約 0.7 au)でした。その外側では、低温で乱流のない状態に徐々に移り、ガスは赤道面から離れた層を通って降着します。0.3 au の赤道面の温度は、約 1490 K から約 375 K に下がります。1 au の温度とスノーラインは変わりません。降着率が 1.4 × 10⁻⁸ M☉/年 以下では、領域の縁がダストの内縁より内側になるため、表示しません。領域の中の磁場は、乱流に見合う強さとしました(ガスの圧力が磁気圧の 1/(3α) 倍。最初の設定では 33 倍)。「モデル」の降着率とレバーアーム λ を決める半径(約 0.7 au)は変えず、名前を「基準半径」にしました。「学習」の MRI と乱流の場面は、この領域の中(0.14 au)に移しました。'],
      ['非理想 MHD の切り口', '「切り口」に「非理想 MHD」を加えました。磁場とガスのずれを起こす 3 つの効果のうち、場所ごとに最も強いものを色で示します。模型の密度、温度、電離度から計算しています。'],
      ['電離度の修正', '電離度の計算で、分子のイオンと金属のイオンを分けました。以前は金属のイオンだけで計算していたため、X線が主に電離する上層の電子が、最大で数百倍多くなっていました。電離源の切り口の明るさと等高線が変わります。およそ 20 au より内側の赤道面付近の値は、ほとんど変わりません。'],
      ['ガスの厚み', 'ギャップ、小石の環、小石集積の停止、ガスの密度、電離度の計算に使うガスの厚みを、温度から決まる値にしました(5.2 au で半径の 3.8 %)。絵の円盤は、これまでどおり厚く描きます(同 6.8 %)。これまでは、一部の計算に絵の厚みを使っていました。星の光と紫外線の経路や、小石の環の幅は、今も絵の厚みで決めています。最初の設定(10 au の木星質量の惑星)では、ギャップが 6〜14 au から 3〜17 au に広がり(ガスが半分以下になるのは 6〜14 au)、底のガスの面密度が、惑星がない場合の 8 % から 0.4 % に減り、小石の環が 14 au から 15 au に移ります。ギャップの壁は、底と上端に角のない形にしました。壁の傾きは、数値計算で測られたガスの回転のずれ(Yun et al. 2019)を目安に調整します。隣り合う惑星が近く、ギャップが重なるときは、底がつながった一つの広いギャップとして計算します。これまでは、それぞれのギャップで残るガスの割合を掛け合わせていました。惑星の間に残るガスの量は不確かです。ギャップの外では、赤道面のガスの密度が、1〜20 au で約 1.7〜2 倍になります(ギャップの底では、面密度が減るので、これまでの約 10 分の 1 です)。小石集積を止める質量の目安は、5.2 au で地球の約 11 倍です(「学習」ではこれまで約 9 倍)。絵の小石の環の濃さは、惑星の質量、ギャップの深さ、圧力の極大の高さで決まります。極大の圧力が、そのすぐ内側の最も低い圧力とほとんど変わらないときは、環は薄くなります。粘性が最初の設定のままなら、5.2 au の惑星では、この質量を超えると環が現れはじめ、地球の約 40 倍ではっきりします(これまでは、約 50 倍から現れ、約 190 倍ではっきりしました)。'],
      ['拡大鏡', '円盤の絵では小さすぎて見えないものを、段階ごとに丸い拡大鏡で表示します。円盤の上の白い輪の中を、同じ時刻に近くから見た図です。付着する塵、向かい風を受ける岩、小石の集団からできる微惑星、小石を取り込む原始惑星、溶けた地球と月になる破片、地球に落ちる隕石とその断面などを表示します。拡大鏡の中の向きは、円盤の向きに合わせて変わります。雲の収縮とガスの消失の段階では、反対に、遠くから見た図を表示し、現在の画面の範囲を四角い枠で示します。押すと大きくなります。円盤、グラフ、拡大鏡の白い輪は、同じものを示しています。'],
      ['映像で見る', '18 の段階を、最初から最後まで続けて再生できます(約 4 分半)。「学習」の「映像で見る」か、段階のカードの「続けて再生」を押すと始まります。再生中は操作の部品を隠し、題と短い文だけを下に表示します。再生中も、一時停止、別の段階への移動、円盤の回転ができます。「詳しく」を押すと、その段階のグラフと解説を読めます。空白キーで一時停止し、左右の矢印キーで段階を移動します。'],
      ['学習のメイン画面', '「学習」を押すと、円盤のまわりに 18 の段階が時間の順に並びます。絵を押すと、その段階の説明に移ります。絵を指すと、その段階で追う場所を円盤の上に示します。最後の段階の後には、まとめの場面を加えました。'],
      ['望遠鏡の分解能', '観測の見え方で、ぼかしに使う望遠鏡を選べるようになりました。ミリ波は、ALMA の最長基線(0.015″、おうし座の距離で 2.1 au)から探査観測(0.12″)までの 4 つです。可視光、中間赤外、ガス輝線にもそれぞれ 3〜4 つあります。建設中の ELT の分解能も選べます。'],
      ['円盤の半径', '「モデル」を「円盤」「惑星」「円盤風」「周囲」の 4 つに分け、円盤の半径を最初に置きました。半径は 10〜300 au で変えられます(これまでは 100 au まで)。動かしている間は、円盤の縁を破線の輪で示し、縁が画面に収まるように視点を遠ざけます。ガスの質量と Toomre の Q も表示します。惑星は、円盤の半径の 2/3 までの軌道に置けるようになりました(最初の設定では、これまでと同じ 20 au まで)。'],
      ['天の川銀河までの縮尺', '円盤から天の川銀河の全体まで、続けて縮小と拡大ができるようになりました。遠ざかると、エンベロープ、分子雲コア、フィラメント、分子雲、太陽の近くの分子雲、天の川銀河の順に見えます。分子雲は、可視光の暗い雲に、濃い塵が出すサブミリ波の光(橙色)を重ねて描いています。雲の形は模式図で、実在の雲とは異なります。太陽の近くの雲までの距離には、測定値を使っています(Zucker et al. 2020)。「場所」に「分子雲コア」「分子雲」「太陽の近傍」「天の川銀河」を加えました。'],
      ['太陽系', '絵の中の「太陽系」の名前を押すと、現在の太陽系まで近づきます。惑星は、今日の平均黄経の位置にあります。「円盤へ戻る」を押すと円盤に戻ります。「場所」からも選べます。'],
      ['ストリーマー', '分子雲コアから円盤へ落ちる、細長いガスの流れ(ストリーマー)を描きました。星の重力だけを受けて落ちるガスの軌道をもとにした模式図です。長さ、幅、濃淡のむらは、電波で観測された例を参考にしました。「表示」か「モデル」の「周囲」で消せます。'],
      ['プロプリッド', '「モデル」の「周囲」で、円盤を大質量星の近くに置けるようになりました。紫外線を受けた円盤からガスが流れ出し、電離前線と尾ができます。電離前線の半径は、大質量星までの距離と、円盤から流れ出すガスの量から計算します。遠ざかると、星団と電離領域が見えます。電離領域の光は、大質量星までの距離に合わせて変わります。計算した電離前線が円盤より小さくなる設定では、前線を描きません。「場所」にも加えました。'],
      ['スノーラインと惑星', 'スノーラインを、断面が示す赤道面の温度が 160 K になる半径に引くようにしました。惑星のギャップは赤道面の温度を変えるので、スノーラインは、惑星を置く場所によって内側にも外側にも動きます(この模型で木星質量の惑星を 1.15 au に置くと、1.15 au から 1.35 au へ)。160 K になる半径が複数あるときは、代表の一つを示します。縮尺の目印と「モデル」の数字は、この半径に従います。小石が氷を持つかどうかは、それぞれの半径の赤道面の温度で決まります。'],
      ['場所の説明', '「場所」の「惑星」「ミリ波で見る」「円盤の内部の温度」の説明は、現在の設定に合わせて変わるようになりました。惑星がギャップや小石の環を作らない設定では、そう表示します。「円盤の内部の温度」には、赤道面がその上のどの層よりも高温になる、最も外側の半径を、模型の温度から求めて表示します(最初の設定では約 0.2 au)。縮尺の「スノーライン」と「乱流域の縁」の目印も、現在の半径に合わせて動きます。'],
      ['見え方と切り口', 'ガス輝線の見え方で、ガスが星を回る速さを、星の重力とガスの圧力のつり合いから求めるようにしました。ギャップの内側の縁では遅く、外側の縁では速くなります(最初の設定の赤道面で、ケプラー速度の 96 % から 104 %)。ガスの回転、小石が受ける向かい風、小石の環の位置、「学習」の圧力のグラフは、同じ圧力から求めます。半径を 30 au より大きくした円盤は、ガス輝線、可視光、中間赤外、小石、切り口のどれでも、円盤の縁まで描きます。可視光の明るさは、円盤の大きさに合わせて決めます。物理量の切り口では、星のすぐ近くの磁気圏と星へ落ちるガスを灰色で示し、その量を計算していないことを凡例に表示します。深いギャップに明るい塊が出る不具合を直しました。「モデル」の「円盤風」には、外縁のガスが音速より速く流れ込む必要がある設定のとき、そのことを表示します。'],
      ['ガス輝線の分子', 'ガス輝線の見え方で、円盤のどこに分子があるかを、その上にあるガスの量と温度から決めるようにしました。上にあるガスが少ない高さでは、分子は紫外線で壊れます。低温の所では、分子は塵に凍りつきます(約 19 K で半分、17 K 以下ですべて)。これまでは、ガスの密度だけで決めていました。最初の設定の惑星のギャップは、赤道面まで分子が残るので、以前より明るく見えます(ギャップの中心で、積分強度が約 1.6 倍)。ずっと深いギャップでは、上にあるガスが足りず、分子が残りません(たとえば、木星の 3 倍の質量の惑星を 15 au に置き、ギャップの粘性 α を 10⁻⁵ にしたとき)。半径の大きい円盤を真横から見ると、凍った赤道面をはさんで、上下に明るい層が見えます。惑星の波は、軌道の外側ではガスを外向きに、内側では内向きに押します(これまでは、どちらも外向きでした)。押す速さは、弱い波の理論から求めます。その場所の温度から決まる音速に、波で密度が何倍になるかの自然対数を掛けた値です。波は、公転方向の速さも変えます。惑星のすぐ近く(ヒル半径とガスの厚みの大きいほうまで)では、波の速さを加えていません。これまでは、絵の厚みから決めた音速の半分に、密度の増加の割合を掛けていました(半分という係数は仮定でした)。波で密度が 2 倍になる所までなら、10 au の赤道面で、押す速さはこれまでの約 0.8〜1.1 倍です。「波を強調」や視点の距離では変わりません。ガスは、場所ごとに一つの速度と温度を持つものとして計算します(円盤、風、エンベロープのガスの、質量での平均)。降着層のガスが内側へ流れる速さは、その場所の音速までとしました(最初の設定のギャップでは、1.17 km/s から 0.475 km/s になり、設定した降着率の約 6 割を運びます。残りの流れは、この輝線では描いていません)。平均速度の図の黒い所は、輝線が弱く、速度を表示していない所です。'],
      ['エンベロープと切り口', '落下するガス(エンベロープ)の密度を、円盤の面の上で計算し直しました。これまでは、面の上だけ密度が大きすぎました(70 au で 14 倍、500 au で 26 倍)。大質量星の近くに置いた円盤は、エンベロープがないものとして、電離と切り口を計算します。片側だけが強い円盤風では、弱い側のエンベロープの量を、その側で計算します。温度の切り口のスノーラインは、160 K の等温線として引きます。非理想 MHD の切り口では、仮定した磁場が 1 μG より弱くなる外側を灰色で示し、凡例にそう表示します。電離源の見え方では、切り口がないときも、円盤風とエンベロープを、その場所の電離源の色で示します。半径の大きい円盤の「領域」の切り口では、エンベロープの色を、エンベロープのガスがある所だけに塗ります(これまでは、円盤の外側の薄いガスにも塗っていました)。学習の「惑星の軌道の移動」のグラフは、設定を変えても線と点が枠に収まります。'],
      ['論文との照合', '18 の段階と「場所」の絵、グラフ、文を、論文と講義のスライドと照合し、修正しました。計算ではない動き、複数ある見積もりの一つを使った数値、研究者の間で意見が分かれている事柄は、文の中にそう書いています。「円盤の物理」の 10 場面も、同じように照合して修正しました。乱流の強さの観測、宇宙線が主に電離する範囲、太陽系の巨大惑星の移動、巨大ガス惑星ができる条件、プロプリッドの大きさについての文は、2026 年までの論文に合わせて直しました。惑星を、ギャップの式が数値計算で確かめられた範囲の外に置くと、「モデル」の「惑星」にそう表示します。ギャップの壁に、ガスの比角運動量が外向きに減る所があるときも、表示します(そこでは、流れが不安定になるおそれがあります)。隣り合う惑星のギャップが重なるときは、惑星の間に残るガスの量が不確かなことを表示します。'],
      ['文章', '画面の文章を、平易な表現に書き直しました。引用の表記例も改めました。']
    ],
    en: [
      ['How planets form', 'Planet formation is now described in eighteen stages (under Learn): the formation and material of the disk, the fragmentation of a massive disk, dust growth, the snow line, the metre barrier, planetesimals, protoplanets, pebble accretion, gas giants, the ring of pebbles outside a gap, planet migration, the loss of the gas, changes in the giant planets’ orbits, giant impacts, the formation of the Moon, dates from meteorites, and exoplanets. Each stage begins where the previous one ends, and the viewing angle is carried over. The explanations are those often used in lecture and talk slides in Japanese and English. Each stage has a moving picture, a small graph and references. Press “1 / 18” to open the contents. Sizes and times are either observed values or estimates calculated from this model’s gas and temperature. Where a motion is not calculated, the text says that it is schematic. The disk can be rotated at any time. The disk has its standard settings meanwhile. At the end, the previous settings, planets, cut and view are restored. If you start presenting during the stages, the arrow keys move between them.'],
      ['The physics of the disk', 'Learn now has ten scenes on how the gas of a disk accretes onto the star: the exchange of angular momentum, the magnetorotational instability (MRI), accretion by turbulence, the launching of a disk wind, wind-driven accretion, weak ionization and collisions, Ohmic dissipation, the Hall effect, ambipolar diffusion, and the regions of the disk. In the scenes on non-ideal MHD, the magnifier shows which of the electrons, ions and molecules move with the field lines. Each scene has a moving picture, a graph and references. The scenes can be played as a video (about two minutes) or used in Talk. Choose between “Planet formation” and “Physics of the disk” on the main screen of Learn.'],
      ['The hot, turbulent inner zone', 'The hot, turbulent zone near the star now ends at a radius set by the accretion rate (an estimate guided by the local simulations of Wang et al. 2026): about 0.2 au with the first settings. Until now it ended where the heating by turbulence alone gives 1000 K (about 0.7 au). Farther out, the disk gradually changes to the cold state without turbulence, and the gas accretes through layers away from the midplane. The midplane at 0.3 au cools from about 1490 K to about 375 K. The temperature at 1 au and the snow line are unchanged. At accretion rates of 1.4 × 10⁻⁸ M☉/yr and below, the edge of the zone would lie inside the dust’s inner rim, and the zone is not shown. The magnetic field in the zone is now as strong as its turbulence takes (the gas pressure is 1/(3α) times the magnetic pressure, 33 times with the first settings). The radius at which the accretion rate and the lever arm λ are set under Model (about 0.7 au) is unchanged, and is now called the reference radius. The scenes of the MRI and of turbulence in Learn were moved into the zone (0.14 au).'],
      ['Non-ideal MHD cut', '“Non-ideal MHD” was added to Cut. It shows in colour which of the three effects that let the magnetic field slip through the gas is the strongest at each place. It is computed from the density, temperature and ionization of the model.'],
      ['Ionization corrected', 'The calculation of the ionization now treats molecular ions and metal ions separately. Before, it had metal ions only, and the upper layer ionized mainly by X-rays had up to several hundred times too many electrons. The brightness and the contours of the ionization cut have changed. Values near the midplane inside about 20 au are nearly the same.'],
      ['Gas thickness', 'The gas thickness used to calculate gaps, the ring of pebbles, the end of pebble accretion, the gas density and the ionization is now the one given by the temperature (3.8 % of the radius at 5.2 au). The disk in the picture is drawn as thick as before (6.8 %). Until now, some calculations used the thickness of the picture. The paths of starlight and ultraviolet light and the width of the ring of pebbles still follow the thickness of the picture. With the first settings (a Jupiter-mass planet at 10 au), the gap widens from 6–14 au to 3–17 au (the gas is reduced to half or less from 6 to 14 au), the surface density of the gas at its bottom falls from 8 % to 0.4 % of what it would be without the planet, and the ring of pebbles moves from 14 au to 15 au. The walls of a gap now have no corners at their foot and at their top. Their slope is adjusted with the deviation of the gas’s rotation measured in simulations as a guide (Yun et al. 2019). When two neighbouring planets are close and their gaps overlap, the two are calculated as one wide gap with a continuous bottom. Until now, the fractions of gas left by the two gaps were multiplied. The amount of gas left between the planets is uncertain. Outside gaps, the gas density at the midplane is about 1.7 to 2 times higher from 1 to 20 au (at the bottom of the gap, where the surface density has fallen, it is about a tenth of what it was). The mass that we take to stop pebble accretion is about 11 Earth masses at 5.2 au (about 9 in Learn until now). In the picture, how strong the ring of pebbles is depends on the mass of the planet, on the depth of its gap and on the height of the pressure maximum. The ring is faint when the pressure at the maximum is hardly above the lowest pressure just inside it. With the viscosity of the first settings, the ring of a planet at 5.2 au begins to appear above this mass and is clear at about 40 Earth masses (until now it appeared from about 50 and was clear at about 190).'],
      ['Magnifier', 'For each stage, a round magnifier shows what is too small to see in the picture of the disk. It shows the inside of the white ring on the disk from close up at the same moment. Examples are dust sticking together, a rock in the headwind, planetesimals forming from a group of pebbles, a protoplanet collecting pebbles, the molten Earth and the debris that becomes the Moon, and a meteorite that falls to the Earth and its cut surface. The contents of the magnifier turn with the disk. For the collapse of the cloud and the loss of the gas, it shows a view from farther away instead, with a frame around the area of the main view. Press it to enlarge it. The white rings on the disk, in the graph and around the magnifier mark the same thing.'],
      ['Watch as a video', 'The eighteen stages can be played in order from start to end (about four and a half minutes). Press “Watch video” under Learn, or “Play all stages” on the card of a stage. During playback the controls are hidden, and only a title and a short text are shown at the bottom. You can pause, move to another stage or rotate the disk at any time. “Read more” opens the graph and the text of the current stage. The space bar pauses and resumes, and the left and right arrow keys move between stages.'],
      ['Main screen of Learn', 'Under Learn, the eighteen stages now stand round the disk in order of time. Selecting a picture opens the explanation of that stage. Pointing at it shows on the disk the place that the stage follows. A closing scene was added after the last stage.'],
      ['Telescope resolution', 'In the observed looks, the telescope whose resolution blurs the picture can be selected. At millimetre wavelengths there are four, from the longest baselines of ALMA (0.015″, 2.1 au at the distance of Taurus) to a survey (0.12″). Visible light, the mid-infrared and the gas line have three or four each. The ELT, now under construction, is included.'],
      ['Disk radius', 'The Model panel is now divided into Disk, Planets, Wind and Surroundings, and the radius of the disk comes first. It can be set from 10 to 300 au (up to 100 au before). While it changes, a dashed ring marks the edge of the disk, and the view moves back so that the edge stays in the picture. The gas mass and Toomre’s Q are also shown. Planets can be placed on orbits out to two thirds of the disk radius (20 au at the initial setting, as before).'],
      ['Out to the Milky Way', 'The view can now be zoomed continuously between the disk and the whole Milky Way Galaxy. Moving away from the disk, the envelope, the cloud core, the filament, the molecular cloud, the clouds near the Sun and the Galaxy appear in turn. A molecular cloud is drawn dark, as in visible light, with the submillimetre light of its dense dust laid over it in orange. The shapes of the clouds are schematic and differ from any real cloud. The distances to the clouds near the Sun are measured ones (Zucker et al. 2020). “Cloud core”, “Molecular cloud”, “Near the Sun” and “Milky Way” were added to Places.'],
      ['Solar System', 'Select the name “Solar System” in the picture to move to the Solar System as it is today. The planets are at their mean longitudes for the day. “Back to the disk” returns to the disk. It can also be chosen in Places.'],
      ['Streamers', 'Streamers, narrow flows of gas that fall from the cloud core onto the disk, are now drawn. They are schematic, based on the orbits of gas falling under the gravity of the star alone. Their lengths, widths and uneven brightness follow examples observed at radio wavelengths. They can be hidden under Show, or under Surroundings in the Model panel.'],
      ['Proplyd', 'Under Surroundings in the Model panel, the disk can be placed near a massive star. Ultraviolet light drives gas off the disk, and an ionization front and a tail form. The radius of the front is calculated from the distance to the massive star and the rate at which the disk loses gas. From farther away, the star cluster and the ionized nebula can be seen. The light of the nebula follows the distance to the massive star. Where the calculated front would lie inside the disk, no front is drawn. It was also added to Places.'],
      ['Snow line and planets', 'The snow line is now drawn where the midplane temperature shown on the cut is 160 K. A planet’s gap changes the temperature of the midplane, so the snow line moves inwards or outwards, depending on where the planet is (in this model, from 1.15 au to 1.35 au for a Jupiter-mass planet at 1.15 au). Where the midplane is at 160 K at several radii, one of them is marked. The mark on the scale and the number under Model follow this radius. Whether pebbles carry ice follows the midplane temperature at each radius.'],
      ['Texts of Places', 'The texts of “The planet”, “Appearance at millimetre wavelengths” and “Temperature inside the disk” in Places now follow the current settings. They say so when a planet opens no gap or has no ring of pebbles. “Temperature inside the disk” gives the outermost radius at which the midplane is hotter than every layer above it, taken from the model’s temperature (about 0.2 au with the first settings). The marks “Snow line” and “Edge of the turbulent zone” on the scale also move with the current radii.'],
      ['Looks and cuts', 'In the gas line look, the speed at which the gas orbits the star now follows from the balance between the star’s gravity and the gas pressure. It is slower at the inner edge of a gap and faster at the outer edge (96 % to 104 % of the Keplerian speed at the midplane with the default settings). The gas’s rotation, the headwind on the pebbles, the place of the ring of pebbles and the pressure graph in Learn now follow from the same pressure. A disk with a radius above 30 au is now drawn out to its edge in the gas line, visible light, the mid-infrared, the pebbles and the cuts. The brightness in visible light is set to the size of the disk. On the cut of a quantity, the magnetosphere and the gas falling onto the star are shown in grey, and the key says that the quantity is not computed there. Bright lumps that appeared in deep gaps were fixed. Under Model, the Wind tab now says when the settings would need the gas at the edge of the disk to flow inward faster than sound.'],
      ['The molecule of the gas line', 'In the gas line look, where the disk has the molecule now follows from the amount of gas above a place and from its temperature. At heights with little gas above, ultraviolet light destroys the molecule. In cold gas the molecule freezes onto the grains (half of it at about 19 K, all of it at 17 K and below). Before, the density of the gas alone decided it. The gap of the default planet keeps the molecule down to the midplane, so it looks brighter than before (about 1.6 times the integrated intensity at its centre). A much deeper gap has too little gas above its midplane, and the molecule does not survive there (for example with a planet of three Jupiter masses at 15 au and a gap viscosity α of 10⁻⁵). A large disk seen edge-on shows bright layers above and below a frozen midplane. The wave of a planet now pushes the gas outward outside the orbit and inward inside it (until now, outward on both sides). The speed follows from the theory of weak waves. It is the sound speed given by the temperature at that place, times the natural logarithm of the factor by which the wave raises the density. The wave also changes the speed along the orbit. Close to the planet (within its Hill radius or the thickness of the gas, whichever is larger) no speed of the wave is added. Until now, the speed was half a sound speed that came from the thickness of the picture, times the fraction by which the density increases (the factor of a half was an assumption). Where the wave no more than doubles the density, the push at the midplane at 10 au is now about 0.8 to 1.1 times the earlier one. It does not change with the emphasis of the waves or with the distance of the view. The gas has one velocity and one temperature at each place (the means by mass over the gas of the disk, the wind and the envelope). The accretion layers flow inward no faster than the sound speed where they are (in the gap of the first settings, 0.475 km/s where it was 1.17 km/s, which carries about six tenths of the accretion rate that is set; the rest of the flow is not drawn in this line). Black in the map of the mean velocity marks where the line is too faint for a velocity to be shown.'],
      ['The envelope and the cuts', 'The density of the infalling gas (the envelope) was computed again on the plane of the disk. Before, it was too large on the plane alone (14 times at 70 au, 26 times at 500 au). A disk placed near a massive star is now treated as having no envelope when the ionization and the cuts are computed. With a wind that is strong on one side only, the amount of envelope on the weak side is computed for that side. The snow line on the temperature cut is drawn as the 160 K contour. On the non-ideal MHD cut, the outer region where the assumed magnetic field is weaker than 1 μG is shown in grey, and the key says so. In the ionization look, the wind and the envelope have the colours of the sources of ionization at each place, without a cut too. On the regions cut of a large disk, the colour of the envelope is now painted only where the envelope has gas (until now it was also painted on the thin gas beyond the disk’s edge). The graph of “Planet migration” under Learn keeps its line and points inside the frame when the settings change.'],
      ['Comparison with papers', 'The pictures, graphs and texts of the eighteen stages and of Places were compared with papers and lecture slides, and corrected. The text says so where a motion is not calculated, where a number is one of several estimates, and where researchers disagree. The ten scenes of the physics of the disk were compared and corrected in the same way. The texts on the observed strength of turbulence, on where cosmic rays ionize the most, on the migration of the giant planets of the Solar System, on when a gas giant forms and on the sizes of proplyds now follow the papers up to 2026. When a planet is placed outside the range in which the formulas for gaps were tested against simulations, Planets under Model says so. It also says so when the wall of a gap has a place where the gas’s specific angular momentum decreases outward (the flow there may be unstable). When the gaps of neighbouring planets overlap, it says that the amount of gas left between them is uncertain.'],
      ['Texts', 'The texts on the page were rewritten in plainer language. The example citation was also revised.']
    ]
  },
  {
    v: '2.5', date: '2026-12-31',
    ja: [
      ['電離源', '円盤のガスを電離しているものを、色で表示できるようになりました。「見え方」と「切り口」の「電離源」を選ぶと、遠紫外線、X 線、宇宙線、短寿命の放射性核種、熱のうち、その場所で最もよく効くものの色で塗ります。宇宙線は、さまざまな向きに飛ぶ短い線で描きます。星の遠紫外線と X 線は波形の矢印で描き、矢印が届いた所からは、散乱された分が小さな波になって円盤の内部へ広がります。²⁶Al の崩壊は小さな火花、熱電離は動く高温のガスと、閃光から飛び出す電子で描きます。線と矢印は、ガスに止められるにつれて薄くなります。遠紫外線、X 線、宇宙線が届く深さの目安は、細い破線で示します。これらの動きは、「表示」の「電離源の動き」で消せます。色の明るさは電離度(ガス 1 分子あたりの電子の数)で、模型の密度と温度から計算します。'],
      ['オープニング', '太陽系の場面を長くしました。水星から火星まで、次に海王星までの全体が、惑星の名前と軌道とともに画面に収まります。'],
      ['磁力線', '内側の、熱で電離した乱流の領域では、円盤の中の磁力線を乱れた形で描きます。'],
      ['温度', '重い惑星が開けたギャップの中は、星の光が深くまで届きます。最初の設定では、10 au の赤道面が、惑星がない場合より約 16 K 高温になります。'],
      ['切り口', '「スノーライン」の名前を、上から見た環と、断面で水が昇華する 160 K の線の両方に付けました。円盤の外側の色は、円盤のガスが薄くなってエンベロープに替わる所までにしました(これまでは円盤のない所まで塗っていました)。領域の図では、ホール効果の働く層を描かないことにしました。'],
      ['操作', '矢印キーで、注視点を上下左右に動かせます。回転は Shift と矢印キーです。'],
      ['探針', '触れた場所の数値を読む「探針」を廃止しました。温度などの値は、「切り口」の色と凡例で確認できます。']
    ],
    en: [
      ['Ionization', 'The page can now show what ionizes the gas of the disk. “Ionization” under Look and under Cut colours each place by its strongest source: far ultraviolet, X-rays, cosmic rays, short-lived radionuclides or heat. Cosmic rays are drawn as short lines in various directions. The star’s far ultraviolet and X-rays are drawn as wavy arrows, and from where they arrive, the scattered part spreads into the disk as small waves. Decays of ²⁶Al are drawn as small sparks, and thermal ionization as moving hot gas with electrons released from flashes. Lines and arrows fade as the gas stops them. Thin broken lines show roughly how deep the far ultraviolet, the X-rays and the cosmic rays reach. “Sources in motion” under Show turns all of these off. The brightness is the electron fraction (the number of electrons per gas molecule), calculated from the density and temperature of the model.'],
      ['Opening', 'The scene of the Solar System is longer. The planets from Mercury to Mars, and then all eight out to Neptune, fit in the view with their names and orbits.'],
      ['Field lines', 'In the inner turbulent region, where heat ionizes the gas, the magnetic field lines inside the disk are drawn in a disordered shape.'],
      ['Temperature', 'Inside a gap opened by a massive planet, starlight reaches deeper. In the default settings, the midplane at 10 au is about 16 K warmer than it would be without the planet.'],
      ['Cut', 'The snow line is now labelled both on the ring seen from above and on the cut, along the 160 K line where water ice sublimates. The colours of the disk now end where its gas becomes thin and changes into the envelope (they used to continue where there is no disk). The map of regions no longer shows the layer where the Hall effect acts.'],
      ['Controls', 'The arrow keys move the centre of the view. Shift with the arrow keys rotates it.'],
      ['Probe', 'The probe, which showed the values at a selected point, was removed. The temperature and other quantities are shown by the colours and the key under Cut.']
    ]
  },
  {
    v: '2.4', date: '2026-12-24',
    ja: [
      ['オープニング', '地球の夜の街明かり、天の川銀河の星の集まりと暗い筋、おうし座の雲の細い筋を描くようになりました(細部は想像です)。最後に現れる円盤は、そのまま操作できます。'],
      ['模型の絵', '円盤の内側と外側を色で分け、星に照らされた面の陰影をはっきりさせました。ジェットは、中心に細い明るい部分をもつ形にしました。星の近くでは、星の磁力線と、それに沿って落ちるガスの経路を描いています。円盤の中へ横から入ったときも画面が真っ暗にならず、環やギャップがガスを透かして見えます。'],
      ['動き', '円盤を回転している間も、時計を動かしている間も、細かい模様が消えなくなりました。見え方や切り口を変えると、前の絵から次の絵へ滑らかに切り替わります。'],
      ['見え方', '可視光、中間赤外、ミリ波では、星の近くから遠くまで、どの距離でも円盤の波やギャップが見えます。見るものが画面にない場合(望遠鏡の分解能より表示範囲が狭い、選んだ速度のガスがない、視点がガスの中にある)は、見える場所へ移動するボタンを表示します。'],
      ['惑星', '惑星の周りの円盤を温度に応じた色にし、離れて見ても実際の大きさで表示するようにしました(これまでは光の点に変わっていました)。「惑星」と「ミリ波」は、最初の画面と同じ 10 au の惑星を表示します。惑星を置けない場所では理由を表示し、追加した惑星はすぐに編集できます。'],
      ['名前', 'ギャップ、小石の環、デッドゾーンなど、説明に出てくるものの名前を絵の中に表示します。名前を押すと、その対象がよく見える場所に移動し、解説が開きます。ブラウザーの「戻る」で元の視点に戻ります。'],
      ['場所と解説', '場所を絵から選べます。解説の右下の「次へ」で、九つの場所を順に見られます。見え方や切り口を変えると、解説もその内容に替わります。'],
      ['操作', '「見え方」で、真上、斜め、真横の視点を切り替えられます。携帯電話では、解説やパネルを開くと円盤が空いた側へ移動します。解説やパネルは、下へスワイプすると閉じます。探針は主な値を先に表示し、詳しい数値はボタンで開きます。小石だけを隠すこともできます。'],
      ['モデル', 'モデルパネルのつまみを動かしている間も、絵が変わるようになりました(これまでは手を止めた後でした)。近くで見ている惑星の軌道を変えると、視点も一緒に移動します。風と降着の関係を設定画面で確認できます。明るい星の周りでスノーラインが途中から平らになる不具合と、円盤の半径を変える順番によって小石の集まる位置が変わる不具合を修正しました。'],
      ['読み込みと保存', '最初の絵が表示されるまでの時間を短縮しました。初めて開くときや、携帯電話の回線で特に短くなります。画像の保存中は進み具合を表示します。場面を読み込んだ後も、元の一覧に戻せます。模型を動かせない端末には、現在の模型の静止画と解説を表示します。動画の書き出しは休止しています。'],
      ['修正', '円盤のガスに重なっていた細かい縞、4 分の 1 の切り口の左に出ていた黒い三角、星の周りの円い縁をなくしました。磁力線は、切り口で滑らかになり、円盤を横から見ても途中で切れなくなりました。「円盤の内部の温度」から移動するときに暗くなる不具合も修正しました。']
    ],
    en: [
      ['Opening', 'The opening now shows city lights on the night side of the Earth, star clusters and dark lanes in the Milky Way, and thin filaments in the Taurus clouds (the fine details are imagined). The disk that appears at the end can be operated directly.'],
      ['The model’s picture', 'The inner and outer disk are distinguished by colour, and the shading of the surfaces lit by the star is clearer. The jet has a narrow bright core. Near the star, the star’s magnetic field lines and the paths of the gas falling along them are drawn. When the view enters the disk from the side, the screen no longer becomes black, and the rings and gaps are visible through the gas.'],
      ['Motion', 'Fine detail no longer disappears while the disk is rotated or the clock is running. When the look or the cut is changed, the picture changes smoothly to the next one.'],
      ['Looks', 'In visible light, in the mid-infrared and at millimetre wavelengths, the waves and gaps of the disk are visible at every distance, from near the star to far away. When there is nothing to see in the view (the field of view is smaller than the telescope’s resolution, there is no gas at the selected velocity, or the viewpoint is inside the gas), a button moves to a place where there is.'],
      ['Planets', 'The disk around a planet is coloured by temperature and is shown at its real size from farther away (it used to change into a point of light). “Planet” and “Millimetre” show the same planet at 10 au as the first view. Where a planet cannot be placed, the reason is shown. A new planet can be edited at once.'],
      ['Names', 'The picture shows the names of things mentioned in the texts, such as the gap, the pebble ring and the dead zone. Selecting a name moves to a place where it is easy to see and opens its description. The browser’s Back button returns to the previous view.'],
      ['Places and texts', 'Places can be selected by picture. “Next” at the lower right of each text goes through all nine places in order. When the look or the cut is changed, the text changes accordingly.'],
      ['Controls', 'Face-on, oblique and edge-on views can be selected under Look. On a phone, the disk moves to the free side when a text or a panel is open, and swiping down closes it. The probe shows the main values first, and a button opens the details. Pebbles can be hidden separately.'],
      ['Model', 'The picture now changes while a slider in the Model panel is moved (it used to change after the slider stopped). When the orbit of a planet seen from close up is changed, the view moves with it. The settings show how the wind and the accretion are related. Two faults were fixed: the snow surface became flat partway out around bright stars, and the position where pebbles gather depended on the order in which the disk’s radius was changed.'],
      ['Loading and saving', 'The first picture appears sooner, especially on a first visit and on a mobile connection. Progress is shown while an image is saved. The previous list of scenes can be restored after a list is loaded. Devices that cannot run the model show still images and texts of the present model. Video export is suspended.'],
      ['Fixes', 'Removed the fine stripes over the gas of the disk, the black triangle to the left of the quarter cut, and the round edge around the star. The field lines are smooth on the cut and no longer break off when the disk is seen from the side. The view no longer becomes dark when leaving “Temperature inside the disk”.']
    ]
  },
  {
    v: '2.3', date: '2026-12-10',
    ja: [
      ['見え方', '観測の見え方に、「望遠鏡の分解能でぼかす」スイッチを追加しました(最初はオフ)。おうし座の距離 140 pc にある円盤を、可視光は VLT/SPHERE(0.04″)、中間赤外は JWST/MIRI(0.33″)、ミリ波は ALMA(0.035″)、ガス輝線は ALMA(0.15″)の分解能で表示します。右下の円はビームの大きさです。'],
      ['オープニング', '最初の設定で開いたときは、毎回オープニングから始まるようにしました(これまでは初回だけ)。いつでもスキップできます。'],
      ['修正', 'オープニングの後、右の縮尺の目盛りと名前が上端に重なる不具合を修正しました。オープニングの終わりに同じ計算を繰り返さないようにしました。']
    ],
    en: [
      ['Looks', 'Added a “Blur to the telescope’s resolution” switch to the observed looks (off at first). It shows a disk at the distance of Taurus, 140 pc, at the resolution of VLT/SPHERE (0.04″) in visible light, JWST/MIRI (0.33″) in the mid-infrared, ALMA (0.035″) at millimetre wavelengths and ALMA (0.15″) in the gas line. The circle at the lower right is the size of the beam.'],
      ['Opening', 'When the page is opened with the default settings, it now always starts with the opening (it used to do so only on the first visit). The opening can be skipped at any time.'],
      ['Fixes', 'After the opening, the ticks and names of the scale on the right no longer overlap at its top. The same calculation is no longer repeated at the end of the opening.']
    ]
  },
  {
    v: '2.2', date: '2026-12-10',
    ja: [
      ['画面', 'パネルとドックを Liquid Glass の質感に変えました。文字を載せる面と小さな操作の部品で、2 段階のガラスを使い分けています。右上のボタンを一つにまとめ、ドックでは、開いているパネルを丸い印で示します。ボタンは押すと少し大きくなり、パネルは押したボタンから開きます。携帯電話では、パネルを画面の端から離して表示します。スイッチとスライダーの形も変えました(対応するブラウザーでは、小さな操作の部品の縁がわずかに屈折します)。'],
      ['画質', '表示パネルで、静止した絵の画質を 4 段階(低・中・高・最高)から選べるようにしました。保存する画像と動画にも適用され、設定はこの端末に保存されます。'],
      ['オープニング', '円盤の半径、円盤風、表示の設定を変えてから「オープニングを見る」を押したときも、最後の場面が現在の模型にそのままつながるようにしました。'],
      ['省電力', 'タブが表示されていない間は描画を止めます。時計を動かしたまま操作がないときは、しばらくすると自動で休止し、触れると再開します。時計だけが動いている間のフレーム数を抑え、GPU の負荷と電池の消費を減らしました。'],
      ['ページ', 'アドレスを /disk-lab/ に変更しました(これまでの /disk-lab-next/ へのリンクも、このページを開きます)。前の版の Disk Lab は、/disk-lab-old/ で開けます。'],
      ['修正', '同じタブでリンクを開き直したときや履歴を戻ったときに、視点だけでなく、見え方、切り口、惑星、物理量もリンクのとおりに切り替わるようにしました。解像度の異なる画面へウィンドウを移したときの表示と、発表中に拡大した縮尺の目盛りのずれを修正しました。ブラウザーの保存領域が使えない設定でも動くようにし、GPU リソースの解放を改善しました。']
    ],
    en: [
      ['Interface', 'The panels and the dock now have a Liquid Glass finish, with two kinds of glass: one for surfaces with text and one for small controls. The tools at the top right are joined into one, and a round mark in the dock shows which panel is open. Buttons become slightly larger when pressed, and a panel opens from the button that was pressed. On phones, the panel is shown away from the edges of the screen. The switches and sliders have a new shape (in browsers that support it, the edges of small controls refract slightly).'],
      ['Quality', 'The quality of the still picture can be selected from four levels (Low, Medium, High, Max) in the Show panel. It also applies to saved images and videos and is stored on this device.'],
      ['Opening', 'When “Watch the opening” is pressed after the disk’s radius, the wind or the display settings have been changed, the last scene now connects directly to the current model.'],
      ['Power', 'Drawing stops while the tab is hidden. When the clock is running without any input, it pauses automatically after a while and resumes at the next input. The frame rate is limited while only the clock is moving, which reduces the GPU load and battery use.'],
      ['Page', 'The address is now /disk-lab/ (links to /disk-lab-next/ also open this page). The first Disk Lab can be opened at /disk-lab-old/.'],
      ['Fixes', 'When a link is opened again in the same tab, or when going back in the history, the look, cut, planets and physical values now change as well as the view. The display is correct after the window is moved to a screen with a different resolution, and the marks of the enlarged scale stay aligned while presenting. The page works when browser storage is blocked, and it releases GPU resources more reliably.']
    ]
  },
  {
    v: '2.1', date: '2026-12-10',
    ja: [
      ['オープニング', '初めて開いたときに、約 26 秒のオープニングを表示するようにしました。地球から太陽系、天の川銀河へ離れた後、おうし座の生まれたばかりの星に近づきます。いつでもスキップできます。場所パネルの「オープニングを見る」でもう一度見られます(「動きを減らす」設定では静止画です)。'],
      ['切り口', '切った円盤をドラッグで回転できるようにしました(切り口は円盤と一緒に回ります)。断面に色を塗らずにモデルを切る「切るだけ」を追加しました。切り口の色を少し透過させ、割合を切り口パネルのつまみで変えられるようにしました。スノーラインは、温度の切り口だけに表示します。4 分の 1 の切り口で左の面がちらつく不具合を修正しました。'],
      ['モデル', 'モデルパネルの「物理量」で、円盤の半径を変えられるようにしました(10〜100 au)。エンベロープの空洞を、円盤風の外側まで開いた椀形にしました(これまでは、遠くから見ると天井の平らな形でした)。見え方「モデル」のエンベロープの明るさを半分にしました。'],
      ['操作', 'パネルを半透明にしました(開いたままでも絵の色が見えます)。見え方パネルに、注視点を星に戻す「既定」を追加しました。時計を 1.2 倍の速さにしました。'],
      ['文章', 'ツアーの説明を書き直しました。'],
      ['ページ', '左上のサイトの印と名前から、サイトに戻れるようにしました。版と、この更新履歴を表示します。']
    ],
    en: [
      ['Opening', 'On a first visit, an opening of about 26 s is shown. The view moves away from the Earth through the Solar System and the Milky Way, and then approaches a newborn star in Taurus. It can be skipped at any time. “Watch the opening” in the Places panel shows it again (as still images when “reduce motion” is on).'],
      ['Cut', 'The cut disk can be rotated by dragging (the cut turns with the disk). “Cut only” was added, which cuts the model without colouring the faces. The colours of the cut are slightly transparent, and a slider in the Cut panel changes this. The snow line is shown only on the temperature cut. The left face of the quarter cut no longer flickers.'],
      ['Model', 'The radius of the disk can be changed under Physics in the Model panel (10–100 au). The cavity of the envelope now has a bowl shape that opens beyond the disk wind (from far away it used to have a flat top). The envelope is half as bright in the Model look.'],
      ['Controls', 'The panels are translucent, so the colours of the picture are visible under an open panel. A Default button in the Look panel centres the view on the star. The clock runs 1.2 times faster.'],
      ['Texts', 'The texts of the tour were rewritten.'],
      ['Page', 'The mark and name at the top left link back to the site. The version and this record of updates are shown.']
    ]
  },
  {
    v: '2.0', date: '2026-12-08',
    ja: [
      ['作り直し', 'Disk Lab を最初から作り直した最初の版です。物理モデルは前の版(1.14.3)と同じで、描き方と画面を新しくしました。'],
      ['内容', '九つの場所とツアー、五つの見え方、切り口と探針、惑星と物理量、時間、場面と発表、画像と動画の保存、リンクと QR コードがあります。前の版のリンクと場面も開けます。']
    ],
    en: [
      ['Rebuilt', 'This is the first version of the rebuilt Disk Lab. The physical model is the same as in the earlier version (1.14.3), and the drawing and the interface are new.'],
      ['Contents', 'Nine places and a tour, five looks, cuts and a probe, planets and physical values, time, scenes and presenting, saving of images and videos, links and QR codes. Links and scenes from the earlier version can also be opened.']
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
