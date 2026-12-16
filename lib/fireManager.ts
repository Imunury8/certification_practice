import { fireAnnex, fireSubjects } from "./fireSubjects";
import type { ConceptSection } from "./concepts";
import type { Topic, QuestionTemplate } from "./types";

export const fireNotice = "https://www.q-net.or.kr/man004.do?ARTL_SEQ=5211270&BOARD_ID=Q001&gId=34&id=man00402";
const syllabus = "https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1032685151";

interface Unit {
  id: Topic["id"];
  source: string;
  href: string;
  lessons: [term: string, definition: string, example: string, tip: string][];
}

const units: Unit[] = [
  {
    id: "fm-management",
    source: "NIST · Fire Dynamics",
    href: "https://www.nist.gov/el/fire-research-division-73300/firegov-fire-service/fire-dynamics",
    lessons: [
      [
        "전도",
        "물질 내부나 접촉면을 통해 에너지가 전달되는 현상",
        "한쪽 끝만 가열한 금속 막대의 반대쪽이 뜨거워졌다.",
        "물체의 전체 이동 없이 접촉한 부분을 따라 열이 이동합니다.",
      ],
      [
        "대류",
        "기체나 액체의 흐름을 따라 열이 이동하는 현상",
        "뜨거운 공기가 위로 이동하며 천장에 열을 전달한다.",
        "유체 자체의 이동이 단서입니다.",
      ],
      [
        "복사",
        "전자기파를 통한 열전달 방식",
        "진공 공간을 사이에 둔 두 물체 사이에서 열이 이동했다.",
        "매질이 없어도 열을 전달할 수 있습니다.",
      ],
      [
        "열방출률",
        "화재가 단위 시간에 방출하는 에너지",
        "10초 동안 방출된 에너지 500 kJ을 10초로 나눠 50 kW를 얻었다.",
        "에너지는 J, 에너지를 시간으로 나눈 값은 W입니다.",
      ],
      [
        "열유속",
        "단위 면적을 통과하는 단위 시간당 열에너지",
        "벽면이 받는 열전달률을 면적으로 나누어 kW/m²로 표시했다.",
        "면적당 값인지 확인하세요. 균일한 경우 열전달률을 면적으로 나눕니다.",
      ],
      [
        "플래시오버",
        "구획 안의 가연성 표면 대부분이 거의 동시에 착화하며 전면 화재로 전이하는 현상",
        "한정된 부위에서 성장하던 실내 화재가 복사열로 방 전체에 급격히 확산됐다.",
        "특정 온도 하나보다 구획 전체의 급격한 전이가 핵심입니다.",
      ],
      [
        "연소의 4요소",
        "가연물·산화제·열·지속적인 연쇄반응을 함께 설명하는 모형",
        "연소 삼각형에 화학적 연쇄반응을 더한 사면체로 그렸다.",
        "세 요소에 연쇄반응을 더해 기억하세요.",
      ],
      [
        "가연물",
        "연소 반응에서 연료 역할을 하는 물질",
        "나무가 타는 현상에서 나무가 맡은 역할을 분류한다.",
        "연료와 산화제를 구별하세요.",
      ],
      [
        "산화제",
        "연소 반응에서 연료를 산화시키는 물질",
        "나무가 탈 때 공기 중 산소가 맡은 역할을 분류한다.",
        "공기 전체와 산소 성분을 구별하세요.",
      ],
      [
        "온도",
        "물체의 열적 상태를 나타내며 열이 이동하는 방향을 결정하는 물리량",
        "실내 두 지점의 측정값을 섭씨 단위로 비교했다.",
        "열은 온도 차로 전달되는 에너지입니다.",
      ],
    ],
  },
  {
    id: "fm-mechanical",
    source: "OpenStax · 유체역학",
    href: "https://openstax.org/books/university-physics-volume-1/pages/14-key-equations",
    lessons: [
      [
        "밀도",
        "단위 부피당 질량",
        "물 2 m³의 질량 2,000 kg을 부피로 나눴다.",
        "ρ = m/V이며 SI 단위는 kg/m³입니다.",
      ],
      [
        "압력",
        "단위 면적당 수직으로 작용하는 힘",
        "면적 2 m²에 수직으로 100 N이 균일하게 작용해 50 Pa을 얻었다.",
        "p = F/A입니다. 면적은 m²로 환산하세요.",
      ],
      [
        "정수압 차",
        "정지한 일정 밀도 유체에서 깊이 차에 의한 압력 차",
        "물속에서 1 m 더 내려가면 약 9.8 kPa만큼 커지는 값을 계산했다.",
        "Δp = ρgΔh입니다. 같은 유체에서 깊어질수록 압력이 증가합니다.",
      ],
      [
        "체적 유량",
        "단위 시간에 단면을 통과하는 유체의 부피",
        "30초간 통과한 물 90 L를 시간으로 나누어 3 L/s를 얻었다.",
        "Q = A v입니다. v는 단면 평균 유속입니다.",
      ],
      [
        "평균 유속",
        "체적 유량을 유로 단면적으로 나눈 값",
        "0.06 m³/s를 단면적 0.02 m²로 나눠 3 m/s를 얻었다.",
        "v = Q/A이며 지름과 면적을 구분하세요.",
      ],
      [
        "연속 방정식",
        "질량 보존을 유동에 적용한 관계식",
        "누설과 분기가 없는 정상 비압축성 흐름에서 단면적이 절반이 되자 평균 유속이 두 배가 됐다.",
        "같은 유로에서 A₁v₁ = A₂v₂가 되는 조건을 확인하세요.",
      ],
      [
        "파스칼의 원리",
        "밀폐된 정지 유체에 가한 압력 변화가 유체 전체에 그대로 전달되는 원리",
        "두 피스톤의 면적이 달라도 외부에서 더한 압력 변화는 같다.",
        "같은 것은 압력 변화입니다. 힘은 면적에 따라 달라집니다.",
      ],
      [
        "부력",
        "유체의 압력 차로 잠긴 물체가 받는 위쪽 합력",
        "물체를 물속에 담그자 밀려난 물의 무게만큼 겉보기 무게가 줄었다.",
        "밀려난 유체의 부피와 밀도를 사용합니다.",
      ],
      [
        "베르누이 방정식",
        "이상적인 정상 비압축성 흐름의 유선을 따라 압력·운동·위치 에너지의 관계를 나타내는 식",
        "손실과 외부 일이 없는 같은 높이의 유선에서 유속이 증가하자 정압이 감소했다.",
        "p + ρv²/2 + ρgh가 일정한 조건을 먼저 확인하세요.",
      ],
      [
        "게이지압",
        "절대압에서 주변 대기압을 뺀 값",
        "절대압 150 kPa에서 대기압 100 kPa을 빼 50 kPa을 구했다.",
        "대기압과 같은 상태에서 0입니다.",
      ],
    ],
  },
  {
    id: "fm-electric",
    source: "OpenStax · 전기회로",
    href: "https://openstax.org/books/physics/pages/19-key-equations",
    lessons: [
      [
        "전류",
        "단면을 단위 시간에 통과하는 전하량",
        "2초 동안 6 C이 지나가 평균 3 A를 얻었다.",
        "I = ΔQ/Δt이며 단위는 A입니다.",
      ],
      [
        "전압",
        "두 지점 사이의 전위차",
        "전하 2 C당 전기적 위치 에너지 차가 12 J이므로 6 V를 얻었다.",
        "1 V는 1 J/C입니다.",
      ],
      [
        "저항",
        "전류 흐름을 방해하는 정도를 나타내는 전기량",
        "저항기에 걸린 12 V를 전류 3 A로 나누어 4 Ω을 얻었다.",
        "R = V/I이며 단위는 Ω입니다.",
      ],
      [
        "옴의 법칙",
        "저항이 일정할 때 전압과 전류가 비례한다는 관계",
        "동일한 저항기에 가한 전압을 두 배로 하자 전류도 두 배가 됐다.",
        "V = IR입니다. 저항이 일정하다는 조건을 확인하세요.",
      ],
      [
        "전력",
        "단위 시간당 변환되는 전기 에너지",
        "직류 12 V에서 2 A가 흐르는 부하의 소비량을 24 W로 표시했다.",
        "직류에서 P = VI입니다. W와 Wh를 구분하세요.",
      ],
      [
        "전력량",
        "일정 시간 동안 소비한 전기 에너지",
        "100 W 기기를 3시간 사용해 300 Wh를 얻었다.",
        "전력이 일정하면 E = Pt이며 1 Wh는 3,600 J입니다.",
      ],
      [
        "직렬 연결",
        "각 소자를 하나의 분기 없는 경로에 잇는 방식",
        "두 저항기에 같은 전류가 차례로 흐르며 합성저항은 각 저항의 합이다.",
        "저항값이 다르면 각 전압 강하도 달라집니다.",
      ],
      [
        "병렬 연결",
        "각 소자의 양 끝을 공통된 두 지점에 각각 잇는 방식",
        "서로 다른 저항기 양단 전압이 같고 전체 전류는 가지 전류의 합이다.",
        "양의 저항을 병렬로 잇는 경우 합성저항은 가장 작은 저항보다 작습니다.",
      ],
      [
        "전압 분배",
        "직렬 저항 회로에서 전체 전압이 각 저항에 비례해 나뉘는 관계",
        "직렬 2 Ω과 4 Ω에 총 12 V를 가하자 각각 4 V와 8 V가 걸렸다.",
        "공통 전류에 각 저항값을 곱합니다.",
      ],
      [
        "전류 분배",
        "병렬 저항 회로에서 전체 전류가 가지 저항에 반비례해 나뉘는 관계",
        "병렬 2 Ω과 4 Ω에 총 6 A가 들어가 각각 4 A와 2 A로 나뉘었다.",
        "각 가지의 공통 전압을 해당 저항값으로 나눕니다.",
      ],
    ],
  },
];

// Only the original units have question banks. The syllabus also includes unpopulated subjects.
export const fireConcepts: ConceptSection[] = fireSubjects.map(({ id, stage, name, chapters, note }) => {
  const unit = units.find((item) => item.id === id);
  const items = (unit?.lessons ?? []).map(([term, summary, example, examTip]) => ({
    term,
    summary,
    details: ["적용 예시: " + example],
    examTip,
  }));
  return {
    topicId: id,
    title: stage + "차 · " + name,
    description: note,
    chapters: chapters.map(({ title, details, terms }) => ({
      title,
      description: details.join(" · "),
      items: items.filter((item) => terms?.includes(item.term)),
    })),
    sources: [
      { label: "소방시설법 시행규칙 제28조 별표 6 · 과목별 세부 항목", href: fireAnnex },
      { label: "시행령 제39조 · 2026.10.2 시행본", href: syllabus },
      { label: "큐넷 · 2027년 이후 개편", href: fireNotice },
      ...(unit ? [{ label: unit.source, href: unit.href }] : []),
    ],
    items,
  };
});

export const fireTopics: Topic[] = fireConcepts
  .filter((section) => section.items.length > 0)
  .map((section) => ({
    id: section.topicId,
    name: section.title!,
    description: section.items.map(({ term }) => term).join(" · "),
    keywords: section.items.map(({ term }) => term),
  }));

const exercises: QuestionTemplate[] = units.flatMap(({ id: topicId, lessons }) =>
  lessons.flatMap(([keyword, definition, example, tip], index): QuestionTemplate[] => {
    const options = [0, 1, 4, 7].map((offset) => lessons[(index + offset) % lessons.length]);
    const common = { topicId, keyword, explanation: keyword + " · " + definition + ". " + tip };
    return [
      {
        ...common,
        type: "short",
        prompt: "이 설명에 해당하는 용어는?\n" + definition,
        answer: keyword,
        choices: options.map((row) => row[0]),
      },
      {
        ...common,
        type: "scenario",
        prompt: "다음 사례에 해당하는 개념은?\n" + example,
        answer: keyword,
        choices: options.map((row) => row[0]),
      },
      {
        ...common,
        type: "scenario",
        prompt: keyword + "에 대한 설명으로 알맞은 것은?",
        answer: definition,
        choices: options.map((row) => row[1]),
      },
    ];
  }),
);

export const fireQuestions = exercises.filter((q) => q.type === "short");
export const fireApplied = Object.fromEntries(
  units.map((unit) => [unit.id, exercises.filter((q) => q.topicId === unit.id && q.type === "scenario")]),
);
