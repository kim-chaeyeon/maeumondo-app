// Figma 마음온도 · 컬러 팔레트 (200:2136)
export const colors = {
  primary: '#FA7959', // 주요 버튼
  questionAccent: '#C2452D', // 오늘의 질문
  inviteText: '#753E2E', // 초대 문구
  nudgeBackground: '#FCE5DA', // 콕 찌르기
  waitingBackground: '#FBE6D9', // 대기 안내
  background: '#FDF4E4', // 화면 배경
  card: '#FFFAF1', // 질문 카드 · 메뉴
  selectionCard: '#FFFCF6', // 선택 카드
  inputBorder: '#E8D1C3', // 입력란 테두리
  divider: '#DDD0BE', // 상단 구분선
  bodyText: '#34241E', // 질문 본문
  titleText: '#35241E', // 제목 · 확인 표시
  secondaryText: '#6E574C', // 날짜 · 보조 글자
  stepText: '#6F5246', // 단계 안내
  onPrimary: '#FFFFFF', // 주요 버튼 글자
  unansweredBackground: '#F6EDE0', // 미답변 배경
  answerBackground: '#E8EFE3', // 답변 상태 배경
  completedText: '#375841', // 답변 완료
  interpretationCard: '#E5EDDF', // AI 통역 카드
  interpretationText: '#36513A', // AI 통역 글자
  kakao: '#FADE00', // Figma 시작 화면 로그인 버튼
  introText: '#352018', // 팔레트 외 시작 화면 문구
} as const;

export type ColorName = keyof typeof colors;
