# NEON BEAT — 아이폰(iOS) 웹 / PWA 빌드

안드로이드 APK 와 **같은 게임**을 아이폰 Safari 에서 돌리는 빌드입니다.
`.ipa` 가 아니라 **웹 앱(PWA)** 입니다 — 아이폰에서 홈 화면에 추가하면 앱처럼 전체 화면으로 실행됩니다.

---

## 1) 아이폰에서 여는 방법

> ⚠️ **호스팅이 필요합니다.** 이 폴더는 정적 사이트라서 아무 웹 서버/CDN 에나 올리면 됩니다.
> iOS 는 `file://` 로 열면 IndexedDB·service worker 가 막혀 **세이브가 안 됩니다.**

1. 이 폴더 전체를 HTTPS 주소로 올립니다 (아래 2번 참고).
2. 아이폰 **Safari** 로 그 주소를 엽니다 (Chrome/카카오톡 인앱 브라우저 말고 Safari).
3. **TOUCH TO START** 를 탭 → Studio M 인트로 → 로비.
4. 홈 화면 앱으로 쓰려면: **공유(□↑) → 홈 화면에 추가** → 홈의 `NEON BEAT` 아이콘으로 실행.
5. 홈 화면 앱에서는 주소창이 없어 전체 화면(세로 고정)으로 뜨고, 한 번 연 뒤에는
   비행기 모드에서도 열립니다 (음원은 한 번 재생한 곡부터 오프라인 캐시).

## 2) 올리는 곳 (무료)

- **Netlify Drop** — https://app.netlify.com/drop 에 이 폴더를 끌어다 놓으면 끝 (계정 필요, 무료)
- **Cloudflare Pages / Vercel** — 폴더 업로드 또는 Git 연결
- **GitHub Pages** — 저장소에 이 폴더를 올리고 Settings → Pages → Branch: main / root
- 학교·회사 서버, 개인 NAS(HTTPS), S3+CloudFront 등 아무 정적 호스팅이나 가능

로컬에서 확인만 할 때(같은 와이파이):

```bash
cd NEON_BEAT_IOS
python3 -m http.server 8080
# 아이폰 Safari 에서 http://<PC의 IP>:8080  ← localhost 가 아니면 service worker/PWA 설치는 안 됨
```

## 3) 폴더 구성

```
index.html              게임 본체 (JS·차트·폰트 내장, 약 5MB)
audio/*.mp3             20곡 (MEGALOVANIA + 19곡, 약 63MB) — 고른 곡만 그때 받아서 디코딩
manifest.webmanifest    PWA 설정 (standalone · portrait · 아이콘)
sw.js                   service worker (오프라인 캐시)
icons/                  192 · 512 · maskable · apple-touch-icon(180)
splash/                 아이폰 스플래시 화면 (기종별)
```

## 4) 아이폰 대응으로 바뀐 것

- **화면 높이**: `100vh` 가 iOS 주소창 때문에 화면보다 커서 아래가 잘리던 문제 →
  `100dvh` + `-webkit-fill-available` 폴백. 홈 화면 앱에서도 상·하단 UI 가 잘리지 않습니다.
- **세이프 에리어**: 상단 HUD 는 노치 아래에서 시작하고, 인게임 판정선은
  홈 인디케이터(≈34px)만큼 더 띄웁니다 (`env(safe-area-inset-*)`).
- **오디오**: iOS 는 제스처 없이는 소리가 안 나므로 첫 터치마다 `AudioContext.resume()` +
  1샘플 무음 재생으로 언락하고, 백그라운드에서 돌아오면 다시 resume 합니다.
- **저장(가장 중요)**: iOS Safari 는 7일 미사용 시 스크립트 저장소를 지울 수 있습니다(ITP).
  그래서 **IndexedDB 를 1차 저장소**, localStorage 를 미러로 쓰고, 부팅 때 IndexedDB 사본을
  먼저 읽어 더 새 것을 되살립니다. 저장이 끝난 뒤에만 게임이 시작됩니다.
- **터치**: 더블탭 확대·스크롤 바운스·길게 눌러 말풍선·드래그 고스트를 막고,
  플레이 중에는 팬/줌 제스처를 모두 끕니다 (4레인 동시 터치 유지).
- **입력 확대**: iOS 가 작은 글씨 입력창에서 화면을 확대하던 문제 → iOS 에서만 16px.
- **관전 화면공유**: 안드로이드 전용 `grabFrame` 은 iOS 에 없습니다. 화면 스냅샷 대신
  상태(점수·콤보·노트·판정) 미러로 관전되고, 관전이 시작될 때 그 사실을 안내 문구로 알려 줍니다.

## 5) 알려진 제약

- 진짜 **iOS 앱(.ipa)** 은 이 환경에서 못 만듭니다 — macOS + Xcode + Apple 개발자 계정(연 $99)이
  있어야 서명·설치가 됩니다. 나중에 그 환경이 생기면 이 웹 빌드를 **Capacitor** 로 감싸면
  그대로 iOS 앱이 됩니다 (`npx cap add ios` → 이 폴더를 `webDir` 로 지정 → Xcode 에서 서명).
- Safari 의 웹 오디오는 첫 제스처 전까지 무음입니다 (TOUCH TO START 가 그 역할).
- iOS 는 백그라운드 재생을 허용하지 않으므로, 앱을 내리면 플레이가 일시정지됩니다 (정상).
- PvP·관전은 웹소켓(MQTT over wss)이라 아이폰에서도 그대로 동작합니다.
