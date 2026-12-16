import type { TopicId } from "./types";

// 소방시설법 시행규칙 제28조 별표 6 (2026.10.19 시행본)
export const fireAnnex = "https://www.law.go.kr/LSW/flDownload.do?gubun=&flSeq=170680885&bylClsCd=110201";

interface FireSubject {
  id: TopicId;
  stage: 1 | 2;
  name: string;
  chapters: { title: string; details: string[]; terms?: string[] }[];
  note?: string;
}

const inspection = "각 소방시설별 점검절차 및 점검방법 포함";
const lawScope =
  "각 법률의 시행령·시행규칙 및 개정 이력 포함. 건축법령은 방화구획·내화구조·건축물 마감재료·직통계단·피난계단·특별피난계단·비상용승강기·피난용승강기·피난안전구역·배연창 등 피난시설, 방화구획 및 방화시설 등 소방시설등 자체점검 관련 사항으로 한정";

// terms refers to existing lesson keys, independent of stage and chapter labels.
export const fireSubjects: FireSubject[] = [
  {
    id: "fm-management",
    stage: 1,
    name: "소방안전관리론",
    chapters: [
      { title: "연소이론", details: ["연소 및 연소현상"], terms: ["연소의 4요소", "가연물", "산화제"] },
      {
        title: "화재현상",
        details: ["화재 및 화재현상", "건축물의 화재현상"],
        terms: ["전도", "대류", "복사", "열방출률", "열유속", "플래시오버", "온도"],
      },
      { title: "위험물", details: ["위험물 안전관리"] },
      { title: "소방안전", details: ["소방안전관리", "소화론", "소화약제"] },
    ],
  },
  {
    id: "fm-mechanical",
    stage: 1,
    name: "소방기계 점검실무",
    chapters: [
      {
        title: "소방유체역학",
        details: [
          "유체의 기본적 성질",
          "유체정역학",
          "유체유동의 해석",
          "관내의 유동",
          "펌프 및 송풍기의 성능 특성",
        ],
        terms: [
          "밀도",
          "압력",
          "정수압 차",
          "체적 유량",
          "평균 유속",
          "연속 방정식",
          "파스칼의 원리",
          "부력",
          "베르누이 방정식",
          "게이지압",
        ],
      },
      {
        title: "소방 관련 열역학",
        details: ["열역학 기초 및 열역학 법칙", "상태변화", "이상기체 및 카르노사이클", "열전달 기초"],
      },
      {
        title: "소방기계설비 및 화재안전기준",
        details: [
          "소화기구",
          "옥내소화전설비, 옥외소화전설비",
          "스프링클러설비(간이스프링클러설비 및 조기진압형스프링클러설비 포함)",
          "물분무등소화설비",
          "피난기구 및 인명구조기구",
          "소화용수설비",
          "제연설비",
          "연결송수관설비",
          "연결살수설비",
          "연소방지설비",
          "기타 소방기계 관련 설비",
        ],
      },
    ],
    note: inspection,
  },
  {
    id: "fm-electric",
    stage: 1,
    name: "소방전기 점검실무",
    chapters: [
      {
        title: "전기회로",
        details: ["직류회로", "정전용량과 자기회로", "교류회로"],
        terms: [
          "전류",
          "전압",
          "저항",
          "옴의 법칙",
          "전력",
          "전력량",
          "직렬 연결",
          "병렬 연결",
          "전압 분배",
          "전류 분배",
        ],
      },
      { title: "전기기기", details: ["전기기기", "전기계측"] },
      { title: "제어회로", details: ["자동제어의 기초", "시퀀스 제어회로", "제어기기 및 응용"] },
      { title: "전자회로", details: ["전자회로"] },
      {
        title: "소방전기설비 및 화재안전기준",
        details: [
          "경보설비",
          "유도등",
          "비상조명등(휴대용비상조명등 포함)",
          "비상콘센트설비",
          "무선통신보조설비",
          "기타 소방전기 관련 설비",
        ],
      },
    ],
    note: inspection,
  },
  {
    id: "fm-law",
    stage: 1,
    name: "소방 관계 법령",
    chapters: [
      { title: "소방시설 설치 및 관리에 관한 법률", details: [] },
      { title: "화재의 예방 및 안전관리에 관한 법률", details: [] },
      { title: "소방기본법", details: [] },
      { title: "다중이용업소의 안전관리에 관한 특별법", details: [] },
      {
        title: "건축법",
        details: [
          "건축물의 피난·방화구조 등의 기준에 관한 규칙",
          "건축물의 설비기준 등에 관한 규칙",
          "건축물의 구조기준 등에 관한 규칙",
        ],
      },
      { title: "초고층 및 지하연계 복합건축물 재난관리에 관한 특별법", details: [] },
    ],
    note: lawScope,
  },
  {
    id: "fm-inspection",
    stage: 2,
    name: "소방시설등 점검실무",
    chapters: [
      {
        title: "소방대상물 확인 및 분석",
        details: ["대상물 분석하기", "소방시설 구성요소 분석", "소방시설 설계계산서 분석"],
      },
      {
        title: "소방시설 점검",
        details: ["현황자료 검토", "소방시설 시공상태 점검", "소방시설 작동 및 종합 점검"],
      },
      {
        title: "소방시설 유지관리",
        details: ["소방시설의 운용 및 유지관리", "소방시설의 유지보수 및 일상점검"],
      },
    ],
  },
  {
    id: "fm-maintenance",
    stage: 2,
    name: "소방시설등 관리실무",
    chapters: [
      {
        title: "관련 서류의 작성",
        details: ["소방계획서의 작성", "재난예방 및 피해경감계획서 작성", "각종 소방시설등 점검표의 작성"],
      },
      { title: "유지관리계획의 수립", details: ["소방시설 유지관리계획서 작성", "인력 및 장비 운영"] },
    ],
  },
];
