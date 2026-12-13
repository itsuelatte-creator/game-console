# Google 계정 교체 운영 준비

Google 연동을 켠 테스트 Firebase 프로젝트에서 먼저 확인합니다. Google Identity Services용 웹 OAuth 클라이언트에 테스트 사이트의 origin을 허용하고, Functions의 문자열 매개변수 `ARCADE_GOOGLE_CLIENT_ID`에 그 클라이언트 ID를 지정합니다. 실제 운영에는 운영 사이트 origin과 별도의 운영 설정을 사용합니다.

Firebase Functions 배포 권한과 Firebase Auth 계정을 조회하고 수정할 실행 서비스 계정 권한이 필요합니다. 기존 GitHub 워크플로는 Firestore 규칙만 배포합니다. 이 기능의 두 callable 함수는 `firebase deploy --only functions:beginGoogleAccountChange,functions:finishGoogleAccountChange`로 배포합니다.

## 검증 시나리오

1. 프로필 A가 연결된 Google 계정을 다시 인증하고, 등록 이력이 없는 Google 계정을 교체 대상으로 선택합니다. 다른 프로필에 로그인하거나 다른 사용자 ID가 생성되면 실패입니다.
2. 교체한 Google 계정으로 다시 로그인하고 Firebase UID, 닉네임, 플레이 횟수, 좋아요, 랭킹 기록이 이전과 같은지 확인합니다. 교체 전 Google 계정에서 프로필 A에 다시 접근할 수 없는지도 확인합니다.
3. 프로필 B에 연결된 Google 계정을 교체 대상으로 선택합니다. 중복 안내가 보이고 A와 B의 연결 상태가 각각 그대로 유지되어야 합니다.
4. 현재 계정을 다시 고르거나 창을 닫고, 아무 계정도 변경되지 않았는지 확인합니다.
5. 교체 요청을 중복하거나 Google 자격 증명을 재전송하면 이후 요청을 거절해야 합니다.

Firebase Auth의 한 번의 업데이트로 기존 제공업체 연결 해제와 새 연결을 요청합니다. 운영 반영 전에 테스트 프로젝트에서 이 요청이 같은 UID를 유지하는지 꼭 확인합니다.
