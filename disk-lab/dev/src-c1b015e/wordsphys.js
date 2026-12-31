// The words of "the physics of the disk", the other part of Learn (places.js PROCESSES; story.js), in both languages: words.js takes them into its story.
// more: what it adds to the words by stage (stages, mark, tag, inside, lens, plots); disk: what it has in place of the words of "how planets form" (story.js wordsOf).
// n: the model's numbers (story.js storyNumbers), yr: a time in years, for reading.

const JA = {
  more: {
    stages: {
      spin: { title: '降着と角運動量',
        lead: (n) => `ガスが星へ近づくには、角運動量を失う必要があります。10 au から 1 au までの移動で、約 ${n.lost} % を失います。`,
        text: (n) => `円盤のガスは、星の重力と遠心力がほぼつり合った状態で回っています。軌道を回るガスの角運動量(単位質量あたり)は、軌道半径の平方根に比例します。角運動量が変わらなければ、ガスは同じ半径を回り続けます。10 au のガスが 1 au まで移動するには、約 ${n.lost} % の角運動量を、ほかのガスへ渡すか、円盤の外へ運び出す必要があります。若い星の多くには、1 年に太陽質量の 100 億分の 1 から 1000 万分の 1 のガスが降着しています。分子の衝突による粘性は小さく、この降着を説明できません。何が角運動量を運ぶかは、円盤の進化を考えるうえで中心となる問題です。次の場面から、有力な二つの仕組みである磁気回転不安定性と円盤風を説明します。絵では、内側への移動を実際よりはるかに速く描いています。`,
        src: 'Lynden-Bell & Pringle 1974; Balbus & Hawley 1998; Lesur et al. 2023' },
      mri: { title: '磁気回転不安定性(MRI)',
        lead: '磁力線でつながった内側と外側のガスは、磁気張力で角運動量を受け渡し、互いに離れていきます。',
        text: '円盤を縦に貫く弱い磁力線が、二つのガスをつないでいるとします。わずかに内側へずれたガス(橙)は速く、外側へずれたガス(青)は遅く回るため、磁力線が引き伸ばされます。磁力線には縮もうとする力(磁気張力)があり、内側のガスを後ろへ、外側のガスを前へ引きます。内側のガスは角運動量を失ってさらに内側へ、外側のガスは角運動量を得てさらに外側へ移動します。すると磁力線がさらに伸び、ずれが大きくなります。これが磁気回転不安定性です。磁場が強すぎず、ガスと磁力線が十分に結びついているときに起こります。最も速く成長する場合、ずれは 1 周で約 110 倍になります。グラフは、二つの質点をばねでつないだ場合の計算です。この計算は、磁力線でつながったガスの動きと同じ式になります。絵では、ずれと磁力線の間隔を実際より大きく描いています。',
        src: 'Balbus & Hawley 1991; Balbus & Hawley 1998' },
      eddy: { title: 'MRI による乱流と降着',
        lead: '不安定性が成長すると乱流になります。乱れた磁場が角運動量を外側へ運び、ガスは内側へ移動します。',
        text: (n, yr) => `磁気回転不安定性が十分に成長すると、磁力線とガスの流れが乱れます。乱れた磁場と流れは、平均すると角運動量を外側へ運びます。その分、ガスは内側へ移動します。乱流の強さは α という値で表します。乱流による粘性を、音速とガスの厚みの積で割った値です。この模型の 10 au のガスが内側へ移動する時間の目安は、α が 0.01 なら約${yr(n.quickIn)}、0.001 なら約${yr(n.midIn)}、0.0001 なら約${yr(n.slowIn)}です。円盤の寿命(数百万年)のうちに降着するには、0.001 程度以上の α が必要です。この模型の 10 au で、1 年に太陽質量の 1 億分の 1 のガスを乱流だけで降着させるには、約 ${n.need8} の α が必要です。1000 万分の 1(この模型の最初の設定)なら、約 ${n.need7} です。円盤のガスが少ないほど、必要な α は大きくなります。一方、円盤の外側で一酸化炭素の輝線の幅を詳しく調べた 6 つの円盤のうち 4 つでは、熱運動以外の動きは音速の 5〜12 % より遅いという結果でした。残りの二つ(おうし座 DM 星とおおかみ座 IM 星)では、音速の 2〜4 割の動きが見つかっています。おうし座 HL 星では、塵が赤道面に薄く集まっていることから、塵を巻き上げる乱流の α は 0.0001 の数倍程度と見積もられました。輝線の幅や塵の厚みから、乱流が運ぶ角運動量が直接わかるわけではありません。それでも、多くの円盤では、乱流のほかにも角運動量を運ぶ仕組みがあると考えられています。絵の渦は模式図です。`,
        src: 'Shakura & Sunyaev 1973; Balbus & Hawley 1998; Pinte et al. 2016; Flaherty et al. 2020; Flaherty et al. 2024; Hardiman et al. 2026; Lesur et al. 2023' },
      sling: { title: '円盤風の加速',
        lead: '円盤と一緒に回る磁力線が回転軸から 30° を超えて傾くと、ガスは遠心力で加速され、円盤の外へ流れ出します。',
        text: '円盤を貫く磁力線は、根元のガスと一緒に回ります。円盤の上の薄いガスは磁力線に沿って動くため、その運動は、回る針金に通した玉の運動と同じ式で計算できます。薄くて冷たい円盤では、磁力線の傾きが回転軸から 30° より小さいと、根元から少しずれたガスは重力で引き戻されます。30° より大きいと、遠心力のほうが強く、ガスは磁力線に沿って加速されます。30° は、根元のガスが流れ出すための条件です。グラフは、重力と遠心力を合わせたエネルギーを、根元との差で表したものです。ガスは、この値が小さくなる向きに加速されます。これは、円盤の厚みとガスの圧力を無視した計算です。原始惑星系円盤では、X線や紫外線で温められた表面のガスの圧力も、風の加速に加わると考えられています(磁気熱的な円盤風)。絵の風は、この模型の磁力線に沿って描いています。',
        src: 'Blandford & Payne 1982; Bai et al. 2016' },
      brake: { title: '円盤風駆動降着',
        lead: '円盤風は、磁力線を通して円盤のガスから角運動量を奪います。乱流が弱くても、ガスは内側へ移動します。',
        text: '磁力線は、回転の遅れた風のガスに引かれて、回転と逆の向きに曲がります。曲がった磁力線の張力は、円盤のガスを後ろへ引いて角運動量を奪い、風のガスを前へ引いて加速します。角運動量を失った円盤のガスは、内側へ移動します。この模型では、星のすぐ近くの乱流域を除いて、約 7 au より内側の降着は、赤道面から離れた薄い層で起こります。その下の赤道面付近では、ガスが内側へ移動する速さは遅くなります。この層は、乱流域のすぐ外で赤道面から離れ、約 7 au で再び赤道面に近づきます。乱流による降着では、角運動量が円盤の中で外側へ渡されるため、円盤は時間とともに広がります。円盤風による降着では、角運動量が円盤の外へ運び出されるため、円盤は広がりません。グラフは、特性半径(ガスの大部分が入る範囲の目安)が 30 au の円盤を例に、α が 0.001 の乱流だけの場合と、円盤風だけの場合を比べた計算です。特性半径が一定でも、観測される円盤の大きさは、ガスが減るにつれて変わることがあります。実際の円盤でどちらが主に働いているかを、円盤の大きさの観測から調べる研究が進められています。',
        src: 'Lynden-Bell & Pringle 1974; Bai & Stone 2013; Mori et al. 2019; Tabone et al. 2022; Trapman et al. 2022' },
      tied: { title: 'わずかな電離と衝突',
        lead: '磁場から力を受けるのは、わずかにある荷電粒子だけです。その力は、衝突によって中性の分子へ伝わります。',
        text: (n) => `円盤のガスは、ほとんど電離していません。この模型の 5 au の赤道面では、電子の数は分子 100 兆個あたり約 ${n.few} 個です。磁場から直接力を受けるのは、電子とイオンなどの荷電粒子だけです。荷電粒子が十分にあれば、その力は衝突によって中性の分子にも伝わり、ガス全体が磁力線と一緒に動きます(拡大鏡の図)。荷電粒子が少ないと、磁力線とガスは別々に動きます。これを非理想 MHD 効果と呼びます。断面の色は、ガスを主に電離しているものを示します。星の近くでは熱です。5 au では、表面から順に、紫外線、X線、宇宙線で、赤道面では短寿命放射性核種(アルミニウム 26 など)です。約 ${n.crOut} au より外側の赤道面では、主に宇宙線です。電子は、イオンと結合したり、塵の表面に付着したりして失われます。グラフの破線は、オーム散逸だけを考えたときに MRI が弱まり始める目安(エルザッサー数 Λ が 1)となる電子の割合です。5 au の赤道面の電子は、その約 ${n.short} 分の 1 です。`,
        src: 'Gammie 1996; Igea & Glassgold 1999; Bai & Goodman 2009; Lesur 2021' },
      ohm: { title: 'オーム散逸',
        lead: '密度の高い所では、電子もイオンも分子と頻繁に衝突し、ガスと一緒に動きます。磁力線はガスに固定されません。',
        text: (n) => `荷電粒子は、磁力線の周りを回ろうとします。分子との衝突で速度が変わるまでに回る角度(ラジアン)の目安を、ホールパラメータ β と呼びます。β が 1 より十分に大きい粒子は磁力線の周りを回り続け、十分に小さい粒子は回る前に衝突して、ガスと一緒に動きます。密度が高いと、電子もイオンも β が 1 より小さくなります。この模型の ${n.at.ohm[0]} au の赤道面では、電子の β は約 ${n.at.ohm[1]}、イオンの β は約 ${n.at.ohm[2]} です。電流は衝突で弱まり、磁場のエネルギーは熱になります。断面の紫は、オーム散逸が最も強い領域です。磁場の散逸が速い所では、円盤の厚みに収まる大きさの MRI は成長しにくくなります(デッドゾーン)。星の近くの赤い領域では、ガスが熱で電離しています。温度が高いほど電離度が上がり、磁場とガスは強く結びつきます。グラフは、三つの効果のどれが最も強いかを、ガスの密度と磁場の強さで表したものです。境界は、塵を含まない 100 K のガスでの目安です。白い線はこの模型の赤道面で、温度や塵の影響があるため、断面での境界の位置とは少し異なります。`,
        src: 'Gammie 1996; Sano & Miyama 1999; Wardle 2007; Lesur 2021' },
      hall: { title: 'ホール効果',
        lead: '中間の密度では、電子は磁力線と一緒に、イオンは分子と一緒に動きます。両者の動きの差が電流になります。',
        text: (n) => `電子はイオンよりはるかに軽く、磁力線の周りを速く回るため、衝突があっても磁力線と一緒に動きます。イオンは回りきる前に分子と衝突し、ガスと一緒に動きます。この模型の ${n.at.hall[0]} au の赤道面では、電子の β は約 ${n.at.hall[1]}、イオンの β は約 ${n.at.hall[2]} です。磁力線は、ガスではなく電子と一緒に動きます。ホール効果だけでは、磁場のエネルギーは熱になりません。また、ほかの二つの効果と違い、結果が磁場の向きで変わります。磁場が円盤の回転軸と同じ向きのとき、円盤の中の磁場は強まりやすく、逆向きのときは弱まりやすいとされます。この模型では、円盤の広い範囲でホール効果が最も強くなります(断面の青緑)。この範囲は、塵の量と大きさ、磁場の強さによって変わります。`,
        src: 'Wardle 2007; Kunz 2008; Lesur et al. 2014; Lesur 2021' },
      ambi: { title: '両極性拡散',
        lead: '密度の低い上層と外側では、電子もイオンも磁力線と一緒に動きます。中性の分子は、別の速さで動きます。',
        text: (n) => `密度が低いと衝突が少なく、電子もイオンも磁力線の周りを回り続けます。この模型の ${n.at.ambi[0]} au で、赤道面からの高さがスケールハイト(ガスの厚みの目安)の 3.7 倍の所では、電子の β は約 ${n.at.ambi[1]}、イオンの β は約 ${n.at.ambi[2]} です。中性の分子は磁場から直接は力を受けず、ときどき起こるイオンとの衝突で引かれるだけです。このため、磁力線と荷電粒子は、中性のガスに対してずれて動きます。その摩擦で、磁場のエネルギーの一部は熱になります。両極性拡散の強い所では、MRI の乱流は弱まるか、起こらなくなります。一方、荷電粒子が十分にある表面近くのガスは、磁力線に引かれて円盤風になります。星から遠く離れた密度の低い所では、赤道面でも両極性拡散が最も強くなるとされます。`,
        src: 'Wardle 2007; Bai & Stone 2013; Lesur 2021' },
      zones: { title: '円盤の領域と降着の仕組み',
        lead: 'この模型では、星の近くで MRI の乱流が、その外側で円盤風が降着を起こすと仮定します。最も強い効果は高さで変わります。',
        text: (n) => `星の近くでは、ガスが熱で電離し、MRI による乱流が起こると考えられています。この高温の状態が続く範囲は、降着率のほか、ガスの面密度、磁場、それまでの温度の変化にもよると考えられています(この模型の最初の設定では、約 0.2 au までと仮定します)。その外側の赤道面付近では、電離度が低く、磁場とガスの結びつきが弱いため、MRI は成長しにくくなります。表面近くでは電離度が上がり、磁場とガスが結びつくため、磁力線に沿って風が流れ出し、ガスから角運動量を奪います。絵は、この考えに沿った模式図です。風が主に働く外側でも、弱い乱流が同時に起こることがあります。実際の円盤のどこで乱流と風のどちらが主に働くかは、まだ確定していません。非理想 MHD 効果のうちどれが最も強いかは、主にガスの密度で決まります。この模型の 1 au では、赤道面の近くでオーム散逸、その上でホール効果、さらに上で両極性拡散が最も強くなります。拡大鏡は、1 au の円盤を縦に見た模式図です。グラフの色は断面と同じで、赤はガスが熱や紫外線で電離している所です。薄い色の部分では、どの効果も弱く、磁場とガスがほぼ一緒に動きます。境界の位置は、塵の大きさ、磁場の強さ、宇宙線の量によって変わります。`,
        src: 'Wardle 2007; Bai & Stone 2013; Mori et al. 2019; Lesur et al. 2023; Wang et al. 2026' }
    },
    mark: { spin: '内側へ移動するガス', mri: '磁力線でつながったガス', eddy: '乱流の中のガス', sling: '磁力線に沿って動くガス', brake: '降着する層のガス', tied: '5 au の赤道面', ohm: '0.8 au の赤道面', hall: '5 au の赤道面', ambi: '5 au の上層', zones: '1 au の断面' },
    tag: { spin: '角運動量の受け渡し', mri: '磁気張力のはたらき', eddy: '乱れた磁力線', sling: '磁力線の傾きと風', brake: '曲がった磁力線', tied: '衝突で伝わる力', ohm: '磁力線に沿う粒子なし', hall: '電子だけが磁力線に沿う', ambi: '電子とイオンが沿う', zones: '高さによる違い' },
    inside: { handed: '角運動量', forward: '外側へ', back2: '内側へ', ahead1: '前へ引く', back1: '後ろへ引く', elec: '電子', ion: 'イオン', neut: '分子', lean: (d) => `${d}°`, topmost: '両極性拡散', between: 'ホール効果', lowest: 'オーム散逸' },
    lens: {
      spin: 'ガスは内側ほど速く、外側ほど遅く回る。外側のガスに角運動量を渡すと、内側へ移動する(模式図)',
      mri: '伸びた磁力線は、内側のガスを後ろへ、外側のガスを前へ引く。二つのガスはさらに離れる(模式図)',
      eddy: '乱れた磁力線と、渦を巻きながら内側へ移動するガス(模式図)',
      sling: '回転軸から 15°、30°、45° 傾いた磁力線とガス。15° では根元に戻り、45° では外へ加速される(運動は計算値)',
      brake: '磁力線は風に引かれて後ろへ曲がり、円盤のガスを後ろへ引く。緑は磁力線に沿って運び出される角運動量(模式図)',
      tied: '磁場とガスが強く結びつく場合の例(5 au の赤道面の結びつきは、これより弱い)。力が分子へ伝わり、ガス全体が磁力線と一緒に動く(模式図)',
      ohm: '電子もイオンも、磁力線の周りを回る前に分子と衝突し、分子と一緒に流れる(模式図。回る速さと衝突の頻度は実際と異なる)',
      hall: '電子は磁力線の周りを回り続け、イオンは分子と一緒に流れる(模式図。回る速さと衝突の頻度は実際と異なる)',
      ambi: '電子もイオンも磁力線の周りを回り続け、分子だけが流れる(模式図。回る速さと衝突の頻度は実際と異なる)',
      zones: '下はどの粒子も分子と流れ、中間は電子だけ、上は電子とイオンが磁力線の周りを回る(高さの割合は模式的)' },
    plots: {
      spin: { title: '軌道半径と角運動量', read: '内側の軌道ほど、角運動量は小さい。', orbit: '軌道半径 (au)', momentum: '角運動量 (1 au で 1)', lose: (p) => `${p} % を失う`, keep: '角運動量が一定の場合' },
      mri: { title: '二つのガスの距離', read: '磁場があると、距離は 1 周で最大約 110 倍になる。', turns: '公転の回数', apart: '半径方向の距離 (最初を 1)', tied: '磁場あり(最も速い場合)', free: '磁場がない場合' },
      eddy: { title: '乱流の強さと降着にかかる時間', read: '乱流が強いほど、ガスは短い時間で降着する。', alpha: '乱流の強さ α', time: '10 au からの時間の目安 (年)', life: '円盤の寿命', need: 'α = 0.001' },
      sling: { title: '磁力線に沿ったエネルギー', read: '30° より傾くと、根元から外へ向かって下がる。', along: '根元からの距離 (根元の軌道半径で 1)', energy: '重力と遠心力のエネルギー (根元で 0)', back: '15°: 根元に戻る', edge: '30°', out: '45°: 外へ加速' },
      brake: { title: '円盤の特性半径の変化', read: '乱流では広がり、円盤風だけでは変わらない。', year: '時間 (100万年)', size: '特性半径 (au)', turbulent: '乱流だけの場合', wind: '円盤風だけの場合' },
      tied: { title: '5 au での電子の割合', read: '赤道面付近の電子は、MRI の目安より少ない。', height: '赤道面からの高さ (模型のスケールハイト)', share: '電子の数 / 分子の数', least: 'オーム散逸だけを考えた\nMRI の目安 (Λ = 1)', slr: '短寿命核種', cosmic: '宇宙線', xray: 'X線', fuv: '紫外線' },
      ohm: { title: '密度・磁場の強さと三つの効果', read: '密度が高いほど、磁力線に沿う粒子が減る。' }, hall: { title: '密度・磁場の強さと三つの効果', read: '電子だけが磁力線に沿うのは、中間の密度。' }, ambi: { title: '密度・磁場の強さと三つの効果', read: '密度が低いと、電子もイオンも磁力線に沿う。' },
      zones: { title: '最も強い非理想 MHD 効果', read: '薄い色の部分では、磁場とガスがほぼ一緒に動く。', orbit: '軌道半径 (au)', height: '高さ (模型のスケールハイト)', ambi: '両極性拡散', hall: 'ホール効果', ohm: 'オーム散逸', hot: '熱', fuv: '紫外線' }
    }
  },
  regimes: { density: '水素原子核の数密度 (cm⁻³)', field: '磁場の強さ (G)', ambi: '両極性拡散', hall: 'ホール効果', ohm: 'オーム散逸' },
  disk: {
    start: '円盤の物理', about: (n) => `円盤のガスが星へ降着する仕組みを ${n} の場面で説明します。MRI、円盤風、非理想 MHD 効果を扱います。`,
    close: { title: 'まとめ', text: '円盤のガスが星へ降着するには、角運動量を失う必要があります。星の近くなど、電離度の高い所では MRI による乱流が、電離度の低い所では主に円盤風が角運動量を運ぶと考えられています。どちらがどこで主に働くかは、まだ確定していません。', play: '最初から再生', back: '円盤に戻る', note: '背景は、この模型の円盤風、ジェット、磁力線' },
    chapters: ['降着の条件', '磁気回転不安定性', '円盤風', '非理想 MHD 効果', '円盤全体'],
    sizes: '。粒子の大きさと、流れの速さは、見やすいように実際と変えて描いています。',
    marks: { keeps: '角運動量が一定のガス', loses: '角運動量を失うガス', momentum: '角運動量', outer: '外側のガス', inner: '内側のガス', line: '磁力線', inward: 'ガス', outward: '角運動量', wind: '円盤風', carried: '運び出される角運動量', dead: '内側への動きが遅いガス', layer: '降着する層', ohm: 'オーム散逸', hot: '熱で電離', hall: 'ホール効果', ambi: '両極性拡散', churn: 'MRI の乱流', fuv: '紫外線', xray: 'X線', cosmic: '宇宙線' }
  }
};

const EN = {
  more: {
    stages: {
      spin: { title: 'Accretion and angular momentum',
        lead: (n) => `To move toward the star, gas must lose angular momentum: about ${n.lost}% of it between 10 au and 1 au.`,
        text: (n) => `The gas in a disk orbits with the star’s gravity and the centrifugal force nearly in balance. The angular momentum of orbiting gas (per unit mass) is proportional to the square root of the orbital radius. If its angular momentum does not change, the gas stays at the same radius. To move from 10 au to 1 au, gas must give about ${n.lost}% of its angular momentum to other gas, or have it carried out of the disk. Many young stars accrete between one ten-billionth and one ten-millionth of a solar mass of gas per year. The viscosity caused by collisions between molecules is too small to explain this. What transports the angular momentum is a central question of disk evolution. The next scenes explain two leading mechanisms, the magnetorotational instability and disk winds. The inward motion is drawn much faster than in reality.`,
        src: 'Lynden-Bell & Pringle 1974; Balbus & Hawley 1998; Lesur et al. 2023' },
      mri: { title: 'The magnetorotational instability (MRI)',
        lead: 'Inner and outer gas joined by a field line exchange angular momentum through magnetic tension, and move apart.',
        text: 'Suppose that a weak field line running vertically through the disk joins two parcels of gas. The parcel displaced slightly inward (orange) orbits faster, and the one displaced slightly outward (blue) orbits slower, so the field line is stretched. A field line has a tension that acts to shorten it. It pulls the inner parcel back and the outer parcel forward. The inner parcel loses angular momentum and moves farther in; the outer parcel gains it and moves farther out. This stretches the field line more, and the displacement grows. This is the magnetorotational instability. It occurs when the field is not too strong and the gas is well coupled to the field. At its fastest, the displacement grows by a factor of about 110 in one orbit. The graph is a calculation for two masses joined by a spring, which obeys the same equations as gas joined by a field line. The displacement and the spacing of the field lines are drawn larger than in reality.',
        src: 'Balbus & Hawley 1991; Balbus & Hawley 1998' },
      eddy: { title: 'Turbulence and accretion by the MRI',
        lead: 'The instability grows into turbulence. The turbulent field carries angular momentum outward, and gas moves inward.',
        text: (n, yr) => `When the magnetorotational instability has fully grown, the field lines and the gas flow become turbulent. On average, the turbulent field and flow carry angular momentum outward, and gas moves inward in return. The strength of the turbulence is given by α, the viscosity caused by turbulence divided by the product of the sound speed and the thickness of the gas. In this model, gas at 10 au moves inward in roughly ${yr(n.quickIn)} if α is 0.01, ${yr(n.midIn)} if it is 0.001, and ${yr(n.slowIn)} if it is 0.0001. To accrete within the lifetime of a disk (several million years), α must be about 0.001 or more. At 10 au in this model, an α of about ${n.need8} is needed to accrete a hundred-millionth of a solar mass of gas per year by turbulence alone. For a ten-millionth (the default of this model), it is about ${n.need7}. The less gas there is in the disk, the larger the α that is needed. However, the widths of carbon monoxide lines from the outer disk have been studied in detail in six disks, and in four of them, motions other than thermal motion were found to be slower than 5–12% of the sound speed. In the other two, DM Tau and IM Lup, motions of 20–40% of the sound speed were found. In HL Tau, dust is concentrated in a thin layer at the midplane, and from this the α of the turbulence that lifts the dust was estimated at a few ten-thousandths. The line widths and the thickness of the dust layer do not directly show how much angular momentum the turbulence carries. Even so, in many disks, something other than turbulence is thought to transport angular momentum as well. The eddies in the picture are schematic.`,
        src: 'Shakura & Sunyaev 1973; Balbus & Hawley 1998; Pinte et al. 2016; Flaherty et al. 2020; Flaherty et al. 2024; Hardiman et al. 2026; Lesur et al. 2023' },
      sling: { title: 'Launching a disk wind',
        lead: 'Where field lines rotating with the disk lean more than 30° from its axis, gas is accelerated outward and leaves the disk.',
        text: 'A field line through the disk rotates with the gas at its foot. The thin gas above the disk moves along the field line, so its motion can be calculated with the same equations as a bead on a rotating wire. In a thin, cold disk, if the field line leans less than 30° from the rotation axis, gravity pulls gas displaced slightly from the foot back to it. If it leans more than 30°, the centrifugal force is stronger and the gas is accelerated along the field line. The angle of 30° is the condition for gas at the foot to flow out. The graph shows the combined energy of gravity and the centrifugal force, relative to the foot. Gas is accelerated in the direction in which this value decreases. The calculation neglects the thickness of the disk and the gas pressure. In protoplanetary disks, the pressure of surface gas heated by X-rays and ultraviolet light is also thought to help accelerate the wind (a magneto-thermal wind). The wind in the picture follows this model’s field lines.',
        src: 'Blandford & Payne 1982; Bai et al. 2016' },
      brake: { title: 'Wind-driven accretion',
        lead: 'The wind removes angular momentum from the disk along field lines. Gas moves inward even with weak turbulence.',
        text: 'The wind lags behind the disk’s rotation and bends the field lines backward. The tension of the bent field lines pulls the disk’s gas back, removing its angular momentum, and pulls the wind’s gas forward, accelerating it. The gas that has lost angular momentum moves inward. In this model, except in the turbulent zone next to the star, accretion inside about 7 au takes place in a thin layer away from the midplane, and the gas at the midplane below it moves inward more slowly. This layer rises away from the midplane just outside the turbulent zone and approaches it again near 7 au. In accretion by turbulence, angular momentum is passed outward within the disk, so the disk spreads with time. In accretion by a wind, angular momentum leaves the disk, so the disk does not spread. The graph compares turbulence alone, with α of 0.001, and a wind alone, for a disk with a characteristic radius of 30 au (a measure of the region that contains most of the gas). Even if the characteristic radius is constant, the observed size of a disk can change as its gas decreases. Observations of disk sizes are being used to study which of the two is more important in real disks.',
        src: 'Lynden-Bell & Pringle 1974; Bai & Stone 2013; Mori et al. 2019; Tabone et al. 2022; Trapman et al. 2022' },
      tied: { title: 'Weak ionization and collisions',
        lead: 'The magnetic field acts only on the few charged particles. Collisions pass the force on to the neutral molecules.',
        text: (n) => `The gas in a disk is hardly ionized. At the midplane at 5 au in this model, there are about ${n.few} electrons for every hundred trillion molecules. Only charged particles, such as electrons and ions, feel the magnetic force directly. If there are enough charged particles, collisions pass the force on to the neutral molecules, and all the gas moves with the field lines (as in the magnifier). If there are too few, the field lines and the gas move separately. These are called non-ideal MHD effects. The colours of the cut show what mainly ionizes the gas: heat near the star, and at 5 au, from the surface down, ultraviolet light, X-rays, cosmic rays and, at the midplane, short-lived radionuclides such as aluminium-26. At the midplane beyond about ${n.crOut} au, it is mainly cosmic rays. Electrons are lost by recombining with ions and by sticking to dust. The dashed line in the graph is a guide to the share of electrons at which the MRI begins to weaken when Ohmic dissipation alone is considered (an Elsasser number Λ of 1). The share of electrons at the midplane at 5 au is about 1/${n.short} of it.`,
        src: 'Gammie 1996; Igea & Glassgold 1999; Bai & Goodman 2009; Lesur 2021' },
      ohm: { title: 'Ohmic dissipation',
        lead: 'In dense gas, both electrons and ions often collide with molecules and move with the gas, not with the field lines.',
        text: (n) => `Charged particles tend to circle around field lines. The angle (in radians) through which a particle turns before collisions with molecules change its velocity is called the Hall parameter, β. Particles with β well above 1 keep circling the field line. Those with β well below 1 collide before they can turn, and move with the gas. In dense gas, β is below 1 for both electrons and ions. At the midplane at ${n.at.ohm[0]} au in this model, β is about ${n.at.ohm[1]} for electrons and ${n.at.ohm[2]} for ions. Collisions weaken the electric current, and magnetic energy becomes heat. Purple in the cut marks where Ohmic dissipation is the strongest effect. Where the field dissipates quickly, the MRI can hardly grow on scales that fit within the thickness of the disk (the dead zone). In the red region near the star, heat ionizes the gas. The hotter the gas, the more it is ionized and the more strongly it is coupled to the field. The graph shows which of the three effects is strongest for a given gas density and field strength. The boundaries are estimates for gas at 100 K without dust. The white line is this model’s midplane. Because of its temperature and dust, the boundaries in the cut are at slightly different places.`,
        src: 'Gammie 1996; Sano & Miyama 1999; Wardle 2007; Lesur 2021' },
      hall: { title: 'The Hall effect',
        lead: 'At intermediate densities, electrons move with the field lines and ions with the molecules. The difference is a current.',
        text: (n) => `Electrons are much lighter than ions and circle the field lines quickly, so they move with the field lines in spite of collisions. Ions collide with molecules before they complete a turn, and move with the gas. At the midplane at ${n.at.hall[0]} au in this model, β is about ${n.at.hall[1]} for electrons and ${n.at.hall[2]} for ions. The field lines move with the electrons, not with the gas. The Hall effect alone does not turn magnetic energy into heat. Unlike the other two effects, its outcome depends on the direction of the field. The field inside the disk tends to be strengthened when it points along the disk’s rotation axis, and weakened when it points the opposite way. In this model, the Hall effect is the strongest over much of the disk (teal in the cut). This region depends on the amount and size of the dust and on the field strength.`,
        src: 'Wardle 2007; Kunz 2008; Lesur et al. 2014; Lesur 2021' },
      ambi: { title: 'Ambipolar diffusion',
        lead: 'In thin gas high up and far out, electrons and ions move with the field lines, and molecules at a different speed.',
        text: (n) => `In low-density gas, collisions are rare, and both electrons and ions keep circling the field lines. At ${n.at.ambi[0]} au in this model, 3.7 scale heights above the midplane (a scale height is a measure of the thickness of the gas), β is about ${n.at.ambi[1]} for electrons and ${n.at.ambi[2]} for ions. Neutral molecules do not feel the magnetic force directly. They are only pulled by occasional collisions with ions. The field lines and the charged particles therefore drift relative to the neutral gas. The friction turns part of the magnetic energy into heat. Where ambipolar diffusion is strong, MRI turbulence is weakened or absent. Near the surface, where there are enough charged particles, the gas is pulled along by the field lines and becomes a disk wind. Far from the star, where the density is low, ambipolar diffusion is thought to be the strongest effect at the midplane as well.`,
        src: 'Wardle 2007; Bai & Stone 2013; Lesur 2021' },
      zones: { title: 'Regions of the disk',
        lead: 'The model assumes accretion by MRI turbulence near the star and by a wind farther out. The strongest effect varies by height.',
        text: (n) => `Near the star, heat ionizes the gas, and the MRI is thought to make it turbulent. How far out this hot state lasts is thought to depend on the accretion rate, and also on the surface density, the magnetic field and the past temperature of the gas (this model assumes about 0.2 au with the first settings). Farther out, near the midplane, the ionization is low and the field is weakly coupled to the gas, so the MRI can hardly grow. Near the surface the ionization is higher and the field is coupled to the gas, so a wind flows out along the field lines and removes angular momentum from the gas. The picture is a schematic view of this idea. Weak turbulence can also be present in the outer disk, where the wind does most of the work. Where in real disks turbulence or a wind is more important is not yet settled. Which non-ideal MHD effect is the strongest depends mainly on the gas density. At 1 au in this model, it is Ohmic dissipation near the midplane, the Hall effect above it, and ambipolar diffusion higher up. The magnifier is a schematic vertical view of the disk at 1 au. The colours of the graph are those of the cut. Red marks gas ionized by heat or ultraviolet light. In the pale areas, all the effects are weak, and the field and the gas move almost together. The boundaries depend on the size of the dust, the field strength and the amount of cosmic rays.`,
        src: 'Wardle 2007; Bai & Stone 2013; Mori et al. 2019; Lesur et al. 2023; Wang et al. 2026' }
    },
    mark: { spin: 'Gas moving inward', mri: 'Gas joined by a field line', eddy: 'Gas in the turbulence', sling: 'Gas moving along a field line', brake: 'Gas in the accreting layer', tied: 'The midplane at 5 au', ohm: 'The midplane at 0.8 au', hall: 'The midplane at 5 au', ambi: 'High above 5 au', zones: 'A vertical slice at 1 au' },
    tag: { spin: 'Passing on angular momentum', mri: 'How magnetic tension acts', eddy: 'Tangled field lines', sling: 'Tilt of the line and the wind', brake: 'Bent field lines', tied: 'Collisions pass on the force', ohm: 'No particle follows the field', hall: 'Only electrons follow it', ambi: 'Electrons and ions follow it', zones: 'Differences with height' },
    inside: { handed: 'angular momentum', forward: 'outward', back2: 'inward', ahead1: 'pulled forward', back1: 'pulled back', elec: 'electron', ion: 'ion', neut: 'molecule', lean: (d) => `${d}°`, topmost: 'ambipolar', between: 'Hall', lowest: 'Ohmic' },
    lens: {
      spin: 'Gas orbits faster farther in and slower farther out. Gas that passes angular momentum outward moves inward (schematic)',
      mri: 'The stretched field line pulls the inner gas back and the outer gas forward. The two move farther apart (schematic)',
      eddy: 'Tangled field lines, and gas that swirls as it moves inward (schematic)',
      sling: 'Gas on field lines that lean 15°, 30° and 45° from the axis. At 15° it returns to the foot; at 45° it is accelerated outward (calculated motion)',
      brake: 'The wind bends the field lines backward, and they pull the disk’s gas back. Green: angular momentum carried away along the lines (schematic)',
      tied: 'An example of gas strongly coupled to the field (at the midplane at 5 au, the coupling is weaker). The force is passed on to the molecules, and all the gas moves with the field lines (schematic)',
      ohm: 'Electrons and ions both collide with molecules before they can circle a field line, and flow with them (schematic; gyration and collision rates differ from reality)',
      hall: 'Electrons keep circling the field lines; ions flow with the molecules (schematic; gyration and collision rates differ from reality)',
      ambi: 'Electrons and ions both keep circling the field lines; only the molecules flow (schematic; gyration and collision rates differ from reality)',
      zones: 'At the bottom all particles flow with the molecules; in the middle electrons circle the field lines, and at the top ions do too (heights are schematic)' },
    plots: {
      spin: { title: 'Orbit and angular momentum', read: 'Closer orbits have less angular momentum.', orbit: 'Orbit (au)', momentum: 'Angular momentum (1 at 1 au)', lose: (p) => `${p}% lost`, keep: 'constant angular momentum' },
      mri: { title: 'Distance between the two parcels', read: 'With a field, it grows up to about 110-fold in one orbit.', turns: 'Orbits', apart: 'Radial distance (initially 1)', tied: 'with a field (fastest case)', free: 'without a magnetic field' },
      eddy: { title: 'Turbulence and accretion time', read: 'The stronger the turbulence, the faster the accretion.', alpha: 'Strength of turbulence α', time: 'Approximate time from 10 au (years)', life: 'Disk lifetime', need: 'α = 0.001' },
      sling: { title: 'Energy along the field line', read: 'Beyond 30°, it falls from the foot outward.', along: 'Distance from the foot (its orbital radius = 1)', energy: 'Energy (0 at the foot)', back: '15°: returns', edge: '30°', out: '45°: accelerated outward' },
      brake: { title: 'Change of the characteristic radius', read: 'It grows with turbulence, and is constant with a wind alone.', year: 'Time (million years)', size: 'Characteristic radius (au)', turbulent: 'turbulence only', wind: 'wind only' },
      tied: { title: 'Share of electrons at 5 au', read: 'Near the midplane there are fewer than the MRI guide.', height: 'Height above the midplane (model scale heights)', share: 'Electrons / molecules', least: 'Ohmic dissipation alone:\nMRI guide (Λ = 1)', slr: 'radionuclides', cosmic: 'cosmic rays', xray: 'X-rays', fuv: 'far UV' },
      ohm: { title: 'Density, field strength and the three effects', read: 'The denser the gas, the fewer particles follow the field.' }, hall: { title: 'Density, field strength and the three effects', read: 'Only electrons follow the field at intermediate density.' }, ambi: { title: 'Density, field strength and the three effects', read: 'At low density, electrons and ions both follow the field.' },
      zones: { title: 'The strongest non-ideal MHD effect', read: 'In the pale areas, field and gas move almost together.', orbit: 'Orbit (au)', height: 'Height (model scale heights)', ambi: 'Ambipolar', hall: 'Hall', ohm: 'Ohmic', hot: 'heat', fuv: 'far UV' }
    }
  },
  regimes: { density: 'Number density of hydrogen nuclei (cm⁻³)', field: 'Field strength (G)', ambi: 'Ambipolar', hall: 'Hall', ohm: 'Ohmic' },
  disk: {
    start: 'Physics of the disk', about: (n) => `How gas in the disk accretes onto the star, in ${n} scenes: the MRI, disk winds and non-ideal MHD effects.`,
    close: { title: 'Summary', text: 'Gas must lose angular momentum to accrete onto the star. Turbulence driven by the MRI is thought to transport it where the gas is well ionized, such as near the star, and mainly disk winds where it is not. Which of them is more important in which region is not yet settled.', play: 'Play from the start', back: 'Back to the disk', note: 'Background: this model’s disk wind, jet and field lines' },
    chapters: ['What accretion requires', 'Magnetorotational instability', 'Disk winds', 'Non-ideal MHD effects', 'The whole disk'],
    sizes: '. The sizes of the particles and the speeds of the flows are changed from reality to make them visible.',
    marks: { keeps: 'gas with constant angular momentum', loses: 'gas losing angular momentum', momentum: 'angular momentum', outer: 'outer gas', inner: 'inner gas', line: 'field line', inward: 'gas', outward: 'angular momentum', wind: 'disk wind', carried: 'angular momentum carried away', dead: 'gas moving inward slowly', layer: 'accreting layer', ohm: 'Ohmic', hot: 'ionized by heat', hall: 'Hall', ambi: 'ambipolar', churn: 'MRI turbulence', fuv: 'ultraviolet', xray: 'X-rays', cosmic: 'cosmic rays' }
  }
};
// (the three graphs of the regimes are one, with a place of its own ringed in each)
for (const L of [JA, EN]) for (const id of ['ohm', 'hall', 'ambi']) Object.assign(L.more.plots[id], L.regimes);
export const PHYS_WORDS = { ja: JA, en: EN };
