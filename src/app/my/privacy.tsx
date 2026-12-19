import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { SettingFrame } from '@/components/SettingFrame';

const contact = 'che3776@naver.com';
const sections = [
  { title: '1. 처리 목적과 항목', body: '마음온도는 카카오 계정 식별자로 로그인과 가족 연결을 처리합니다. 이용자가 입력한 애칭, 초대 코드, 질문 답변, 임시 저장 글, 첨부 사진, 반응, 댓글, 가족 시험 기록과 알림 기록은 해당 기능을 제공하는 데 사용합니다. 마이크로 말한 내용은 기기의 음성 인식 기능을 통해 글자로 입력하며, 앱 서버에 음성 파일을 저장하지 않습니다.' },
  { title: '2. 가족에게 보이는 정보', body: '서로 연결된 두 가족에게 애칭, 함께 공개된 답변과 사진, 반응과 댓글, 활동과 시험 결과를 보여줍니다. 답변은 두 사람이 모두 등록하기 전에는 상대방에게 공개하지 않습니다. 초대 코드를 공유한 상대방은 코드를 통해 가족 연결을 요청할 수 있습니다.' },
  { title: '3. 저장과 접근', body: '계정, 가족, 문답 및 시험 데이터와 AI 요약·해석과 가족 능력고사 총평은 Supabase 데이터베이스에 저장합니다. 첨부 사진은 접근 권한이 제한된 Supabase Storage에 보관하고, 연결된 가족에게 유효 시간이 있는 주소로 표시합니다. 로그인 정보와 임시 저장 내용, 알림 시간 설정은 사용하는 기기의 저장소에도 보관할 수 있습니다.' },
  { title: '4. 보유와 삭제', body: '서비스 이용 중 필요한 데이터를 보유합니다. 열람·정정·삭제를 요청하려면 아래 이메일로 연락해 주세요. 요청 내용을 확인한 뒤 처리하며, 보관 의무가 있는 정보는 해당 의무에 따라 보관합니다. 현재 앱 안의 계정 탈퇴 기능은 제공하지 않습니다.' },
  { title: '5. 외부 서비스와 권한', body: '로그인에는 카카오, 데이터 저장에는 Supabase를 사용합니다. AI 답변 힌트를 요청하면 질문과 작성 중인 글, 선택한 말투를 Cloudflare Workers AI로 보냅니다. 다정한 통역과 추억 요약에는 질문과 두 사람의 답변 글을, 가족 능력고사 총평에는 문항과 답안·정오답 결과를 보냅니다. 이름과 사진은 별도 항목으로 보내지 않지만, 답변에 직접 적은 개인정보는 글에 포함될 수 있습니다. 힌트 초안은 서버에 따로 저장하지 않습니다. 카카오톡 공유 버튼을 누르면 선택한 문구나 초대 링크를 카카오톡으로 전달할 수 있습니다. 사진 첨부와 음성 입력, 기기 알림은 해당 기능을 사용할 때 기기 권한을 요청합니다.' },
  { title: '6. 문의', body: `개인정보 열람·정정·삭제 및 기타 문의: ${contact}` },
];

export default function PrivacyScreen() {
  return <SettingFrame title="개인정보 처리방침"><ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <Text style={styles.heading}>마음온도 개인정보 처리방침</Text>
    <Text style={styles.date}>시행일 2026년 12월 19일</Text>
    <Text style={styles.intro}>마음온도가 어떤 정보를 사용하고 가족에게 보여주는지 안내합니다.</Text>
    {sections.map(section => <View key={section.title} style={styles.card}><Text style={styles.title}>{section.title}</Text><Text style={styles.body}>{section.body}</Text></View>)}
    <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(`mailto:${contact}?subject=${encodeURIComponent('마음온도 개인정보 문의')}`)} style={styles.contact}><Text style={styles.contactText}>이메일로 문의하기</Text></Pressable>
  </ScrollView></SettingFrame>;
}

const styles = StyleSheet.create({ content: { gap: 12, paddingBottom: 35 }, heading: { color: '#35241E', fontSize: 22, fontWeight: '800', lineHeight: 31 }, date: { color: '#6F5246', fontSize: 12 }, intro: { color: '#6F5246', fontSize: 14, lineHeight: 22, marginBottom: 4 }, card: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 17, padding: 16, gap: 9 }, title: { color: '#753E2E', fontSize: 16, fontWeight: '700' }, body: { color: '#4B3931', fontSize: 14, lineHeight: 23 }, contact: { backgroundColor: '#FA7959', borderRadius: 15, minHeight: 52, alignItems: 'center', justifyContent: 'center' }, contactText: { color: '#35241E', fontSize: 15, fontWeight: '800' } });
