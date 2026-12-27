// 로그인 서버(Supabase) 연결 정보. 넣는 방법은 "설치안내.md"를 보세요.
// 비워 두면 "로그인 없이 이 기기에서만 쓰기"로 동작합니다.
// 주의: 여기에는 공개용 키(publishable / anon)만 넣습니다. secret / service_role 키는 절대 넣지 마세요.
const MC_CONFIG = {
  supabaseUrl: 'https://ctqlzotxvhsnbqmhvekj.supabase.co',
  supabaseKey: 'sb_publishable_cO7ue992hC8xn9Ql9NoS5w_0Og35r_P',
  // 인증 메일과 비밀번호 찾기 메일을 쓰는지. Supabase의 Confirm email 설정과 맞춥니다.
  useMail: false,
};
