import { Redirect } from 'expo-router';

// 인증 코드 교환은 열린 브라우저 세션에서 한 번만 수행합니다.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
