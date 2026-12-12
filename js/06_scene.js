"use strict";
/* ===== 06 scene: catalog, elements, behaviors, picking ===== */
const GROUPS = { rock: '바위·지형', fish: '물고기', sea: '바다 생물', bird: '새', plant: '식물', fac: '시설·표지', res: '자원·과거' };
const K = (o) => Object.assign({ mat: 0, anim: 0, animP: [0, 0, 0, 0], two: 0, gloss: 0.1, alpha: 1, emis: 0, skirt: 0, beh: 'static', n: 1, spread: 0, s: 1, r: 1, label: false }, o);
const R_ = (name, where, desc, fact, shape, o = {}) => K(Object.assign({ name, group: 'rock', icon: '🪨', where, desc, fact, shape, mat: 1, skirt: 1, beh: 'rock', label: true, place: 'sea' }, o));
const KINDS = {
  gate: R_('독립문바위', '동도 동쪽 바다', '바위 가운데가 문처럼 뻥 뚫려 있어요. 서울에 있는 독립문과 닮아서 독립문바위라는 이름이 붙었어요.', '파도가 아주 오랜 시간 바위의 약한 부분을 깎아 내면 이렇게 구멍 뚫린 바위 문(해식아치)이 생겨요.', 'gate'),
  candle: R_('촛대바위', '서도 동쪽 바다', '촛불을 꽂는 촛대처럼 가늘고 높게 솟아 있어요. 장군처럼 늠름하다고 해서 장군바위라고도 불러요.', '파도가 바위 둘레를 깎고 단단한 부분만 기둥처럼 남은 바위를 시스택(해식주)이라고 해요.', 'candle'),
  threecaves: R_('삼형제굴바위', '서도 북동쪽 바다', '바위에 굴이 세 개 뚫려 있어서 삼형제굴바위라고 불러요.', '파도가 바위 틈을 계속 때리면 틈이 점점 넓어져 굴(해식동굴)이 돼요.', 'threecaves'),
  tanggeon: R_('탕건봉', '서도 북쪽', '옛날 선비들이 갓 아래에 쓰던 모자인 탕건을 닮은 봉우리예요.', '바위 표면에 세로로 갈라진 틈이 많아 기둥을 여러 개 세워 놓은 것처럼 보여요.', 'tanggeon'),
  elephant: R_('코끼리바위', '서도 서쪽 바다', '코끼리가 바다에 코를 담그고 물을 마시는 모습처럼 보여요.', '코와 몸통 사이의 구멍도 파도가 깎아서 만든 거예요.', 'elephant'),
  face: R_('얼굴바위', '동도 남동쪽 바다', '옆에서 보면 사람의 옆얼굴처럼 보여요. 이마, 코, 턱을 찾아보세요.', '같은 바위도 보는 방향에 따라 모양이 달라 보여요. 화면을 돌려서 확인해 보세요!', 'face'),
  fan: R_('부채바위', '동도 남쪽 바다', '쫙 펼친 부채처럼 얇고 넓게 펼쳐진 바위예요.', '부챗살처럼 보이는 줄무늬는 바위가 쪼개지고 깎이며 생겼어요.', 'fan'),
  chicken: R_('닭바위', '동도 북서쪽 바다', '닭이 알을 품고 앉아 있는 모습을 닮았어요.', '머리, 볏, 몸통, 꼬리를 찾아보세요.', 'chicken'),
  whetstone: R_('숫돌바위', '동도 서쪽 바다', '칼을 가는 숫돌처럼 층층이 쌓인 바위예요. 옛날에 실제로 칼을 가는 데 썼다고 전해져요.', '층층이 보이는 무늬는 화산재와 돌 부스러기가 차곡차곡 쌓여서 생긴 층이에요.', 'whetstone'),
  gaje: R_('가제바위', '서도 북서쪽 바다', '물 위로 낮고 넓적하게 드러난 바위예요. 예전에 강치(바다사자)들이 올라와 쉬던 곳이에요.', '가제는 강치를 부르던 울릉도 사투리예요.', 'gaje'),
  bochal: R_('보찰바위', '서도 남서쪽 바다', '뾰족뾰족한 바위에 거북손이 많이 붙어 살아요. 울릉도 사람들은 거북손을 보찰이라고 불렀어요.', '거북손은 거북의 발을 닮은 동물로 따개비의 친척이에요.', 'bochal'),
  peninsula: R_('한반도바위', '동도 북동쪽', '바위 모양이 한반도를 닮았다고 해서 붙은 이름이에요.', '독도에는 생김새를 따서 이름 붙인 바위가 아주 많아요.', 'peninsula'),
  rock: R_('바위', '독도 바다', '파도에 깎인 바위예요.', '독도는 동도·서도와 89개의 작은 부속 섬으로 이루어져 있어요.', 'generic', { label: false }),

  damsel: K({ name: '자리돔', group: 'fish', icon: '🐟', mesh: () => FISH.damsel(), anim: 1, animP: [9, 14, 0.035, 0], beh: 'school', n: 40, spread: 5, s: 1.6, r: 0.25, where: '독도 바닷속 곳곳', place: 'water', desc: '손가락만 한 작은 물고기로 수백 마리가 떼를 지어 다녀요. 꼬리 쪽에 흰 점이 있어요.', fact: '독도 바닷속에서 가장 흔하게 볼 수 있는 물고기 중 하나예요.' }),
  bluedam: K({ name: '파랑돔', group: 'fish', icon: '🐠', mesh: () => FISH.blue(), anim: 1, animP: [10, 18, 0.03, 0], beh: 'school', n: 14, spread: 3, s: 1.5, r: 0.2, gloss: 0.3, where: '동도 남쪽 바다', place: 'water', desc: '몸은 파랗게 빛나고 배와 꼬리는 노란 작은 물고기예요.', fact: '원래 따뜻한 남쪽 바다에 사는 물고기예요. 독도에서 보이는 것은 바다가 따뜻해지고 있다는 신호예요.' }),
  hump: K({ name: '혹돔', group: 'fish', icon: '🐟', mesh: () => FISH.hump(), anim: 1, animP: [4, 4, 0.08, 0], beh: 'swim', n: 2, spread: 12, s: 1, r: 0.6, where: '바위 굴 근처', place: 'water', desc: '이마에 커다란 혹이 볼록 튀어나온 물고기예요. 1m 가까이 자라요.', fact: '자라면서 이마의 혹이 점점 커져요. 낮에는 바위 굴에 숨어 있기도 해요.' }),
  stone: K({ name: '돌돔', group: 'fish', icon: '🐟', mesh: () => FISH.stone(), anim: 1, animP: [6, 7, 0.05, 0], beh: 'swim', n: 4, spread: 10, s: 1, r: 0.35, where: '바위가 많은 바다', place: 'water', desc: '몸에 굵은 검은 줄무늬가 있는 물고기예요.', fact: '튼튼한 이빨로 성게나 소라 껍데기도 부숴 먹어요.' }),
  squid: K({ name: '오징어', group: 'sea', icon: '🦑', mesh: squidMesh, anim: 5, animP: [3, 0.02, 0, 0], beh: 'swim', n: 6, spread: 14, s: 2.2, r: 0.3, gloss: 0.4, where: '독도 주변 바다', place: 'water', desc: '다리가 10개인 바다 동물이에요. 몸 끝의 지느러미로 헤엄쳐요.', fact: '독도 주변 바다는 오징어가 많이 잡히는 좋은 어장이에요. 위험하면 먹물을 뿜고 도망가요.' }),
  shrimp: K({ name: '독도새우', group: 'sea', icon: '🦐', mesh: shrimpMesh, beh: 'patch', n: 12, spread: 3, s: 2.2, r: 0.2, gloss: 0.4, where: '깊고 차가운 바다 밑', place: 'seabed', desc: '도화새우, 물렁가시붉은새우, 가시배새우 등을 함께 부르는 이름이에요. 붉은 몸에 흰 무늬가 있어요.', fact: '독도 주변의 깊고 차가운 바다에서 사는 귀한 새우예요.' }),
  urchin: K({ name: '성게', group: 'sea', icon: '🟣', mesh: urchinMesh, beh: 'patch', n: 16, spread: 4, s: 1.6, r: 0.15, where: '바닷속 바위 위', place: 'seabed', desc: '온몸이 뾰족한 가시로 덮인 동그란 동물이에요. 해조류를 갉아 먹어요.', fact: '성게가 너무 많아지면 해조류를 다 먹어 치워 바닷속 바위가 하얗게 변하는 갯녹음이 생겨요.' }),
  star: K({ name: '불가사리', group: 'sea', icon: '⭐', mesh: starMesh, beh: 'patch', n: 8, spread: 4, s: 2, r: 0.15, where: '바닷속 바위 위', place: 'seabed', desc: '팔이 다섯 개인 별 모양 동물이에요.', fact: '팔이 잘려도 다시 자라나요. 조개를 벌려서 먹기도 해요.' }),
  abalone: K({ name: '전복', group: 'sea', icon: '🐚', mesh: abaloneMesh, beh: 'patch', n: 6, spread: 3, s: 2.2, r: 0.12, where: '얕은 바다 바위', place: 'seabed', desc: '넓적한 껍데기를 가진 조개 무리예요. 바위에 딱 붙어 미역 같은 해조류를 먹어요.', fact: '껍데기에 줄지어 난 구멍으로 물을 내보내며 숨을 쉬어요.' }),
  conch: K({ name: '소라', group: 'sea', icon: '🐚', mesh: conchMesh, beh: 'patch', n: 6, spread: 3, s: 2.2, r: 0.12, where: '얕은 바다 바위', place: 'seabed', desc: '돌돌 말린 껍데기에 뾰족한 돌기가 난 고둥이에요.', fact: '껍데기는 자라면서 나선 모양으로 점점 커져요.' }),
  cucumber: K({ name: '해삼', group: 'sea', icon: '🥒', mesh: cucumberMesh, beh: 'patch', n: 5, spread: 3, s: 2.2, r: 0.15, where: '바다 밑바닥', place: 'seabed', desc: '울퉁불퉁한 오이처럼 생긴 동물이에요.', fact: '바닥의 찌꺼기를 먹어서 바다를 깨끗하게 하는 바다의 청소부예요.' }),
  mussel: K({ name: '홍합', group: 'sea', icon: '🦪', mesh: musselMesh, beh: 'patch', n: 22, spread: 5, s: 2, r: 0.07, where: '물가 바위', place: 'shore', desc: '검푸른 껍데기를 가진 조개예요. 파도가 치는 바위에 무리 지어 붙어 살아요.', fact: '몸에서 튼튼한 실(족사)을 뽑아 바위에 단단히 붙어 있어요.' }),
  kelp: K({ name: '대황·감태 숲', group: 'plant', icon: '🌿', mesh: () => kelpMesh(true), anim: 3, animP: [0.9, 0.35, 0, 0], two: 1, beh: 'patch', n: 12, spread: 6, s: 1, r: 0.8, where: '수심 5~20m 바위', place: 'seabed', desc: '바닷속에 숲을 이루는 갈색 해조류예요. 물결 따라 하늘하늘 흔들려요.', fact: '바다숲은 물고기의 집이자 알 낳는 곳이에요. 광합성으로 산소도 만들어요.' }),
  tunicate: K({ name: '유령멍게', group: 'sea', icon: '👻', mesh: tunicateMesh, mat: 2, alpha: 0.35, gloss: 0.6, beh: 'patch', n: 10, spread: 2.5, s: 2.2, r: 0.12, where: '바위와 암초', place: 'seabed', desc: '몸이 투명해서 유령처럼 보이는 멍게예요.', fact: '원래 우리 바다에 살지 않던 외래종이에요. 많이 퍼지면 원래 살던 생물의 자리를 빼앗아요.' }),
  hydrate: K({ name: '메탄 하이드레이트', group: 'res', icon: '💎', mesh: hydrateMesh, mat: 3, emis: 0.5, gloss: 0.8, beh: 'plume', s: 1.4, r: 1.6, where: '독도 주변 깊은 바다 밑 (모형)', place: 'seabed', desc: '천연가스가 물과 얼어붙은 얼음 같은 물질로, 불을 붙이면 타서 불타는 얼음이라고 불러요.', fact: '독도 주변 깊은 바다 밑에 약 6억 톤이 묻혀 있을 것으로 추정되는 미래 에너지 자원이에요. 실제로는 수심 2,000m 가까운 곳에 있어요.' }),
  sealion: K({ name: '강치 (과거 복원)', group: 'res', icon: '🦭', mesh: sealionMesh, anim: 6, animP: [1.2, 2, 0.05, 0], beh: 'rest', s: 1, r: 1.1, gloss: 0.35, where: '가제바위 (과거)', place: 'ground', desc: '독도에 수만 마리가 살던 바다사자예요. 지금은 볼 수 없어서 옛 모습을 되살려 보여 줘요.', fact: '일제강점기에 일본 어부들이 가죽과 기름을 얻으려고 마구 잡아서 독도에서 사라졌어요.' }),

  gull: K({ name: '괭이갈매기', group: 'bird', icon: '🕊️', mesh: () => gullMesh(false), anim: 2, animP: [7, 0.16, 0, 0], two: 1, beh: 'fly', n: 14, spread: 38, s: 1.7, r: 0.5, where: '독도 하늘과 절벽', place: 'air', desc: '울음소리가 고양이(괭이)처럼 "냐오~" 들려서 괭이갈매기예요. 부리 끝에 빨간 점과 검은 띠가 있어요.', fact: '봄부터 여름까지 수만 마리가 독도에서 알을 낳고 새끼를 키워요. 독도를 대표하는 새예요.' }),
  gullsit: K({ name: '괭이갈매기 (쉬는 중)', group: 'bird', icon: '🕊️', mesh: () => gullMesh(true), beh: 'patch', n: 14, spread: 14, s: 1.6, r: 0.35, where: '동도 절벽 위', place: 'ground', desc: '절벽 위에서 쉬거나 알을 품고 있는 괭이갈매기예요.', fact: '괭이갈매기는 해마다 같은 곳에 돌아와 둥지를 트는 경우가 많아요.' }),
  petrel: K({ name: '바다제비', group: 'bird', icon: '🐦', mesh: petrelMesh, anim: 2, animP: [10, 0.12, 0, 0], two: 1, beh: 'fly', n: 6, spread: 30, s: 1.6, r: 0.3, where: '서도와 바다 위', place: 'air', desc: '몸이 작고 짙은 갈색인 바다새예요. 제비처럼 날렵하게 바다 위를 날아요.', fact: '독도에서 굴을 파고 알을 낳아요. 낮에는 먼 바다에서 먹이를 찾고 밤에 둥지로 돌아와요.' }),
  egret: K({ name: '황로', group: 'bird', icon: '🦩', mesh: egretMesh, beh: 'patch', n: 3, spread: 4, s: 1.3, r: 0.5, where: '선착장 근처', place: 'ground', desc: '하얀 몸에 머리와 목이 주황빛을 띠는 백로 무리의 새예요.', fact: '독도는 먼 바다를 건너는 철새들이 잠시 쉬어 가는 쉼터예요.' }),

  aster: K({ name: '해국', group: 'plant', icon: '🪻', mesh: () => flowerMesh(col('#b9a0e6'), col('#f0c020'), col('#4a6a3a'), 7, 16, 0.045), anim: 3, animP: [1.6, 0.05, 0, 0], two: 1, beh: 'patch', n: 8, spread: 6, s: 1.6, r: 0.3, where: '바닷가 절벽', place: 'ground', desc: '바닷가 절벽에서 자라는 국화예요. 가을에 연한 보라색 꽃이 피어요.', fact: '거센 바닷바람을 견디려고 땅에 붙은 듯 낮게 자라요.' }),
  sedum: K({ name: '섬기린초', group: 'plant', icon: '🌼', mesh: () => flowerMesh(col('#f4c81c'), col('#e09a10'), col('#3f7a2a'), 9, 5, 0.035), anim: 3, animP: [1.8, 0.04, 0, 0], two: 1, beh: 'patch', n: 6, spread: 5, s: 1.6, r: 0.3, where: '햇볕 드는 바위틈', place: 'ground', desc: '두툼한 잎에 물을 저장하는 식물이에요. 여름에 노란 별 모양 꽃이 피어요.', fact: '울릉도와 독도에서 자라는 식물로, 물이 부족한 바위틈에서도 잘 견뎌요.' }),
  euonymus: K({ name: '독도 사철나무', group: 'plant', icon: '🌳', mesh: shrubMesh, anim: 3, animP: [1.1, 0.06, 0, 0], beh: 'patch', n: 2, spread: 3, s: 1.3, r: 1.2, where: '동도 절벽', place: 'ground', desc: '사계절 내내 잎이 푸른 나무예요. 흙이 거의 없는 절벽에서 100년 넘게 살아왔어요.', fact: '독도에서 가장 오래된 나무로 알려져 있고, 천연기념물 제538호로 지정되었어요.' }),

  quay: K({ name: '독도 선착장', group: 'fac', icon: '⚓', mesh: FAC.quay, beh: 'static', r: 17, label: true, where: '동도 서쪽 바닷가 (서도와 마주 보는 곳)', place: 'sea', desc: '배가 닿는 곳(접안시설)이에요. 독도를 찾은 사람들이 여기서 내려 독도 땅을 밟아요. 선착장에 서면 바다 건너 서도의 주민숙소가 마주 보여요.', fact: '1997년에 완공되었고 길이는 약 80m예요. 500톤급 배까지 댈 수 있지만, 파도가 높으면 배가 닿을 수 없어서 독도 땅을 밟기가 쉽지 않아요.' }),
  guard: K({ name: '독도경비대', group: 'fac', icon: '👮', mesh: FAC.guard, beh: 'static', r: 11, label: true, where: '동도 위쪽', place: 'ground', desc: '독도를 지키는 경찰 경비대원들이 생활하며 근무하는 3층 숙소예요. 선착장에서 계단길과 케이블이 이곳까지 이어져 있어요.', fact: '경비대원들은 24시간 교대로 독도의 바다와 하늘을 지켜요.' }),
  stairs: K({ name: '경비대 가는 계단길', group: 'fac', icon: '🪜', mesh: () => routeMesh('guard'), beh: 'static', r: 6, route: 'guard', label: true, where: '동도 선착장 → 독도경비대 숙소', place: 'ground', desc: '선착장에서 동도 위쪽 독도경비대 숙소까지 이어진 계단길(등반로)이에요. 난간을 잡고 꼬불꼬불 가파른 비탈을 올라가요.', fact: '경비대 등반로는 길이가 약 800m나 돼요. 계단 중간에는 바다를 내려다보는 전망 쉼터도 있어요.' }),
  cable: K({ name: '물자 운반 케이블(삭도)', group: 'fac', icon: '🚡', mesh: cableMesh, beh: 'static', r: 6, cable: true, label: true, where: '동도 선착장 옆 → 경비대 숙소 앞', place: 'ground', desc: '선착장에서 경비대 숙소 앞까지 굵은 쇠줄(케이블)을 걸어 놓고, 운반차에 짐을 실어 끌어올려요. 쌀, 물, 기름처럼 무거운 물자를 계단으로 나르기는 너무 힘들거든요.', fact: '길이 약 300m의 케이블로 한 번에 1.5톤까지 실어 나를 수 있어요.' }),
  cablecar: K({ name: '케이블 운반차', group: 'fac', icon: '🚡', mesh: cablecarMesh, beh: 'static', r: 1.6, place: 'air', game: true, desc: '', fact: '' }),
  seostairs: K({ name: '물골 가는 998계단', group: 'fac', icon: '🪜', mesh: () => routeMesh('seo'), beh: 'static', r: 6, route: 'seo', label: true, where: '서도 주민숙소 뒤 → 물골', place: 'ground', desc: '주민숙소 뒤에서 시작해 서도의 가파른 비탈을 지나 물골까지 이어지는 계단이에요.', fact: '계단이 998개나 되어서 998계단이라고 불러요. 아래에서 올려다보면 회오리처럼 꼬불꼬불해 보여요.' }),
  light: K({ name: '독도 등대', group: 'fac', icon: '🗼', mesh: FAC.light, beh: 'static', r: 8, label: true, where: '동도 꼭대기 부근', place: 'ground', desc: '밤바다를 지나는 배들에게 길을 알려 주는 등대예요.', fact: '1954년에 처음 불을 밝혔어요.' }),
  heli: K({ name: '헬기장', group: 'fac', icon: '🚁', mesh: FAC.heli, beh: 'static', r: 12, label: true, where: '동도 위쪽', place: 'ground', desc: '헬리콥터가 뜨고 내리는 곳이에요.', fact: '배가 닿기 어려운 날에도 헬리콥터로 사람과 물건을 나를 수 있어요.' }),
  house: K({ name: '주민숙소', group: 'fac', icon: '🏠', mesh: FAC.house, beh: 'static', r: 9, label: true, where: '서도 동쪽 바닷가 (동도 선착장 맞은편)', place: 'ground', desc: '독도 주민이 사는 4층 벽돌 건물이에요. 절벽에 바짝 붙어 있고, 앞마당은 작은 서도 선착장이에요. 동도 선착장에서 바다 건너 정면으로 보여요.', fact: '독도에는 주소를 두고 실제로 사는 주민이 있어요. 주소는 경상북도 울릉군 울릉읍 독도리예요.' }),
  flag: K({ name: '태극기', group: 'fac', icon: '🇰🇷', mesh: FAC.flag, anim: 4, animP: [5, 2.2, 0.28, 0], two: 1, beh: 'static', r: 3, where: '동도 선착장과 등대 가는 길', place: 'ground', desc: '독도가 대한민국 땅임을 보여 주는 태극기예요.', fact: '독도의 태극기는 바닷바람을 맞으며 늘 힘차게 펄럭여요.' }),
  post: K({ name: '독도 우체통', group: 'fac', icon: '📮', mesh: FAC.post, beh: 'static', r: 1.2, where: '동도 독도경비대 앞', place: 'ground', desc: '독도에서도 편지를 보낼 수 있는 빨간 우체통이에요.', fact: '독도의 우편번호는 40240이에요.' }),
  inscr: K({ name: '한국령 각석문', group: 'fac', icon: '🪧', mesh: FAC.inscription, beh: 'static', r: 2, where: '동도 독도경비대 숙소 옆 바위', place: 'ground', desc: '바위에 한자로 韓國領(한국령), 즉 한국 땅이라고 새겨 놓았어요.', fact: '1954년 독도의용수비대가 새겼어요. 독도의용수비대는 독도를 지키려고 스스로 모인 사람들이에요.' }),
  territory: K({ name: '영토 표지석', group: 'fac', icon: '🗿', mesh: FAC.territory, beh: 'static', r: 1.8, where: '동도 선착장', place: 'ground', desc: '대한민국 독도라고 새긴 돌 표지석이에요. 선착장에 내려 독도 땅을 밟으면 가장 먼저 만나요.', fact: '이곳이 우리나라 영토임을 알리는 표시예요.' }),
  sign1: K({ name: '도로명판 독도이사부길', group: 'fac', icon: '🪧', mesh: FAC.sign1, beh: 'static', r: 1.6, where: '동도 선착장', place: 'ground', desc: '동도의 도로명은 독도이사부길이에요.', fact: '이사부는 512년 우산국(지금의 울릉도·독도)을 신라 땅으로 만든 장군이에요.' }),
  sign2: K({ name: '도로명판 독도안용복길', group: 'fac', icon: '🪧', mesh: FAC.sign2, beh: 'static', r: 1.6, where: '서도', place: 'ground', desc: '서도의 도로명은 독도안용복길이에요.', fact: '안용복은 조선 숙종 때 일본에 건너가 울릉도와 독도가 조선 땅임을 당당히 밝힌 어부예요.' }),
  spring: K({ name: '물골', group: 'fac', icon: '💧', mesh: FAC.spring, beh: 'static', r: 3, where: '서도 북서쪽', place: 'ground', desc: '서도의 바위틈에서 물이 조금씩 고이는 샘이에요.', fact: '바닷물로 둘러싸인 독도에서 사람이 마실 수 있는 물을 얻을 수 있는 귀한 곳이에요.' }),
  bench: K({ name: '국가기준점', group: 'fac', icon: '📍', mesh: FAC.benchmark, beh: 'static', r: 0.8, where: '동도', place: 'ground', desc: '땅의 위치와 높이를 정확하게 재는 기준이 되는 표시예요.', fact: '지도를 만들 때 이런 기준점을 바탕으로 위치를 재요.' }),
  camera: K({ name: 'KBS 카메라', group: 'fac', icon: '📹', mesh: FAC.camera, beh: 'static', r: 2.5, where: '동도', place: 'ground', desc: '독도의 모습을 찍어 방송으로 보여 주는 카메라예요.', fact: '멀리 있어도 카메라 덕분에 독도의 날씨와 바다를 볼 수 있어요.' }),
  jelly: K({ name: '해파리', group: 'sea', icon: '🪼', mesh: jellyMesh, mat: 2, alpha: 0.55, gloss: 0.5, anim: 5, animP: [2, 0.05, 0, 0], beh: 'swim', n: 7, spread: 9, s: 2.2, r: 0.35, where: '바닷물 위쪽', place: 'water', desc: '우산처럼 생긴 몸을 오므렸다 폈다 하며 떠다니는 동물이에요. 여름이면 독도 바다에서 보름달물해파리를 자주 볼 수 있어요.', fact: '촉수에 독이 있는 해파리도 있으니 바다에서 만나면 만지지 말고 피해야 해요.' }),
  trash: K({ name: '바다 쓰레기', group: 'res', icon: '🧴', mesh: trashMesh, beh: 'static', r: 0.6, place: 'sea', game: true, desc: '', fact: '' }),
  net: K({ name: '버려진 그물', group: 'res', icon: '🕸️', mesh: netMesh, two: 1, beh: 'static', r: 1.6, place: 'water', game: true, desc: '', fact: '' }),
  racer: K({ name: '강치 가이드', group: 'res', icon: '🦭', mesh: () => sealionMesh(true), anim: 6, animP: [3.2, 2, 0.09, 0], beh: 'static', r: 1.1, gloss: 0.35, place: 'water', game: true, desc: '', fact: '' }),
  boat: K({ name: '탐험 보트', group: 'fac', icon: '🚤', mesh: boatMesh, beh: 'boat', two: 1, r: 4.2, gloss: 0.35, label: true, where: '동도 선착장 앞바다', place: 'sea', desc: '독도 둘레를 돌아볼 수 있는 작은 보트예요. 탐험가 모드에서 〈배 타기〉를 누르면 직접 운전할 수 있어요.', fact: '실제로 독도에 가려면 울릉도에서 여객선을 타고 1시간 30분 정도 바다를 건너야 해요.' }),
  alpine: K({ name: '산악회 표석', group: 'fac', icon: '🪨', mesh: FAC.stone, beh: 'static', r: 1, where: '동도 선착장 뒤 절벽 가장자리', place: 'ground', desc: '한국산악회가 독도를 조사하고 세운 표석이에요.', fact: '광복 뒤 여러 차례 독도 학술 조사가 이루어졌어요.' })
};
/* terrain / sea info cards (not elements) */
const AREA_INFO = {
  dongdo: { name: '동도', icon: '⛰️', group: '섬', where: '독도의 동쪽 섬', desc: '높이 약 98.6m의 섬이에요. 서쪽 바닷가에 선착장이 있고, 계단길과 케이블을 따라 올라가면 독도경비대, 등대, 헬기장이 있어요. 도로명은 독도이사부길이에요.', fact: '섬 가운데에는 바닷물과 이어진 깊은 구멍, 천장굴이 있어요.' },
  seodo: { name: '서도', icon: '🏔️', group: '섬', where: '독도의 서쪽 섬', desc: '높이 약 168.5m로 동도보다 높고 가팔라요. 주민숙소와 물골이 있어요. 도로명은 독도안용복길이에요.', fact: '독도는 동도, 서도와 89개의 부속 섬, 모두 91개의 섬으로 이루어져 있어요.' },
  cheonjang: { name: '천장굴', icon: '🕳️', group: '지형', where: '동도 가운데', desc: '동도 한가운데가 깊게 꺼져 바닷물이 들어와 있는 구멍이에요.', fact: '화산섬이 파도에 깎이고 무너지면서 생긴 특별한 지형이에요.' },
  sea: { name: '독도 바다', icon: '🌊', group: '바다', where: '독도 주변', desc: '따뜻한 바닷물(난류)과 차가운 바닷물(한류)이 만나는 곳이에요. 이런 곳을 조경수역이라고 해요.', fact: '조경수역에는 물고기의 먹이인 플랑크톤이 많아서 물고기가 아주 많이 모여요.' },
  seabed: { name: '독도 해저', icon: '🌋', group: '지형', where: '바다 밑', desc: '독도는 바다 밑 화산이 폭발하며 솟아오른 화산섬이에요. 약 460만 년 전부터 250만 년 전 사이에 만들어졌어요.', fact: '물 위로 보이는 독도는 거대한 해저 화산의 꼭대기 부분일 뿐이에요.' }
};

const DEFAULT_ELEMS = [
  ['gate', 339, 0, 93, 0.3], ['candle', -99, 0, 91, 1.2], ['threecaves', -65, 0, -105, 0.4], ['tanggeon', -218, 0, -246, 0.2], ['elephant', -359, 0, 51, 2.6],
  ['face', 290, 0, 166, -0.6], ['fan', 125, 0, 222, 0.15], ['chicken', 49, 0, -91, 2.2], ['whetstone', 49, 0, 144, 0.5], ['gaje', -290, 0, -287, 0.3],
  ['bochal', -380, 0, 112, 1.0], ['peninsula', 271, 0, -104, 0.7],
  ['quay', 60, 1.2, 108, -1.5708], ['guard', 222, 0, 6, 0.3], ['light', 243, 0, 26, 1.1], ['heli', 166, 0, 4, 0.2], ['house', -128, 0, 47, 1.5708],
  ['stairs', 0, 0, 0, 0], ['cable', 0, 0, 0, 0], ['seostairs', 0, 0, 0, 0],
  ['flag', 64, 0, 96, 0.4], ['flag', 205, 0, 41, 0.4], ['post', 220, 0, 19, 0.3], ['inscr', 215, 0, 15, -0.27], ['territory', 62.5, 0, 101, -1.4],
  ['sign1', 63, 0, 116, -1.3], ['sign2', -117, 0, 41, 1.5], ['spring', -307, 0, -164, 0.6], ['bench', 220, 0, -10, 0], ['bench', 59.5, 0, 113, 0],
  ['camera', 226, 0, -15, 2.4], ['alpine', 71, 0, 98, -1.2], ['boat', 37, 0, 106, 1.5708],
  ['gull', 205, 20, 200, 0], ['gull', 60, 28, 150, 0], ['gull', -120, 32, 100, 0], ['gull', -300, 45, -150, 0], ['gull', 300, 24, 20, 0], ['gull', -40, 18, 10, 0], ['gull', -200, 60, -240, 0],
  ['gullsit', 240, 0, 60, 0], ['gullsit', -250, 0, -100, 0], ['gullsit', -200, 0, 20, 0], ['gullsit', 60, 0, 40, 0], ['gullsit', 200, 0, 150, 0], ['gullsit', -300, 0, -40, 0],
  ['petrel', 20, 18, -60, 0], ['petrel', 250, 20, -60, 0],
  ['damsel', 215, -4, 218, 0], ['damsel', 120, -5, 215, 0], ['damsel', -100, -5, 140, 0], ['damsel', -240, -6, 120, 0], ['damsel', 300, -6, 120, 0], ['damsel', 60, -5, -120, 0], ['damsel', -200, -6, -200, 0], ['damsel', -330, -6, -60, 0],
  ['bluedam', 200, -4, 225, 0], ['bluedam', -60, -4, 60, 0], ['hump', -60, -8, -60, 0], ['stone', 190, -6, 222, 0], ['stone', 330, -6, 40, 0], ['squid', 150, -8, 260, 0], ['squid', -300, -9, 80, 0],
  ['jelly', 180, -2, 240, 0], ['jelly', -80, -2, 160, 0], ['jelly', -330, -2, -120, 0], ['jelly', 310, -2, -60, 0],
  ['kelp', 210, 0, 225, 0], ['kelp', -110, 0, 150, 0], ['urchin', 205, 0, 222, 0], ['star', 195, 0, 220, 0], ['shrimp', 150, 0, 250, 0], ['abalone', 215, 0, 212, 0],
  ['damsel', -40, -6, 40, 0], ['damsel', 20, -5, 118, 0], ['damsel', -60, -6, -40, 0], ['damsel', 180, -5, 212, 0], ['bluedam', 255, -5, 214, 0], ['bluedam', -150, -4, 122, 0],
  ['hump', 255, -8, 222, 0], ['hump', -200, -8, 150, 0], ['stone', -150, -6, 125, 0], ['stone', 25, -6, 125, 0], ['squid', -20, -9, -80, 0],
  ['shrimp', 0, 0, -150, 0], ['shrimp', -40, 0, 45, 0], ['urchin', -35, 0, 30, 0], ['urchin', 30, 0, 118, 0], ['urchin', -155, 0, 118, 0], ['urchin', 170, 0, 208, 0],
  ['star', -48, 0, 50, 0], ['star', 18, 0, 128, 0], ['abalone', -150, 0, 112, 0], ['abalone', 60, 0, 190, 0], ['conch', -160, 0, 128, 0], ['conch', 62, 0, 182, 0],
  ['cucumber', -30, 0, 55, 0], ['cucumber', -205, 0, 145, 0], ['mussel', 282, 0, 147, 0], ['mussel', -128, 0, 30, 0], ['kelp', 20, 0, 108, 0], ['kelp', -150, 0, 130, 0],
  ['kelp', -60, 0, -32, 0], ['kelp', 170, 0, 218, 0], ['kelp', 250, 0, 205, 0], ['tunicate', 262, 0, 212, 0], ['tunicate', -52, 0, -48, 0], ['hydrate', -10, 0, -205, 0],
  ['sealion', -292, 5, -287, 0.4], ['sealion', -283, 4.5, -292, 2.8], ['sealion', -298, 4, -282, 1.6],
  ['gull', 110, 45, 60, 0], ['gull', -220, 80, -90, 0], ['gull', 250, 30, 150, 0], ['gullsit', 110, 0, 158, 0], ['gullsit', -150, 0, 70, 0], ['gullsit', 150, 0, 60, 0],
  ['petrel', 120, 24, 183, 0], ['petrel', -260, 30, 20, 0], ['egret', 62, 0, 112, 0], ['aster', 183, 0, 138, 0], ['aster', 140, 0, 120, 0], ['aster', -140, 0, 20, 0],
  ['sedum', 181, 0, 130, 0], ['sedum', -150, 0, 60, 0], ['euonymus', 124, 0, 50, 0]
];

const SCN = { elems: [], uid: 1, meshes: {}, sel: null, t: 0 };
function sceneMeshes(quality) {
  for (const [id, k] of Object.entries(KINDS)) {
    const m = k.beh === 'rock' ? buildRockMesh(k.shape, id.length * 7 + 3, quality) : k.mesh();
    if (k.beh === 'rock') { k.fp = m.footprint; k.r = m.radius; k.top = m.top; }
    SCN.meshes[id] = modelBuffers(id,m);
  }
}
function newElem(kind, x, y, z, yaw = 0, s = 1) {
  const e = { uid: SCN.uid++, kind, x, y, z, yaw, s, hidden: false, frozen: false, ft: 0, sub: [] };
  layoutElem(e); return e;
}
function groundY(x, z) {
  let h = TER.heightAt(x, z);
  for (const q of SCN.elems) { // standing on the quay deck, not under it
    if (q.kind !== 'quay' || q.hidden) continue;
    const c = Math.cos(q.yaw), sn = Math.sin(q.yaw), dx = x - q.x, dz = z - q.z, lx = (c * dx - sn * dz) / q.s, lz = (sn * dx + c * dz) / q.s;
    if (Math.abs(lx) < 20.5 && lz > -6 && lz < 13.8) h = Math.max(h, q.y + 2.5 * q.s);
  }
  return h;
}
function layoutElem(e) {
  const k = KINDS[e.kind], rnd = makeRand(e.uid * 977 + 13); e.sub = [];
  if (k.place === 'ground' && k.beh === 'static') e.y = Math.max(groundY(e.x, e.z), 0.2);
  if (k.beh === 'patch') {
    scatterPatch(e,k,rnd);
  } else if (k.beh === 'school' || k.beh === 'swim' || k.beh === 'fly') {
    for (let i = 0; i < k.n; i++) e.sub.push({ ox: (rnd() - .5) * 2, oy: (rnd() - .5) * 2, oz: (rnd() - .5) * 2, ph: rnd() * TAU, sp: 0.75 + rnd() * 0.5, s: k.s * (0.8 + rnd() * 0.4), r: 0.5 + rnd() * 0.5 });
  }
}
/* stairs and the cable are built along fixed paths, so they sit at their own anchor */
function kindAnchor(kind) { const k = KINDS[kind]; return k.route ? routeAnchor(k.route) : k.cable ? cableGeo().anchor : null; }
/* elements that moved in this version: [kind, old default x, old z] → new default (only if the saved one was never moved) */
const MOVED_V2 = [['quay', 200, 181], ['house', -121, 47], ['flag', 208, 184], ['post', 204, 45], ['inscr', 199, 42], ['territory', 169, 75], ['sign1', 188, 184], ['sign2', -116, 40],
  ['spring', -312, -166], ['bench', 181, 185], ['alpine', 278, 100], ['boat', 208, 205], ['egret', 196, 190], ['euonymus', 184, 131]];
function migrateSaved(list) {
  const NEW = { quay: [60, 108, -1.5708], house: [-128, 47, 1.5708], flag: [64, 96, 0.4], post: [220, 19, 0.3], inscr: [215, 15, -0.27], territory: [62.5, 101, -1.4], sign1: [63, 116, -1.3], sign2: [-117, 41, 1.5],
    spring: [-307, -164, 0.6], bench: [59.5, 113, 0], alpine: [71, 98, -1.2], boat: [37, 106, 1.5708], egret: [62, 112, 0], euonymus: [124, 50, 0] };
  for (const s of list) for (const [kind, ox, oz] of MOVED_V2) if (s.kind === kind && Math.abs(s.x - ox) < 1.5 && Math.abs(s.z - oz) < 1.5) { const n = NEW[kind]; s.x = n[0]; s.z = n[1]; s.yaw = n[2]; }
  for (const kind of ['stairs', 'cable', 'seostairs']) if (!list.some(s => s.kind === kind)) list.push({ kind, x: 0, y: 0, z: 0, yaw: 0, s: 1 });
}
function sceneInit(saved) {
  SCN.elems = [];
  const mk = (kind, x, y, z, yaw, s) => { const a = kindAnchor(kind); if (a && !x && !z) { x = a[0]; y = a[1]; z = a[2]; } return newElem(kind, x, y, z, yaw, s); };
  if (saved && saved.elems) { if (!(saved.v >= 2)) migrateSaved(saved.elems); for (const s of saved.elems) if (KINDS[s.kind]) { const e = mk(s.kind, s.x, s.y, s.z, s.yaw, s.s); e.hidden = !!s.hidden; SCN.elems.push(e); } }
  else for (const [kind, x, y, z, yaw] of DEFAULT_ELEMS) SCN.elems.push(mk(kind, x, y, z, yaw, 1));
  stampRocks();
}
function sceneSerialize() { return SCN.elems.map(e => ({ kind: e.kind, x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2), yaw: +e.yaw.toFixed(3), s: +e.s.toFixed(3), hidden: e.hidden || undefined })); }
function stampRocks() {
  const { W, D, C, X0, Z0 } = TER; TER.ST.fill(-99);
  for (const e of SCN.elems) {
    const k = KINDS[e.kind]; if (k.beh !== 'rock' || e.hidden) continue;
    const c = Math.cos(e.yaw), s = Math.sin(e.yaw), f = k.fp;
    for (let i = 0; i < f.length; i += 3) {
      const lx = f[i] * e.s, lz = f[i + 1] * e.s, x = e.x + c * lx + s * lz, z = e.z - s * lx + c * lz;
      const gi = Math.round((x - X0) / C), gj = Math.round((z - Z0) / C); if (gi < 0 || gj < 0 || gi >= W || gj >= D) continue;
      const k2 = gj * W + gi; TER.ST[k2] = Math.max(TER.ST[k2], f[i + 2]);
    }
  }
  if (TER.tex) { terrainFillTex(0, TER.D - 1); gl.bindTexture(gl.TEXTURE_2D, TER.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TER.W, TER.D, gl.RGBA, gl.UNSIGNED_BYTE, TER.tp); }
}

/* behavior → world transforms for each sub-instance; out(x,y,z,s,yaw,pitch,roll,ph) */
// Sample the flight circle ahead of time. A climb starts before reaching a
// steep cliff, and both wingtips have clearance along the outside of a turn.
function flightFloor(e,sub,radius,angle){
  const N=64;
  if(!sub.altitudes||e.x!==sub.cx||e.z!==sub.cz||sub.orbit!==radius){
    const path=new Float32Array(N),slope=radius*TAU/N*.45;
    for(let j=0;j<N;j++){
      const dx=Math.cos(j*TAU/N),dz=Math.sin(j*TAU/N);
      let high=0;
      for(const r of [radius-5,radius,radius+5])
        high=Math.max(high,TER.heightAt(e.x+dx*r,e.z+dz*r));
      path[j]=high+7;
    }
    for(let j=0;j<N*2;j++)path[j%N]=Math.max(path[j%N],path[(j+N-1)%N]-slope);
    for(let j=2*N-1;j>=0;j--)path[j%N]=Math.max(path[j%N],path[(j+1)%N]-slope);
    sub.altitudes=path.map((h,j)=>.5*h+.25*(path[(j+1)%N]+path[(j+N-1)%N])+.5*slope);
    sub.cx=e.x;sub.cz=e.z;sub.orbit=radius;
  }
  const p=sub.altitudes,u=((angle/TAU)%1+1)%1*N,j=Math.floor(u),f=u-j;
  const a=p[(j+N-1)%N],b=p[j%N],c=p[(j+1)%N],d=p[(j+2)%N];
  return lerp(b,c,f*f*(3-2*f))+.5*f*(1-f)*((1-f)*(c-a)-f*(d-b));
}
function elemInstances(e, T, out) {
  const k = KINDS[e.kind], t = e.frozen ? e.ft : T;
  if (k.beh === 'rock' || k.beh === 'static' || k.beh === 'plume') { out(e.x, e.y, e.z, e.s * k.s, e.yaw, 0, 0, 0); return; }
  if (k.beh === 'boat') { if (!(EXP.state === 'boat' && EXP.boat === e && MODE.cur === 'explorer')) boatPose(e); out(e.x, e.y, e.z, e.s * k.s, e.yaw, e.pitch || 0, e.roll || 0, 0); return; }
  if (k.beh === 'rest') { out(e.x, e.y, e.z, e.s * k.s, e.yaw, 0, 0.12, e.uid); return; }
  if (k.beh === 'patch') { for (const s of e.sub) out(s.x, s.y, s.z, s.s * e.s, s.yaw, s.pitch, s.roll, s.ph); return; }
  if (k.beh === 'school') {
    const w = 0.09 / Math.max(0.6, e.s), R = k.spread * 2.2 * e.s, a = t * w + e.uid;
    const cx = e.x + Math.cos(a) * R, cz = e.z + Math.sin(a) * R * 0.75, cy = e.y + Math.sin(t * 0.13 + e.uid) * 1.2;
    const hx = -Math.sin(a) * R, hz = Math.cos(a) * R * 0.75, yaw = Math.atan2(-hz, hx), ch = Math.cos(yaw), sh = Math.sin(yaw);
    for (const s of e.sub) {
      const lx = s.ox * k.spread * e.s + Math.sin(t * 0.7 * s.sp + s.ph) * 0.6, lz = s.oz * k.spread * 0.6 * e.s, ly = s.oy * k.spread * 0.3 * e.s;
      let x = cx + ch * lx + sh * lz, z = cz - sh * lx + ch * lz, y = cy + ly + Math.sin(t * 1.1 + s.ph) * 0.2;
      const g = groundY(x, z), fade = smooth(-1.0, -2.8, g); if (fade < 0.02) continue; // never above the island
      y = Math.min(Math.max(y, g + 0.8), -0.9);
<<<<<<< HEAD
      out(x, y, z, s.s * e.s * fade, yaw + Math.sin(t * .86 + s.ph) * .134, Math.sin(t * 1.1 + s.ph + 1.57) * .091, Math.sin(t*.86+s.ph)*.097, s.ph);
=======
      out(x, y, z, s.s * e.s * fade, yaw + Math.sin(t * 1.3 + s.ph) * 0.18, Math.sin(t * 0.9 + s.ph) * 0.08, 0, s.ph);
>>>>>>> 8293c560959d15beb5dda53a41fd7f18c72ce149
    }
    return;
  }
  if (k.beh === 'swim') {
    for (const s of e.sub) {
      const w = 0.12 * s.sp / Math.max(0.5, e.s), a = t * w + s.ph, R = k.spread * s.r * e.s;
      const x = e.x + Math.cos(a) * R + s.ox * 3, z = e.z + Math.sin(a * 1.3) * R * 0.6 + s.oz * 3;
      const dx = -Math.sin(a) * R, dz = Math.cos(a * 1.3) * R * 0.78;
      // keep swimmers in the water: where the sea floor rises toward the shore they shrink away
      // instead of being pushed up onto the rocks (해파리가 섬 위로 떠오르던 문제)
      const g = groundY(x, z), fade = smooth(-1.4, -3.6, g); if (fade < 0.02) continue;
      const y = Math.min(Math.max(e.y + s.oy * 2 + Math.sin(a * 0.7) * 1.5, g + 1.2), -1.2);
<<<<<<< HEAD
      out(x, y, z, s.s * e.s * fade, Math.atan2(-dz, dx), Math.cos(a*.7)*.11, Math.sin(a*1.3)*.10, s.ph);
=======
      out(x, y, z, s.s * e.s * fade, Math.atan2(-dz, dx), Math.sin(a * 0.7) * 0.1, 0, s.ph);
>>>>>>> 8293c560959d15beb5dda53a41fd7f18c72ce149
    }
    return;
  }
  if (k.beh === 'fly') {
    for (const s of e.sub) {
      const w = 0.22 * s.sp, dir = s.ox > 0 ? 1 : -1, a = t * w * dir + s.ph, R = k.spread * s.r * e.s;
      const x = e.x + Math.cos(a) * R, z = e.z + Math.sin(a) * R, dx = -Math.sin(a) * dir, dz = Math.cos(a) * dir;
      const swift=e.kind==='petrel',beat=(t+s.ph)*(swift?14.7:8.8);
      const bank=.22+.084*Math.sin(t*.83+s.ph)+(swift?.077*Math.sin(t*2.11+s.ph):0);
      let y=e.y+s.oy*12+Math.sin(t*.4+s.ph)*5-(swift?.012:.024)*Math.sin(beat);
      const floor=flightFloor(e,s,R,a),soft=y-floor;
      y=Math.max(groundY(x,z)+6,floor+.5*(soft+Math.sqrt(soft*soft+2.25)));
      out(x,y,z,s.s*e.s,Math.atan2(-dz,dx),Math.cos(t*.4+s.ph)*.105,-dir*bank,s.ph);
    }
  }
}

/* build instance arrays per kind */
function sceneUpdateInstances(T) {
  const bufs = {};
  for (const e of SCN.elems) {
    if (e.hidden) continue;
    const m = SCN.meshes[e.kind], sel = SCN.sel === e ? 1 : 0, fz = e.frozen ? 1 : 0, flap = 1;
    const arr = bufs[e.kind] || (bufs[e.kind] = []);
    elemInstances(e, T, (x, y, z, s, yaw, pitch, roll, ph) => arr.push(x, y, z, s, yaw, pitch, roll, ph, sel, fz, e.ft, flap));
  }
  const add = (kind, x, y, z, s, yaw, pitch, roll, ph) => (bufs[kind] || (bufs[kind] = [])).push(x, y, z, s, yaw, pitch, roll, ph, 0, 0, 0, 1);
  AMBIENT.instances(T, add);
<<<<<<< HEAD
  updateBackdrop();
=======
>>>>>>> 8293c560959d15beb5dda53a41fd7f18c72ce149
  cablecarInstance(T, add);
  if (typeof GAME !== 'undefined' && GAME.on) GAME.instances(T, add);
  for (const [id, m] of Object.entries(SCN.meshes)) {
    const a = bufs[id] || [];
    if(m.fine)uploadLife(id,m,a); else uploadGroup(m,a);
  }
}

/* 케이블 운반차: 아래 정류장에서 쉬었다가 올라가고, 위에서 쉬었다가 내려와요 */
function cablecarU(T) {
  const P = 70, t = ((T % P) + P) % P;
  if (t < 8) return 0; if (t < 33) return smooth(0, 1, (t - 8) / 25); if (t < 43) return 1; if (t < 66) return 1 - smooth(0, 1, (t - 43) / 23); return 0;
}
function cablecarInstance(T, add) {
  const ce = SCN.elems.find(e => e.kind === 'cable' && !e.hidden); if (!ce || !CABLE.geo) return;
  const u = 0.035 + cablecarU(T) * 0.93, p = cableLocal(u), c = Math.cos(ce.yaw), sn = Math.sin(ce.yaw);
  const x = ce.x + (c * p[0] + sn * p[2]) * ce.s, z = ce.z + (-sn * p[0] + c * p[2]) * ce.s, y = ce.y + p[1] * ce.s;
  add('cablecar', x, y, z, ce.s, ce.yaw + CABLE.geo.yaw, 0, 0, 0);
}
/* sample points along a stairs/cable element, in world space */
function elemPathPts(e) {
  const k = KINDS[e.kind], c = Math.cos(e.yaw), sn = Math.sin(e.yaw), out = [], A = kindAnchor(e.kind);
  const w = (lx, ly, lz) => out.push([e.x + (c * lx + sn * lz) * e.s, e.y + ly * e.s, e.z + (-sn * lx + c * lz) * e.s]);
  if (k.route) { const rt = ROUTES[k.route]; for (let s = 0; s <= rt.len; s += 7) { const p = routeAt(rt, s); w(p.x - A[0], p.y - A[1], p.z - A[2]); } }
  else for (let u = 0; u <= 1.0001; u += 0.06) { const p = cableLocal(u); w(p[0], p[1], p[2]); }
  return out;
}

/* picking: ray vs spheres around each sub-instance */
function elemSpheres(e, T, cb) {
  const k = KINDS[e.kind];
  if (k.beh === 'rock') { cb(e.x, (k.top || 10) * 0.42 * e.s, e.z, k.r * 0.72 * e.s); return; }
  if (k.route || k.cable) { for (const p of elemPathPts(e)) cb(p[0], p[1] + 0.8, p[2], 3.2 * e.s); return; }
  if (k.beh === 'static' || k.beh === 'plume' || k.beh === 'rest' || k.beh === 'boat') { cb(e.x, e.y + k.r * 0.3 * e.s * k.s, e.z, k.r * e.s * k.s); return; }
  let n = 0;
  elemInstances(e, T, (x, y, z, s) => { cb(x, y + k.r * s * 0.4, z, Math.max(k.r * s * 2.2, 0.55), n); n++; });
}
function scenePick(o, d, T, filter) {
  let best = null;
  for (const e of SCN.elems) {
    if (e.hidden || (filter && !filter(e))) continue;
    elemSpheres(e, T, (x, y, z, r, si) => {
      const ox = o[0] - x, oy = o[1] - y, oz = o[2] - z, b = ox * d[0] + oy * d[1] + oz * d[2], c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
      if (h < 0) return; const t = -b - Math.sqrt(h); if (t < 0.05) return;
      if (!best || t < best.t) best = { e, t, p: [x, y, z], r, sub: si };
    });
  }
  return best;
}
/* focus target (center + radius) for an element */
function elemFocus(e, T, sub) {
  const k = KINDS[e.kind]; let sx = 0, sy = 0, sz = 0, n = 0, rr = 0;
  const moving = k.beh === 'school' || k.beh === 'swim' || k.beh === 'fly';
  if (moving) {
    let pick = null; const want = sub === undefined ? 0 : sub;
    elemSpheres(e, T, (x, y, z, r, si) => { if (si === want || !pick) pick = [x, y, z, r]; });
    if (pick) return { c: pick.slice(0, 3), r: k.beh === 'fly' ? Math.max(pick[3] * 1.1, 1.4) : k.beh === 'school' ? Math.max(pick[3] * 2.2, 1.3) : Math.max(pick[3] * 1.2, 0.9) };
  }
  elemSpheres(e, T, (x, y, z, r) => { sx += x; sy += y; sz += z; n++; rr = Math.max(rr, r); });
  if (!n) return { c: [e.x, isDrySubject(e)?Math.max(e.y,6):e.y, e.z], r: 2 };
  const c = [sx / n, sy / n, sz / n]; let spread = 0;
  elemSpheres(e, T, (x, y, z) => { spread = Math.max(spread, Math.hypot(x - c[0], y - c[1], z - c[2])); });
  const r = k.route || k.cable ? spread * 0.55 : k.beh === 'rock' || k.beh === 'static' || k.beh === 'plume' || k.beh === 'rest' || k.beh === 'boat' ? rr : clamp(spread * 0.5, rr * 0.8, 8);
  return { c, r };
}
function areaAt(p) {
  if (p[1] < -0.6) return 'seabed';
  if (Math.hypot(p[0] - 102, (p[2] - 68) * 1.15) < 24) return 'cheonjang';
  return p[0] > -20 ? 'dongdo' : 'seodo';
}

/* ambient life that keeps company with the explorer: gulls overhead, fish around the diver */
const AMBIENT = {
  gulls: Array.from({ length: 7 }, (_, i) => ({ r: 10 + i * 2.6, h: 7 + (i % 3) * 3, w: 0.35 + (i % 4) * 0.07, ph: i * 1.7, dir: i % 2 ? 1 : -1 })),
  fish: Array.from({ length: 26 }, (_, i) => ({ r: 4 + (i % 7) * 0.9, h: ((i * 37) % 11) / 11 - 0.5, ph: i * 0.61, w: 0.28 + (i % 5) * 0.03 })),
  center: null,
  instances(T, add) {
    const m = MODE.cur; if (m !== 'explorer' && m !== 'game') { this.center = null; return; }
    const c = R.cam.pos; this.center = this.center ? V3.lerp(this.center, c, 0.02) : c.slice();
    const C = this.center, wh = 0;
    if (!R.under) for (const g of this.gulls) {
      const a = T * g.w * g.dir + g.ph, x = C[0] + Math.cos(a) * g.r, z = C[2] + Math.sin(a) * g.r;
      const y = Math.max(TER.heightAt(x, z), wh) + g.h + Math.sin(T * 0.5 + g.ph) * 1.5;
      add('gull', x, y, z, 1.6, Math.atan2(-Math.cos(a) * g.dir, -Math.sin(a) * g.dir), 0.05, -g.dir * 0.3, g.ph);
    }
    if (c[1] < 1.5) for (const f of this.fish) {
      const a = T * f.w + f.ph, x = C[0] + Math.cos(a) * f.r, z = C[2] + Math.sin(a) * f.r * 0.8, g = TER.heightAt(x, z);
      if (g > -2) continue;
      const y = Math.min(Math.max(Math.min(c[1], -1.5) + f.h * 3 + Math.sin(T + f.ph) * 0.4, g + 0.8), -1);
      add('damsel', x, y, z, 1.7, Math.atan2(-Math.cos(a) * 0.8, -Math.sin(a)), 0, 0, f.ph);
    }
  }
};


// Geometry is shared between all instances. Only resolve fine structures when
// they are large enough to see. Keep off-screen agents in the simulation.
function modelBuffers(id,m){
  const g=meshGL(KINDS[id].group==='bird'&&LIFE[id]?LIFE[id](true):m);
  if(LIFE[id])g.fine=meshGL(LIFE[id]());
  return g;
}
function uploadGroup(m,a){
  m.n=a.length/12;if(!m.n)return;
  if(m.inst.length<a.length)m.inst=new Float32Array(Math.max(a.length,m.inst.length*2));
  m.inst.set(a);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);
  if(m.cap<m.inst.length){gl.bufferData(gl.ARRAY_BUFFER,m.inst,gl.DYNAMIC_DRAW);m.cap=m.inst.length;}
  else gl.bufferSubData(gl.ARRAY_BUFFER,0,m.inst,0,a.length);
}
function uploadLife(id,m,list) {
  const c=R.cam,k=KINDS[id],wide=R.canvas.width/R.canvas.height,ty=Math.tan(c.fov*.5),tx=ty*wide;
  const fine=[],far=[],px=R.canvas.height/(2*ty);
  const threshold=R.quality==='low'?27:R.quality==='mid'?19:14;
  for(let i=0;i<list.length;i+=12){
    const d=[list[i]-c.pos[0],list[i+1]-c.pos[1],list[i+2]-c.pos[2]],z=V3.dot(d,c.fwd);
    const r=list[i+3]*(id==='kelp'?4.8:id==='jelly'?.98:id==='gull'?.93:id==='shrimp'?.5:k.r*1.75);
    if(z<-r||Math.abs(V3.dot(d,c.right))>z*tx+r*(1+tx)||Math.abs(V3.dot(d,c.up))>z*ty+r*(1+ty))continue;
    if(R.under&&z>175+r)continue;
    const span=px*r/Math.max(.04,z);
    if(span<.45)continue;
    const dst=(span>threshold||list[i+8]||list[i+9]||id==='kelp'&&span>6)?fine:far;
    for(let j=i;j<i+12;j++)dst.push(list[j]);
  }
  uploadGroup(m,far);uploadGroup(m.fine,fine);
}

// Subject bounds in local space (length, vertical extent, centre height,
// elevation). Retain original pick volumes, saved positions and scale.
const SUBJECT={
  damsel:[.43,.2,0,.09],bluedam:[.33,.16,0,.09],stone:[.75,.40,0,.1],hump:[1.24,.55,.04,.09],
  shrimp:[.56,.18,.075,.34],squid:[.84,.23,0,.23],jelly:[.68,.91,-.13,.18],
  abalone:[.24,.18,.04,.89],conch:[.22,.19,.085,.48],star:[.33,.31,.022,1.04],
  urchin:[.40,.31,.10,.39],mussel:[.145,.10,.037,.67],tunicate:[.16,.30,.135,.28],
  cucumber:[.32,.17,.056,.51],kelp:[3,4.8,2,.13],
  gull:[1.65,1.04,.06,.36],gullsit:[.81,.47,.219,.14],petrel:[.73,.47,.026,.4],egret:[.72,.86,.414,.125],
  sealion:[2.55,1.05,.06,.16],aster:[.88,.59,.23,.63],sedum:[.86,.52,.22,.59],euonymus:[3.4,2.6,1.12,.34]
};
function natureView(e,sub,tour=false){
  if(!e||!SUBJECT[e.kind])return null;
  const k=KINDS[e.kind], [width,height,offset,elev]=SUBJECT[e.kind];
  let pick,rank=-Infinity,i=0;
  elemInstances(e,R.time,(x,y,z,s,yaw,pitch,roll,ph)=>{
    const index=i++,score=index===sub?1e6:e.kind==='egret'&&index===0?50:s/k.s-.025*Math.hypot(x-e.x,z-e.z)-.48*(Math.abs(pitch)+Math.abs(roll));
    if(s<.28*k.s*e.s||score<=rank)return;
    rank=score;pick={x,y,z,s,yaw,pitch,roll,ph,index};
  });
  if(!pick)return null;
  const {x,y,z,s,yaw,pitch,roll}=pick, c=V3.add([x,y,z],rotP([0,offset*s,0],yaw,pitch,roll));
  const asp=R.canvas.clientWidth/R.canvas.clientHeight;
  const size=s*Math.max(height,width/(1.04*asp)),r=s*Math.max(width,height)*.76;
  const flight=k.group==='bird'&&k.beh==='fly';
  const zoom=flight?(tour?1.72:2.15):k.group==='bird'?(tour?2.22:2.695):(tour?2.92:3.39);
  const d=Math.max(.32,size*zoom);
  const viewYaw=yaw+(flight?.94:e.kind==='sealion'?.47:.23);
  let dir=[Math.sin(viewYaw),0,Math.cos(viewYaw)];
  // Choose the open side if a cliff would obscure this individual.
  const score=sg=>TER.heightAt(c[0]+dir[0]*d*sg,c[2]+dir[2]*d*sg);
  if(!flight&&score(1)>c[1]+d*Math.sin(elev)*.55&&score(-1)<score(1))dir=V3.mul(dir,-1);
  const slopeAwareElevation=k.place==='seabed'&&k.beh==='patch'?Math.min(1.18,elev+Math.abs(roll)*.53):elev;
  return {c,r,d,dir,elev:slopeAwareElevation,index:pick.index};
}

// Interpolate the exact rendered triangle, including the low-quality stride.
// Physics and the saved DEM remain unchanged.
function surfaceSample(x,z){
  const {W,D,C,H,X0,Z0,stride:s}=TER;
  const u=(x-X0)/C,v=(z-Z0)/C, i=Math.floor(u/s)*s,j=Math.floor(v/s)*s;
  if(i<0||j<0||i+s>=W||j+s>=D)return {y:TER.heightAt(x,z),n:[0,1,0]};
  const k=i+j*W,a=H[k],b=H[k+s],c=H[k+s*W],d=H[k+s*W+s],tx=(u-i)/s,tz=(v-j)/s;
  const top=tx+tz<=1,dx=top?b-a:d-c,dz=top?c-a:d-b;
  return {y:top?a+dx*tx+dz*tz:d+dx*(tx-1)+dz*(tz-1),n:V3.norm([-dx,C*s,-dz])};
}
const DETAILS={shadows:new Float32Array(8*4),axes:new Float32Array(8*4),count:0};
function buildBackdrop(){
  const rnd=makeRand(3821);
  const peb=new MB();
  for(let i=0;i<6;i++){
    const x=rnd()-.5,z=rnd()-.5,s=.016+.079*rnd(),p=V3.lerp(col('#3c3532'),col('#ac966e'),rnd());
    peb.ellipsoid([x*.86,.006,z*.66],[1.29*s,.56*s,.85*s],n=>V3.mul(p,(.55+.44*rnd())*(.62+.52*n[1])),9,0,.69);
  }
  DETAILS.grit=meshGL(peb.build());DETAILS.tufts=meshGL(grassMesh());
}
function updateBackdrop(){
  if(!DETAILS.grit)buildBackdrop();
  const cam=R.cam.pos,closest=[],grit=[],tufts=[],spots=[];
  const size=R.quality==='low'?20:32;
  for(const e of SCN.elems){
    const k=KINDS[e.kind];
    if(e.hidden||k.beh!=='patch'||!SUBJECT[e.kind])continue;
    if(e.kind!=='gullsit'&&Math.hypot(cam[0]-e.x,cam[2]-e.z)>60+k.spread*e.s)continue;
    for(const p of e.sub){
      const dist=Math.hypot(cam[0]-p.x,cam[1]-p.y,cam[2]-p.z);
      if(dist>40)continue;
      const s=e.s*p.s,span=SUBJECT[e.kind][0]*s;
      if(dist<12)closest.push({p,span,dist,kind:e.kind});
      if(p.y>0&&(e.kind==='egret'||e.kind==='gullsit'))continue;
      if(dist<22)spots.push({p,dist,span});
    }
  }
  closest.sort((a,b)=>a.dist-b.dist);
  const aspect={abalone:.68,shrimp:.36,cucumber:.35,mussel:.46,gullsit:.55,egret:.56};
  DETAILS.count=Math.min(8,closest.length);
  for(let i=0;i<DETAILS.count;i++){
    const {p,span,kind}=closest[i];
    DETAILS.shadows.set([p.x,p.y,p.z,kind==='kelp'?.29:span*.61],4*i);
    DETAILS.axes.set([Math.cos(p.yaw),Math.sin(p.yaw),aspect[kind]||1,kind==='gullsit'?-.82:kind==='kelp'?.51:.78],4*i);
  }
  spots.sort((a,b)=>a.dist-b.dist);
  for(const entry of spots.slice(0,18)){
    const p=entry.p,sea=p.y<0;
    if(!p.dressing||p.dressingCount!==size){
      p.dressingCount=size;p.dressing=[];
      const rnd=makeRand(4303+(p.ph*9121|0));
      for(let j=0;j<size;j++){
        const a=rnd()*TAU,d=.14+Math.pow(rnd(),1.45)*(sea?2.25:2.9);
        const x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;
        const o=surfaceSample(x,z); if(o.y>-.64&&sea||!sea&&(o.y<.35||o.n[1]<.54))continue;
        const yaw=rnd()*TAU,n=rotP(o.n,-yaw,0,0);
        const scale=(sea?.138:.21)+(sea?.83:.39)*rnd()*Math.min(d,1.);
        p.dressing.push(x,o.y-.008,z,scale,yaw,Math.atan2(-n[0],n[1]),Math.asin(n[2]),rnd()*10,0,0,0,1);
      }
    }
    (sea?grit:tufts).push(...p.dressing);
  }
  uploadGroup(DETAILS.grit,grit);uploadGroup(DETAILS.tufts,tufts);
}

// Both the interpolated physics surface and the triangle visible at this quality
// setting must agree on the habitat. Never substitute an unchecked anchor.
function patchSite(e,x,z) {
  const k=KINDS[e.kind], bed=surfaceSample(x,z), physics=TER.heightAt(x,z);
  const h=groundY(x,z), deck=h>physics+.03, y=deck?h:bed.y;
  const n=deck?[0,1,0]:bed.n;
  if(k.place==='ground'){
    if(Math.min(h,y)<(e.kind==='gullsit'?6:3.05))return null;
    if(e.kind==='egret'){
      if(n[1]<.964)return null;
      for(const q of SCN.elems)if(q.kind==='quay'&&!q.hidden){
        const [dx,,dz]=rotP([x-q.x,0,z-q.z],-q.yaw,0,0);
        if(Math.abs(dx)<20.5*q.s&&dz>-6.6*q.s&&dz<14*q.s&&
           (dz<-.9*q.s||dz>11.9*q.s||Math.abs(dx)>18.8*q.s||bed.y>h+.008))return null;
      }
    }
    if(e.kind==='gullsit'){
      if(deck||n[1]<.91||PADS.some(p=>(p.x-x)**2+(p.z-z)**2<(p.r+1.5)**2))return null;
      // Reject promontories narrower than the bird's footprint and sharp folds.
      const r=.31*e.s;
      for(const [dx,dz] of [[r,0],[-r,0],[0,r],[0,-r]]){
        const foot=surfaceSample(x+dx,z+dz);
        if(foot.y<5.6||Math.abs(foot.y-y)>.21*e.s)return null;
      }
    }
  }
  if(k.place==='seabed'&&(deck||Math.max(physics,y)>-1.25))return null;
  if(k.place==='shore'&&(deck||Math.min(h,y)<-1.4||Math.max(h,y)>.7))return null;
  return {y,n};
}

function scatterPatch(e,k,rnd) {
  const perched=e.kind==='gullsit', grounded=k.place==='ground';
  const gap=(perched?1.68:e.kind==='shrimp'?.73:e.kind==='kelp'?.72:k.r*k.s*1.42)*e.s;
  function trySite(x,z){
    if(!Number.isFinite(x+z))return false;
    const site=patchSite(e,x,z);if(!site)return false;
    if(e.sub.some(q=>(q.x-x)**2+(q.z-z)**2<gap*gap))return false;
    const yaw=rnd()*TAU,scale=k.s*(.75+rnd()*.5),ph=rnd()*10;
    const normal=rotP(site.n,-yaw,0,0);
    const pitch=Math.atan2(-normal[0],normal[1]),roll=Math.asin(clamp(normal[2],-1,1));
    const tilt=perched?.71:grounded?.38:1;
    e.sub.push({x,y:site.y-(perched?.003:grounded?.006:.004),z,yaw,pitch:pitch*tilt,roll:roll*tilt,s:scale,ph});
    return true;
  }
  if(e.kind==='egret'){
    for(const q of SCN.elems){
      if(q.hidden||q.kind!=='quay')continue;
      const local=rotP([e.x-q.x,0,e.z-q.z],-q.yaw,0,0);
      if(Math.abs(local[0]/q.s-4)>.8||Math.abs(local[2]/q.s+2)>.8)continue;
      // Local coordinates on the open deck, clear of signs, curb and stairs.
      for(const [u,v,angle] of [[4.6,6.4,-.24],[8.5,7.7,.43],[1.7,8.9,2.92]]){
        const d=rotP([u*q.s,0,v*q.s],q.yaw,0,0),x=q.x+d[0],z=q.z+d[2];
        if(surfaceSample(x,z).y>q.y+2.5*q.s+.001||!trySite(x,z))continue;
        const p=e.sub[e.sub.length-1];
        p.y=q.y+2.5*q.s-.001;p.pitch=p.roll=0;p.yaw=q.yaw+Math.PI+angle;
      }
      break;
    }
  }
  const radius=k.spread*e.s;
  for(let j=0;e.sub.length<k.n&&j<k.n*36;j++){
    const a=rnd()*TAU,r=Math.sqrt(rnd())*radius;
    trySite(e.x+Math.cos(a)*r,e.z+Math.sin(a)*r);
  }
  if(e.sub.length===k.n||k.place==='shore')return;
  // Old scenes may contain an anchor out at sea. Start the replacement
  // colony at the nearest valid ledge instead of spawning on the sea floor.
  const initial=e.sub.length;
  let cx=initial?e.sub[0].x:e.x,cz=initial?e.sub[0].z:e.z;
  if(!initial){
    const limit=perched?100:36;
    for(let r=0;r<=limit&&!e.sub.length;r+=2.25){
      const steps=1+Math.ceil(TAU*r/2.5);
      for(let j=0;j<steps;j++){
        const a=j*TAU/steps+r*1.7;
        if(trySite(e.x+r*Math.cos(a),e.z+r*Math.sin(a)))break;
      }
    }
    if(!e.sub.length)return;
    cx=e.sub[0].x;cz=e.sub[0].z;
  }
  if(!perched&&initial)return;
  for(let j=1;j<=2400&&e.sub.length<k.n;j++){
    const a=2.39996323*j,r=.94*Math.sqrt(j)*Math.max(e.s,.55);
    trySite(cx+Math.cos(a)*r,cz+Math.sin(a)*r);
  }
}

// Frame one of the actual east-island perches against the sea. A low
// camera on the landward side must also have an unobstructed sightline.
function gullPanorama(list){
  let best=null,top=-Infinity;
  for(const e of list)for(let index=0;index<e.sub.length;index++){
    const p=e.sub[index],s=e.s*p.s;
    const c=V3.add([p.x,p.y,p.z],rotP([0,.217*s,0],p.yaw,p.pitch,p.roll));
    const asp=R.canvas.clientWidth/R.canvas.clientHeight;
    const d=Math.max(1.34,1.22/asp)*s,elev=.305,r=s*.8;
    for(const turn of [.27,-.27,2.87,-2.87,0,Math.PI]){
      const a=p.yaw+turn,dx=Math.sin(a),dz=Math.cos(a);
      const at=t=>surfaceSample(c[0]+dx*t,c[2]+dz*t).y;
      const clear=[.22,.5,.76,1].every(t=>at(t*d)<c[1]+d*t*Math.sin(elev)-.16);
      if(!clear||at(d)>c[1]+d*Math.sin(elev)-.32)continue;
      const coast=[10,19,32,50,75].reduce((v,t)=>v+(at(-t)<.1?1:0),0);
      let score=(p.x>0?15:0)+coast*2.5-2*Math.abs(p.pitch)-Math.max(0,TER.heightAt(c[0]+dx*d,c[2]+dz*d)-c[1])*.9+Math.min(1,(p.y-at(-6))/6)+s*.32
        -1.7*(Math.abs(p.pitch)+Math.abs(p.roll))+.35*Math.cos(turn-.27);
      for(const b of e.sub)if(b!==p){
        const x=b.x-p.x,z=b.z-p.z,depth=x*dx+z*dz,lateral=Math.abs(x*dz-z*dx);
        if(depth>0&&depth<d+1&&lateral<1.38)score-=7;
        if(depth<-.4&&depth>-9&&Math.abs(b.y-p.y)<2.){
          if(lateral<.85)score-=4;
          else if(lateral<3)score+=.38;
        }
      }
      if(score>top){top=score;best={e,view:{c,r,d,dir:[dx,0,dz],elev,index}};}
    }
  }
  return best;
}
function isDrySubject(e){
  if(!e)return false;
  const k=KINDS[e.kind];return k.group==='bird'||(k.place==='ground'&&k.beh==='patch');
}
function clearOfSea(p,perch=null){
  const clearance=.23;
  // Raise the camera just enough for the rock lip not to hide the feet.
  if(perch){
    const span=Math.hypot(p[0]-perch.x,p[2]-perch.z);
    const steps=clamp(Math.ceil(span/.26),6,28);
    const y=perch.y+.03;
    for(let i=1;i<steps;i++){
      const t=i/steps;
      const floor=surfaceSample(lerp(perch.x,p[0],t),lerp(perch.z,p[2],t)).y;
      p[1]=Math.max(p[1],y+(floor-y)/t+.1);
    }
  }
  const [x,,z]=p;
  p[1]=Math.max(p[1],surfaceSample(x,z).y+clearance,waveHeight(x,z)+.6,1.45);
}

