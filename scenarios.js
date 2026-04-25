/*
  시나리오 편집 가이드

  1. 각 시나리오는 아래 형태의 객체 1개입니다.
     {
       title: "시나리오 제목",
       stat: "Order" | "Sense" | "Experiment" | "Thinking" | "Void",
       difficulty: 숫자,
       description: "설명 문장",
       choices: [
         { label: "선택지 이름", description: "선택지 설명", difficultyMod: 숫자, statBonus: 숫자 },
         { label: "선택지 이름", description: "선택지 설명", difficultyMod: 숫자, statBonus: 숫자 }
       ],
       effects: {
         criticalSuccess: { 파라미터명: 변화값, ... },
         greatSuccess: { 파라미터명: 변화값, ... },
         success: { 파라미터명: 변화값, ... },
         fail: { 파라미터명: 변화값, ... },
         criticalFail: { 파라미터명: 변화값, ... }
       }
     }

  2. stat 값은 반드시 아래 5개 중 하나여야 합니다.
     - "Order" / "Sense" / "Experiment" / "Thinking" / "Void"

  3. effects 안에서 자주 쓰는 파라미터 예시:
     - gridStrength
     - distortion
     - colorVariance
     - density
     - spacing
     - harmony
     - novelty
     - objectScale
     - blendIntensity
     - gridBreak
     - noiseLevel
     - clutter
     - blurAmount
     - motionBlur
     - fluidWarp
     - invertLevel
     - grayscaleLevel
     - saturationLevel
     - vectorCount
     - vectorScale
     - vectorEnergy
     - vectorOpacity

  4. 숫자는 양수면 증가, 음수면 감소입니다.
     예: { distortion: 8 } 은 왜곡 증가, { spacing: -10 } 은 여백 감소.

  5. 특수 후처리 효과 예시:
     - blurAmount: 최종 포스터 블러 강도
     - motionBlur: 최종 포스터 모션 블러 강도
     - fluidWarp: 최종 포스터 유체 왜곡 강도
     - invertLevel: 색상 반전 비율 (0~100)
     - grayscaleLevel: 흑백화 비율 (0~100)
     - saturationLevel: 채도 비율 (100이 기본, 0은 무채색, 160은 과포화)
     - vectorCount: 벡터 도형 등장량
     - vectorScale: 벡터 도형 크기
     - vectorEnergy: 벡터 도형 회전/동세 강도
     - vectorOpacity: 벡터 도형 투명도

  6. 시나리오를 추가하려면 아래 배열 마지막에 객체를 하나 더 넣으면 됩니다.
     삭제도 같은 방식으로 객체 하나를 지우면 됩니다.

  7. 아주 낮은 확률로 후반에만 등장하게 하려면 아래처럼 lateRare: true 를 넣을 수 있습니다.
     예: { title: "...", lateRare: true, ... }
*/

window.SCENARIOS = [
  {
    title: "텅 빈 캔버스",
    stat: "Thinking",
    difficulty: 16,
    description: "아무것도 없는 화면이 응시합니다. 표면이 표류로 무너지기 전에 구성을 세워야 합니다.",
    choices: [
      { label: "안정적 구조화", description: "그리드와 위계를 먼저 세운다.", difficultyMod: -1, statBonus: 2 },
      { label: "직감적 점프", description: "감각적으로 바로 배치를 밀어붙인다.", difficultyMod: 2, statBonus: 0 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 18, density: 10, spacing: 4 },
      greatSuccess: { gridStrength: 12, density: 8 },
      success: { gridStrength: 8, density: 6 },
      fail: { distortion: 8, spacing: -6 },
      criticalFail: { distortion: 14, density: -6, spacing: -10 }
    }
  },
  {
    title: "부서진 그리드",
    stat: "Order",
    difficulty: 15,
    description: "보이지 않는 칼럼이 깜빡입니다. 손짓 하나가 정렬을 복구하거나, 포스터를 축에서 밀어냅니다.",
    choices: [
      { label: "수동 보정", description: "한 줄씩 정렬을 복구한다.", difficultyMod: -2, statBonus: 1 },
      { label: "강제 밀어붙임", description: "강한 축으로 전체를 되돌린다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 20, spacing: 6 },
      greatSuccess: { gridStrength: 12 },
      success: { gridStrength: 8 },
      fail: { distortion: 8, gridStrength: -10 },
      criticalFail: { distortion: 12, gridStrength: -16, density: 4 }
    }
  },
  {
    title: "색채 열병",
    stat: "Sense",
    difficulty: 14,
    description: "안료가 너무 빠르게 번집니다. 팔레트를 신호로 조율할 수도, 과열된 폭주로 내버려둘 수도 있습니다.",
    choices: [
      { label: "팔레트 제한", description: "색 수를 줄여 조화를 확보한다.", difficultyMod: -1, statBonus: 1 },
      { label: "과열 수용", description: "채도 폭주를 일부 받아들인다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { colorVariance: 18, harmony: 18 },
      greatSuccess: { colorVariance: 12, harmony: 12 },
      success: { colorVariance: 8, harmony: 8 },
      fail: { colorVariance: 16, harmony: -12 },
      criticalFail: { colorVariance: 24, harmony: -20, distortion: 4 }
    }
  },
  {
    title: "금지된 왜곡",
    stat: "Experiment",
    difficulty: 15,
    description: "망가진 복사기가 변이를 속삭입니다. 제어하면 이미지가 살아나고, 잘못 다루면 모든 것이 글리치로 무너집니다.",
    choices: [
      { label: "통제된 실험", description: "작은 변형만 시험한다.", difficultyMod: -1, statBonus: 1 },
      { label: "위험한 증폭", description: "왜곡을 크게 열어젖힌다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { distortion: 8, novelty: 16 },
      greatSuccess: { distortion: 6, novelty: 10 },
      success: { distortion: 4, novelty: 8 },
      fail: { distortion: 14, gridStrength: -6 },
      criticalFail: { distortion: 22, gridStrength: -10, density: 6 }
    }
  },
  {
    title: "장식의 유혹",
    stat: "Void",
    difficulty: 15,
    description: "구성의 가장자리에 장식적 과잉이 모여듭니다. 침묵을 지킬지, 여백이 잡음에 잠식되도록 둘지 선택해야 합니다.",
    choices: [
      { label: "여백 유지", description: "비우는 결정을 끝까지 밀어간다.", difficultyMod: -2, statBonus: 1 },
      { label: "장식 허용", description: "과잉을 받아들이고 밀도를 높인다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { spacing: 18, density: -8 },
      greatSuccess: { spacing: 12, density: -4 },
      success: { spacing: 8 },
      fail: { density: 10, spacing: -10 },
      criticalFail: { density: 16, spacing: -16, colorVariance: 6 }
    }
  },
  {
    title: "복제기의 잔상",
    stat: "Experiment",
    difficulty: 16,
    description: "낡은 복제기 위에 이미지가 겹쳐 남습니다. 흔적을 통제하면 층이 되고, 놓치면 화면 전체가 찢어진 복사본이 됩니다.",
    choices: [
      { label: "잔상 제어", description: "어긋난 층을 제한적으로 겹친다.", difficultyMod: -1, statBonus: 1 },
      { label: "과잉 복제", description: "의도적으로 잔상을 증식시킨다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { novelty: 16, noiseLevel: 8, distortion: 4 },
      greatSuccess: { novelty: 10, noiseLevel: 6 },
      success: { novelty: 8, distortion: 2 },
      fail: { distortion: 12, noiseLevel: 14, clutter: 6 },
      criticalFail: { distortion: 18, noiseLevel: 20, clutter: 10, gridStrength: -6 }
    }
  },
  {
    title: "과밀한 자료실",
    stat: "Thinking",
    difficulty: 17,
    description: "참조 이미지와 단서가 끝없이 밀려듭니다. 핵심만 추려 구조화할 수도, 모든 것을 끌어안고 복잡도를 폭주시킬 수도 있습니다.",
    choices: [
      { label: "우선순위 정리", description: "정보량을 줄이고 구조를 남긴다.", difficultyMod: -2, statBonus: 1 },
      { label: "전부 수용", description: "모든 단서를 한 장에 욱여넣는다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { clutter: 14, gridStrength: 10, density: 8 },
      greatSuccess: { clutter: 10, density: 6 },
      success: { clutter: 8, density: 4 },
      fail: { clutter: 12, density: 10, spacing: -8 },
      criticalFail: { clutter: 18, density: 16, spacing: -12, gridBreak: 8 }
    }
  },
  {
    title: "침묵한 여백",
    stat: "Void",
    difficulty: 16,
    description: "아무것도 없는 구역이 지나치게 넓어집니다. 비어 있음이 힘이 될 수도, 포스터를 허공처럼 흩어지게 만들 수도 있습니다.",
    choices: [
      { label: "여백 유지", description: "비어 있는 면을 의도적으로 보존한다.", difficultyMod: -1, statBonus: 2 },
      { label: "공백 파괴", description: "빈 자리를 오브젝트로 메워 안정감을 찾는다.", difficultyMod: 2, statBonus: 1 }
    ],
    effects: {
      criticalSuccess: { spacing: 16, objectScale: -10, harmony: 8 },
      greatSuccess: { spacing: 12, objectScale: -6 },
      success: { spacing: 8, harmony: 4 },
      fail: { spacing: -10, density: 10, objectScale: 8 },
      criticalFail: { spacing: -16, density: 14, objectScale: 12, clutter: 8 }
    }
  },
  {
    title: "색 분리 오류",
    stat: "Sense",
    difficulty: 17,
    description: "인쇄 직전 색판이 미세하게 어긋납니다. 조율에 성공하면 강한 대비가 되고, 실패하면 이미지 전체가 열병처럼 들끓습니다.",
    choices: [
      { label: "정합 보정", description: "색판의 틀어짐을 손으로 맞춘다.", difficultyMod: -2, statBonus: 1 },
      { label: "색 분리 수용", description: "오차를 강한 개성으로 전환한다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { colorVariance: 14, blendIntensity: 10, harmony: 10 },
      greatSuccess: { colorVariance: 10, blendIntensity: 8, harmony: 6 },
      success: { colorVariance: 8, blendIntensity: 6 },
      fail: { colorVariance: 18, blendIntensity: 16, harmony: -10, noiseLevel: 6 },
      criticalFail: { colorVariance: 24, blendIntensity: 22, harmony: -16, noiseLevel: 10 }
    }
  },
  {
    title: "역행하는 여백선",
    stat: "Order",
    difficulty: 16,
    description: "마진이 제멋대로 줄어들며 기준선이 뒤틀립니다. 규칙을 다시 정의하지 못하면 화면 전체가 비뚤어진 증거판이 됩니다.",
    choices: [
      { label: "기준선 재설정", description: "새 기준선을 잡고 전면 정렬한다.", difficultyMod: -2, statBonus: 2 },
      { label: "불안정 유지", description: "삐뚤어진 축 자체를 활용한다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 16, spacing: 8, gridBreak: -8 },
      greatSuccess: { gridStrength: 12, gridBreak: -6 },
      success: { gridStrength: 8, gridBreak: -4 },
      fail: { gridBreak: 10, distortion: 6, spacing: -4 },
      criticalFail: { gridBreak: 16, distortion: 10, spacing: -8 }
    }
  },
  {
    title: "과포화 진술서",
    stat: "Sense",
    difficulty: 15,
    description: "증거 사진에 과도한 색 보정이 걸립니다. 통제하면 날 선 콘트라스트가 되고, 놓치면 인화물이 타오르듯 뜹니다.",
    choices: [
      { label: "채도 제어", description: "특정 색역만 남기고 억제한다.", difficultyMod: -1, statBonus: 2 },
      { label: "열감 강화", description: "색을 더 밀어 감정값을 높인다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { colorVariance: 12, blendIntensity: 10, harmony: 10 },
      greatSuccess: { colorVariance: 10, harmony: 8 },
      success: { colorVariance: 8, harmony: 4 },
      fail: { colorVariance: 16, blendIntensity: 10, harmony: -8 },
      criticalFail: { colorVariance: 22, blendIntensity: 16, harmony: -14 }
    }
  },
  {
    title: "오염된 메모지",
    stat: "Void",
    difficulty: 14,
    description: "구석에 쌓아둔 메모가 번지며 화면을 침범합니다. 비울수록 단서가 선명해지고, 쌓일수록 여백은 사라집니다.",
    choices: [
      { label: "메모 폐기", description: "불필요한 조각을 과감히 버린다.", difficultyMod: -2, statBonus: 1 },
      { label: "증거 보존", description: "잡음을 감수하고 전부 남긴다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { spacing: 14, density: -8, clutter: -4 },
      greatSuccess: { spacing: 10, density: -4 },
      success: { spacing: 8 },
      fail: { density: 10, clutter: 8, spacing: -8 },
      criticalFail: { density: 14, clutter: 12, spacing: -12 }
    }
  },
  {
    title: "증거 배열 착시",
    stat: "Thinking",
    difficulty: 16,
    description: "서로 관계없는 조각들이 마치 연결된 것처럼 보입니다. 구조를 분해해 읽지 못하면 잘못된 도식이 완성됩니다.",
    choices: [
      { label: "논리 검증", description: "단서 간 연결을 하나씩 다시 본다.", difficultyMod: -1, statBonus: 2 },
      { label: "강한 서사 부여", description: "억지로라도 구성을 완성한다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { clutter: 12, novelty: 8, gridStrength: 8 },
      greatSuccess: { clutter: 8, novelty: 6 },
      success: { clutter: 6 },
      fail: { gridBreak: 8, clutter: 10, distortion: 4 },
      criticalFail: { gridBreak: 12, clutter: 16, distortion: 8 }
    }
  },
  {
    title: "접힌 인화지",
    stat: "Experiment",
    difficulty: 15,
    description: "사진 표면이 접히며 원형이 어긋납니다. 접힘을 구조로 전환할지, 파손된 흔적으로 남길지 판단해야 합니다.",
    choices: [
      { label: "접힘 정렬", description: "접힌 선을 새 구성선으로 삼는다.", difficultyMod: -1, statBonus: 1 },
      { label: "찢김 확장", description: "훼손을 더 밀어 이미지 자체를 흔든다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { distortion: 8, gridBreak: -6, novelty: 10 },
      greatSuccess: { distortion: 6, novelty: 8 },
      success: { distortion: 4, novelty: 6 },
      fail: { distortion: 12, fragmentLevel: 8, paperShift: 6 },
      criticalFail: { distortion: 18, fragmentLevel: 14, paperShift: 10 }
    }
  },
  {
    title: "반전된 라벨링",
    stat: "Order",
    difficulty: 15,
    description: "라벨과 오브젝트의 위치가 뒤바뀌었습니다. 바로잡지 못하면 정리된 기록처럼 보이지만 전부 엉킨 채 남습니다.",
    choices: [
      { label: "표기 교정", description: "라벨 계층과 위치를 다시 맞춘다.", difficultyMod: -2, statBonus: 1 },
      { label: "혼란 유지", description: "불일치를 의도적 긴장으로 남긴다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 14, clutter: 6, harmony: 6 },
      greatSuccess: { gridStrength: 10, harmony: 4 },
      success: { gridStrength: 8 },
      fail: { gridBreak: 10, clutter: 8, density: 4 },
      criticalFail: { gridBreak: 14, clutter: 12, density: 8 }
    }
  },
  {
    title: "형광 표시 폭주",
    stat: "Sense",
    difficulty: 16,
    description: "표시선이 본문보다 먼저 눈에 들어옵니다. 강조를 제어하지 못하면 포스터는 경고문처럼 소란스러워집니다.",
    choices: [
      { label: "강조 절제", description: "하이라이트를 일부만 남긴다.", difficultyMod: -1, statBonus: 2 },
      { label: "신호 증폭", description: "강조 자체를 주인공으로 만든다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { blendIntensity: 10, colorVariance: 8, harmony: 8 },
      greatSuccess: { blendIntensity: 8, colorVariance: 6 },
      success: { blendIntensity: 6 },
      fail: { blendIntensity: 14, colorVariance: 12, harmony: -8 },
      criticalFail: { blendIntensity: 20, colorVariance: 18, harmony: -12 }
    }
  },
  {
    title: "정지된 확대기",
    stat: "Thinking",
    difficulty: 15,
    description: "확대 중이던 세부가 화면 일부를 점령합니다. 어디까지를 단서로 보고 어디서 멈출지 정해야 합니다.",
    choices: [
      { label: "범위 제한", description: "확대 구간을 좁혀 전체 구성을 보존한다.", difficultyMod: -1, statBonus: 1 },
      { label: "세부 집중", description: "부분 확대를 중심 오브젝트로 전환한다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { objectScale: 10, clutter: 8, novelty: 8 },
      greatSuccess: { objectScale: 8, clutter: 6 },
      success: { objectScale: 6 },
      fail: { clutter: 12, spacing: -6, density: 8 },
      criticalFail: { clutter: 16, spacing: -10, density: 12 }
    }
  },
  {
    title: "사라지는 마진",
    stat: "Void",
    difficulty: 17,
    description: "가장자리 공기가 빠르게 사라집니다. 포스터가 숨 쉴 공간을 남길지, 증거가 화면을 끝까지 점령하게 둘지 선택합니다.",
    choices: [
      { label: "마진 복원", description: "테두리 밖 침범을 되돌린다.", difficultyMod: -2, statBonus: 2 },
      { label: "끝까지 밀어붙임", description: "오브젝트를 가장자리로 더 민다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { spacing: 18, objectScale: -8, density: -6 },
      greatSuccess: { spacing: 12, objectScale: -4 },
      success: { spacing: 8 },
      fail: { spacing: -10, objectScale: 8, density: 6 },
      criticalFail: { spacing: -16, objectScale: 12, density: 10 }
    }
  },
  {
    title: "유실된 필름 컷",
    stat: "Experiment",
    difficulty: 16,
    description: "중간 컷이 빠져 이미지가 연속성을 잃었습니다. 공백을 메우거나, 불연속 자체를 구조로 삼아야 합니다.",
    choices: [
      { label: "컷 재배열", description: "비어 있는 흐름을 다시 잇는다.", difficultyMod: -1, statBonus: 2 },
      { label: "단절 노출", description: "끊긴 리듬을 더 과감하게 드러낸다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { novelty: 12, fragmentLevel: 8, gridStrength: 6 },
      greatSuccess: { novelty: 10, fragmentLevel: 6 },
      success: { novelty: 8, fragmentLevel: 4 },
      fail: { fragmentLevel: 12, paperShift: 8, distortion: 8 },
      criticalFail: { fragmentLevel: 18, paperShift: 12, distortion: 12 }
    }
  },
  {
    title: "뒤엉킨 색좌표",
    stat: "Sense",
    difficulty: 16,
    description: "색 견본 순서가 뒤섞여 의도치 않은 충돌이 생깁니다. 정리하면 강한 팔레트가 되고, 놓치면 피로한 혼합이 남습니다.",
    choices: [
      { label: "색좌표 정리", description: "기준색을 다시 세운다.", difficultyMod: -1, statBonus: 2 },
      { label: "충돌 유지", description: "색 싸움을 포스터의 긴장으로 둔다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { harmony: 12, colorVariance: 10, blendIntensity: 8 },
      greatSuccess: { harmony: 10, colorVariance: 8 },
      success: { harmony: 6, colorVariance: 6 },
      fail: { harmony: -10, colorVariance: 14, blendIntensity: 10 },
      criticalFail: { harmony: -16, colorVariance: 20, blendIntensity: 14 }
    }
  },
  {
    title: "노트의 역주행",
    stat: "Thinking",
    difficulty: 16,
    description: "기록 순서가 거꾸로 배치되어 읽는 흐름이 무너집니다. 다시 선형 구조를 만들지, 역순 리듬을 받아들일지 선택해야 합니다.",
    choices: [
      { label: "읽기 순서 복원", description: "정보 흐름을 다시 앞에서 뒤로 돌린다.", difficultyMod: -2, statBonus: 1 },
      { label: "역순 채택", description: "거꾸로 읽히는 흐름을 디자인으로 삼는다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { clutter: 10, gridStrength: 8, spacing: 4 },
      greatSuccess: { clutter: 8, gridStrength: 6 },
      success: { clutter: 6 },
      fail: { gridBreak: 8, clutter: 12, density: 6 },
      criticalFail: { gridBreak: 12, clutter: 16, density: 10 }
    }
  },
  {
    title: "밀실의 정렬음",
    stat: "Order",
    difficulty: 14,
    description: "보이지 않는 축이 일정한 간격으로 신호를 보냅니다. 그 리듬을 읽으면 질서가 돌아오고, 놓치면 잔진동만 남습니다.",
    choices: [
      { label: "신호 추적", description: "간격과 칼럼을 다시 측정한다.", difficultyMod: -2, statBonus: 1 },
      { label: "리듬 왜곡", description: "반복 간격을 의도적으로 흔든다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 16, harmony: 6, spacing: 4 },
      greatSuccess: { gridStrength: 12, harmony: 4 },
      success: { gridStrength: 8 },
      fail: { gridBreak: 8, distortion: 4 },
      criticalFail: { gridBreak: 12, distortion: 8, density: 4 }
    }
  },
  {
    title: "잘못 접힌 안내문",
    stat: "Void",
    difficulty: 15,
    description: "접힌 안내문이 예상보다 큰 면적을 차지합니다. 접힘 자체를 숨길지, 여백 속 물성으로 남길지 정해야 합니다.",
    choices: [
      { label: "접힘 숨김", description: "표면 흔적을 최소화한다.", difficultyMod: -1, statBonus: 1 },
      { label: "접힘 노출", description: "물성을 과감히 남긴다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { spacing: 14, paperShift: -6, harmony: 4 },
      greatSuccess: { spacing: 10, paperShift: -4 },
      success: { spacing: 8 },
      fail: { paperShift: 10, density: 8, spacing: -6 },
      criticalFail: { paperShift: 14, density: 12, spacing: -10 }
    }
  },
  {
    title: "과잉한 표본실",
    stat: "Experiment",
    difficulty: 17,
    description: "분류 중이던 표본이 한 장 위에 과도하게 소환됩니다. 적당한 파손으로 남길지, 완전히 증식시킬지 선택합니다.",
    choices: [
      { label: "표본 억제", description: "증식 전에 개수를 줄인다.", difficultyMod: -1, statBonus: 2 },
      { label: "표본 군집화", description: "군집 자체를 중심 장면으로 만든다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { novelty: 12, clutter: 10, fragmentLevel: 8 },
      greatSuccess: { novelty: 10, clutter: 8 },
      success: { novelty: 8, clutter: 6 },
      fail: { clutter: 14, fragmentLevel: 10, density: 8 },
      criticalFail: { clutter: 18, fragmentLevel: 16, density: 12 }
    }
  },
  {
    title: "어긋난 증언 색인",
    stat: "Thinking",
    difficulty: 15,
    description: "증언 조각의 순서와 중요도가 서로 맞지 않습니다. 다시 분류하면 계층이 살아나고, 놓치면 잡음이 핵심을 덮습니다.",
    choices: [
      { label: "계층 재분류", description: "중요도와 순서를 다시 매긴다.", difficultyMod: -2, statBonus: 1 },
      { label: "동시 노출", description: "여러 계층을 한 번에 노출한다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { clutter: 10, gridStrength: 8, density: 6 },
      greatSuccess: { clutter: 8, density: 4 },
      success: { clutter: 6 },
      fail: { clutter: 12, spacing: -6, gridBreak: 6 },
      criticalFail: { clutter: 16, spacing: -10, gridBreak: 10 }
    }
  },
  {
    title: "잔광의 과열",
    stat: "Sense",
    difficulty: 16,
    description: "표면 위 잔광이 이미지 윤곽을 집어삼킵니다. 빛을 제어하면 또렷한 강조가 되고, 놓치면 모든 것이 번져버립니다.",
    choices: [
      { label: "광량 감소", description: "발광 면적을 줄여 형태를 살린다.", difficultyMod: -1, statBonus: 2 },
      { label: "잔광 확장", description: "빛 번짐을 적극적으로 밀어붙인다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { blendIntensity: 12, harmony: 8, colorVariance: 8 },
      greatSuccess: { blendIntensity: 8, harmony: 6 },
      success: { blendIntensity: 6 },
      fail: { blendIntensity: 14, harmony: -8, distortion: 4 },
      criticalFail: { blendIntensity: 20, harmony: -12, distortion: 8 }
    }
  },
  {
    title: "지워진 경계선",
    stat: "Order",
    difficulty: 17,
    description: "구획선 일부가 사라져 경계가 흐려집니다. 다시 선을 세우지 못하면 모든 요소가 애매한 중간지대에 걸립니다.",
    choices: [
      { label: "경계 복원", description: "삭제된 라인을 다시 세운다.", difficultyMod: -2, statBonus: 2 },
      { label: "경계 해체", description: "불명확한 면분할을 더 확장한다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { gridStrength: 18, gridBreak: -8, spacing: 4 },
      greatSuccess: { gridStrength: 12, gridBreak: -6 },
      success: { gridStrength: 8, gridBreak: -4 },
      fail: { gridBreak: 10, density: 6, distortion: 4 },
      criticalFail: { gridBreak: 16, density: 10, distortion: 8 }
    }
  },
  {
    title: "감춰진 빈칸",
    stat: "Void",
    difficulty: 14,
    description: "비어 있어야 할 공간에 미세한 단서가 숨어 있습니다. 남길지 지울지에 따라 포스터의 호흡이 완전히 달라집니다.",
    choices: [
      { label: "공백 보존", description: "읽히지 않는 기척만 남겨둔다.", difficultyMod: -1, statBonus: 2 },
      { label: "빈칸 채우기", description: "의심스러운 자리를 모두 메운다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { spacing: 16, density: -6, harmony: 4 },
      greatSuccess: { spacing: 12, density: -4 },
      success: { spacing: 8 },
      fail: { density: 8, clutter: 6, spacing: -8 },
      criticalFail: { density: 12, clutter: 10, spacing: -12 }
    }
  },
  {
    title: "분산된 증거핀",
    stat: "Experiment",
    difficulty: 15,
    description: "찢긴 조각들이 원본을 떠나 다른 위치로 도망칩니다. 분산을 조절하면 리듬이 되고, 놓치면 장면은 파편으로만 남습니다.",
    choices: [
      { label: "산개 통제", description: "튀는 조각 수를 제한한다.", difficultyMod: -1, statBonus: 1 },
      { label: "전면 산개", description: "흩어진 조각을 적극적으로 늘린다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { fragmentLevel: 10, paperShift: 8, novelty: 8 },
      greatSuccess: { fragmentLevel: 8, paperShift: 6 },
      success: { fragmentLevel: 6 },
      fail: { fragmentLevel: 14, paperShift: 10, distortion: 8 },
      criticalFail: { fragmentLevel: 18, paperShift: 14, distortion: 12 }
    }
  },
  {
    title: "흔들리는 셔터",
    stat: "Experiment",
    difficulty: 16,
    description: "노출 시간이 길어지며 잔상이 끌려갑니다. 흔들림을 억제하면 날카로운 긴장이 남고, 놓치면 모든 형체가 이동 흔적으로 번집니다.",
    choices: [
      { label: "셔터 고정", description: "흔들림을 억제해 선명도를 지킨다.", difficultyMod: -1, statBonus: 2 },
      { label: "흔들림 수용", description: "잔상을 의도적 운동감으로 바꾼다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { motionBlur: 10, novelty: 8, distortion: 4 },
      greatSuccess: { motionBlur: 8, novelty: 6 },
      success: { motionBlur: 6 },
      fail: { motionBlur: 14, blurAmount: 4, distortion: 8 },
      criticalFail: { motionBlur: 22, blurAmount: 8, distortion: 12 }
    }
  },
  {
    title: "초점 이탈 보고서",
    stat: "Thinking",
    difficulty: 15,
    description: "핵심 증거에 초점이 맞지 않습니다. 중심을 다시 잡으면 구조가 살아나고, 놓치면 포스터 전체가 불분명한 상태로 봉인됩니다.",
    choices: [
      { label: "초점 재조정", description: "중심 레이어만 다시 선명하게 세운다.", difficultyMod: -2, statBonus: 1 },
      { label: "흐림 유지", description: "애매함 자체를 분위기로 남긴다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { blurAmount: 6, harmony: 6, spacing: 4 },
      greatSuccess: { blurAmount: 4, harmony: 4 },
      success: { blurAmount: 3 },
      fail: { blurAmount: 10, motionBlur: 4, clutter: 6 },
      criticalFail: { blurAmount: 16, motionBlur: 8, clutter: 10 }
    }
  },
  {
    title: "유체 유출 사고",
    stat: "Experiment",
    difficulty: 17,
    description: "화면 표면 위로 액체 같은 흐름이 번집니다. 흐름을 통제하면 살아 있는 변형이 되고, 실패하면 전체 레이어가 젖은 것처럼 일그러집니다.",
    choices: [
      { label: "흐름 봉합", description: "왜곡이 번지는 방향을 차단한다.", difficultyMod: -1, statBonus: 2 },
      { label: "유동 개방", description: "유체처럼 밀리는 표면을 적극 허용한다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { fluidWarp: 12, novelty: 10, paperShift: 6 },
      greatSuccess: { fluidWarp: 10, novelty: 8 },
      success: { fluidWarp: 8 },
      fail: { fluidWarp: 18, distortion: 10, blurAmount: 4 },
      criticalFail: { fluidWarp: 26, distortion: 14, blurAmount: 8 }
    }
  },
  {
    title: "반전 인화",
    stat: "Sense",
    difficulty: 16,
    description: "인화 과정에서 명암과 색 관계가 뒤집히기 시작합니다. 반전을 제어하면 강한 대비가 되고, 놓치면 화면 전체가 낯선 음화로 변합니다.",
    choices: [
      { label: "음영 제어", description: "반전 범위를 제한해 일부만 뒤집는다.", difficultyMod: -1, statBonus: 2 },
      { label: "전면 반전", description: "낯선 톤을 포스터 전체로 확장한다.", difficultyMod: 3, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { invertLevel: 18, harmony: 6, blendIntensity: 4 },
      greatSuccess: { invertLevel: 12, harmony: 4 },
      success: { invertLevel: 8 },
      fail: { invertLevel: 28, colorVariance: 10, blendIntensity: 8 },
      criticalFail: { invertLevel: 40, colorVariance: 16, blendIntensity: 12 }
    }
  },
  {
    title: "무채색 봉인",
    stat: "Void",
    difficulty: 15,
    description: "색채를 제거하면 구조가 또렷해지지만 온도도 사라집니다. 비워내기에 성공하면 냉정한 정리가 되고, 실패하면 감각 자체가 증발합니다.",
    choices: [
      { label: "절제된 탈색", description: "부분적으로만 색을 거둔다.", difficultyMod: -1, statBonus: 2 },
      { label: "완전 탈색", description: "색채를 거의 모두 제거한다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { grayscaleLevel: 30, saturationLevel: -18, spacing: 6 },
      greatSuccess: { grayscaleLevel: 22, saturationLevel: -14 },
      success: { grayscaleLevel: 16, saturationLevel: -10 },
      fail: { grayscaleLevel: 40, saturationLevel: -28, harmony: -6 },
      criticalFail: { grayscaleLevel: 62, saturationLevel: -44, harmony: -10 }
    }
  },
  {
    title: "과채도 경보",
    stat: "Sense",
    difficulty: 17,
    description: "경고등처럼 채도가 치솟습니다. 통제하면 강한 신호가 되고, 실패하면 모든 색이 서로를 밀어내며 포스터가 비명을 지릅니다.",
    choices: [
      { label: "신호 조율", description: "강한 색을 좁은 범위로 제한한다.", difficultyMod: -2, statBonus: 1 },
      { label: "전면 과열", description: "채도를 거의 경보 수준까지 밀어올린다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { saturationLevel: 22, colorVariance: 12, blendIntensity: 6 },
      greatSuccess: { saturationLevel: 16, colorVariance: 8 },
      success: { saturationLevel: 12, colorVariance: 6 },
      fail: { saturationLevel: 34, colorVariance: 14, harmony: -8 },
      criticalFail: { saturationLevel: 48, colorVariance: 20, harmony: -14 }
    }
  },
  {
    title: "기하학적 침입",
    stat: "Order",
    difficulty: 16,
    description: "정체불명의 도형 표식이 증거판 위로 침입합니다. 통제하면 구조 보강재가 되고, 실패하면 차갑고 거친 개입으로 남습니다.",
    choices: [
      { label: "도형 정렬", description: "기하 형태를 그리드 안으로 고정한다.", difficultyMod: -1, statBonus: 2 },
      { label: "도형 방출", description: "도형을 자유롭게 흩뿌려 장면에 침입시킨다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { vectorCount: 18, vectorScale: 12, vectorOpacity: 10, gridStrength: 8 },
      greatSuccess: { vectorCount: 14, vectorScale: 10, vectorOpacity: 8 },
      success: { vectorCount: 10, vectorScale: 8, vectorOpacity: 6 },
      fail: { vectorCount: 18, vectorScale: 14, vectorEnergy: 10, gridBreak: 6 },
      criticalFail: { vectorCount: 24, vectorScale: 18, vectorEnergy: 16, gridBreak: 10 }
    }
  },
  {
    title: "원형 도식 소환",
    stat: "Thinking",
    difficulty: 15,
    description: "사건을 설명할 수 없는 원형 도식이 화면에 떠오릅니다. 구조를 읽어내면 다이어그램이 되고, 실패하면 설명 불가능한 잔상만 남습니다.",
    choices: [
      { label: "도식 해석", description: "링과 축을 읽어 의미를 부여한다.", difficultyMod: -2, statBonus: 1 },
      { label: "도식 증폭", description: "원형 기호를 포스터 전면으로 확장한다.", difficultyMod: 2, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { vectorCount: 16, vectorScale: 14, vectorOpacity: 10, novelty: 8 },
      greatSuccess: { vectorCount: 12, vectorScale: 12, vectorOpacity: 8 },
      success: { vectorCount: 10, vectorScale: 8 },
      fail: { vectorCount: 18, vectorScale: 16, vectorEnergy: 8, clutter: 6 },
      criticalFail: { vectorCount: 22, vectorScale: 20, vectorEnergy: 14, clutter: 10 }
    }
  },
  {
    title: "궤적 측정선",
    stat: "Experiment",
    difficulty: 16,
    description: "움직임을 따라가는 벡터 선이 화면 위를 스치기 시작합니다. 잘 잡으면 사건의 흐름이 되고, 실패하면 모든 장면을 베어낸 흔적이 됩니다.",
    choices: [
      { label: "측정선 통제", description: "선의 방향과 길이를 제한한다.", difficultyMod: -1, statBonus: 1 },
      { label: "궤적 폭주", description: "선이 화면 전체를 가로지르게 둔다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { vectorCount: 14, vectorEnergy: 12, motionBlur: 4, novelty: 6 },
      greatSuccess: { vectorCount: 12, vectorEnergy: 10 },
      success: { vectorCount: 8, vectorEnergy: 8 },
      fail: { vectorCount: 18, vectorEnergy: 16, distortion: 8, motionBlur: 6 },
      criticalFail: { vectorCount: 24, vectorEnergy: 22, distortion: 12, motionBlur: 10 }
    }
  },
  {
    title: "표식의 과밀화",
    stat: "Void",
    difficulty: 15,
    description: "비어 있던 공간에 점과 선과 사각 표식이 조금씩 눌러앉습니다. 정리하지 못하면 여백은 기호의 소음으로 덮입니다.",
    choices: [
      { label: "표식 절제", description: "필요한 표식만 남겨 여백을 지킨다.", difficultyMod: -2, statBonus: 1 },
      { label: "표식 수용", description: "벡터 마킹을 층처럼 쌓아 올린다.", difficultyMod: 2, statBonus: 2 }
    ],
    effects: {
      criticalSuccess: { vectorCount: 10, vectorOpacity: 8, spacing: 6 },
      greatSuccess: { vectorCount: 8, vectorOpacity: 6, spacing: 4 },
      success: { vectorCount: 6, vectorOpacity: 4 },
      fail: { vectorCount: 16, vectorOpacity: 12, density: 8, spacing: -6 },
      criticalFail: { vectorCount: 22, vectorOpacity: 16, density: 12, spacing: -10 }
    }
  },
  {
    title: "증거 교란 프로토콜",
    lateRare: true,
    stat: "Experiment",
    difficulty: 18,
    description: "후반 기록이 봉인되기 직전, 모든 조각 배치가 한 번 더 무작위 재배열됩니다. 같은 모체에서 떨어져 있던 파편들도 더 이상 제자리 근처에 머물지 않습니다.",
    choices: [
      { label: "교란 통제", description: "배치 섞임을 제한하고 일부 구조를 보존한다.", difficultyMod: -1, statBonus: 2 },
      { label: "전면 재배열", description: "모든 조각을 포스터 전역으로 흩뿌린다.", difficultyMod: 3, statBonus: 3 }
    ],
    effects: {
      criticalSuccess: { fragmentRemix: 36, fragmentLevel: 10, paperShift: 10, novelty: 10 },
      greatSuccess: { fragmentRemix: 48, fragmentLevel: 12, paperShift: 12, novelty: 8 },
      success: { fragmentRemix: 60, fragmentLevel: 14, paperShift: 14, novelty: 6 },
      fail: { fragmentRemix: 82, fragmentLevel: 18, paperShift: 18, distortion: 10 },
      criticalFail: { fragmentRemix: 100, fragmentLevel: 22, paperShift: 22, distortion: 14, clutter: 10 }
    }
  }
];
