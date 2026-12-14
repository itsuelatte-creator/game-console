export const languages = { ko: "한국어", en: "English", ja: "日本語", "zh-TW": "繁體中文", "zh-CN": "简体中文", es: "Español", "pt-BR": "Português (Brasil)", fr: "Français", de: "Deutsch", it: "Italiano", id: "Bahasa Indonesia", th: "ไทย", vi: "Tiếng Việt" };
const key = "sweet-arcade-language";
let preference;
try { preference = localStorage.getItem(key); } catch {}
export const selectedLanguage = Object.hasOwn(languages, preference) ? preference : "ko";
export function setLanguage(code) {
  if (!Object.hasOwn(languages, code) || code === selectedLanguage) return;
  try { localStorage.setItem(key, code); } catch { return; }
  location.reload();
}

const dictionary = new Map([
  ["요즘 다들 이거 해요", "Popular right now", "今みんなが遊んでいます", "大家最近都在玩"],
  ["따끈따끈한 신작이에요", "Fresh releases", "できたて新作", "新游刚刚上线"],
  ["손이 빠르면 유리해요", "Quick hands win", "すばやい操作がカギ", "手速快更有利"],
  ["생각할수록 재밌어요", "More fun the more you think", "考えるほど面白い", "越思考越有趣"],
  ["오늘은 운이 좋을까요?", "Feeling lucky today?", "今日は運がいいかな？", "今天运气好吗？"],
["게임별 영역 차지 현황","Territory Overview","領地の獲得状況","领地概况"],
["게임별 챔피언","Champions by Game","ゲーム別チャンピオン","各游戏冠军"],
["내 금메달","My Gold Medals","自分の金メダル","我的金牌"],
["도전하기","Challenge","挑戦する","挑战"],
["도전","Challenge","挑戦","挑战"],
["아직 내가 획득한 금메달이 없어요.","You have no gold medals yet.","まだ金メダルを獲得していません。","你还没有获得金牌。"],
["내 금메달을 보려면 닉네임으로 접속해 주세요.","Sign in with your nickname to see your gold medals.","ニックネームでログインすると金メダルを確認できます。","请使用昵称 登录以查看金牌。"],
["챔피언 영역","Champion Territories","チャンピオンの領地","冠军领地"],
["게임에서 1위가 되면 그 영역의 챔피언이 됩니다.","Take first place in a game to claim its territory.","ゲームで1位になると、その領地のチャンピオンになります。","获得游戏第一名即可占领对应领地。"],
    ["추천 TOP 5", "Recommended Top 5", "おすすめ TOP 5", "推荐 TOP 5"],
    ["🏅 금메달 다관왕 TOP 3", "🏅 Top 3 Gold Medal Winners", "🏅 金メダル獲得数 TOP 3", "🏅 金牌榜 TOP 3"],
["실시간 랭킹","Live Rankings","リアルタイムランキング","实时排行榜"],
["표시할 게임이 없어요.","No games to show.","表示できるゲームがありません。","暂无可显示的游戏。"],
["실시간 게임 랭킹 정보","Live Game Rankings","リアルタイムゲームランキング","实时游戏排行榜"],
["챔피언","Champions","チャンピオン","冠军"],
["종목별 1위 현황","Leaders by Game","ゲーム別首位","各游戏领先者"],
["게임별 1등","Game Leaders","ゲーム別1位","各游戏第一名"],
["닉네임 등록","Register nickname","ニックネームを登録","注册昵称"],
["게스트","Guest","ゲスト","游客"],
["게임을 시작하려면 닉네임을 등록해 주세요.","Register a nickname to play.","プレイするにはニックネームを登録してください。","请注册昵称 后开始游戏。"],
["좋아요를 누르려면 닉네임을 등록해 주세요.","Register a nickname to like a game.","いいねするにはニックネームを登録してください。","请注册昵称 后点赞。"],
["후원하려면 닉네임을 등록해 주세요.","Register a nickname to support the arcade.","支援するにはニックネームを登録してください。","请注册昵称 后赞助。"],
["전체보기","View all","すべて表示","查看全部"],
["오른쪽 카드 더 보기","See more cards on the right","右のカードをもっと見る","查看更多右侧卡片"],
["이전","Back","戻る","返回"],
["신규","New","新着","新上架"],
["달콤한 오락실","Sweet Arade","Sweet Arade","Sweet Arade"],
["오락실","Arcade","ゲームセンター","游戏厅"],
["홈","Home","ホーム","首页"],
["오락실 메인","Arcade","ゲームセンター","游戏厅"],
["게임 랭킹","Game rankings","ゲームランキング","游戏排行榜"],
["랭킹","Rankings","ランキング","排行榜"],
["랭킹 보기","View rankings","ランキングを見る","查看排行榜"],
["공용 랭킹","Leaderboard","ランキング","公共排行榜"],
["공용 랭킹 TOP 10","Leaderboard · Top 10","ランキング TOP 10","排行榜前 10 名"],
["게임별 랭킹","Game rankings","ゲーム別ランキング","游戏排行榜"],
["전체","All","すべて","全部"],
["두뇌·퍼즐","Brain & puzzle","脳トレ・パズル","益智解谜"],
["아케이드","Arcade","アーケード","街机"],
["운세·추첨","Luck & draws","運試し・抽選","运势与抽奖"],
["퍼즐","Puzzle","パズル","益智"],
["추첨","Draw","抽選","抽奖"],
["방문자","Visitors","訪問者","访客"],
["가입자","Players","登録者","注册玩家"],
["프로필","Profile","プロフィール","个人资料"],
["앱 공유","Share app","アプリを共有","分享应用"],
["앱 설치","Install app","アプリをインストール","安装应用"],
["언어","Language","言語","语言"],
["관리자","Admin","管理者","管理员"],
["관리자 로그인","Admin sign-in","管理者ログイン","管理员登录"],
["관리자 ID","Admin ID","管理者ID","管理员 ID"],
["비밀번호","Password","パスワード","密码"],
["로그인","Sign in","ログイン","登录"],
["로그아웃","Sign out","ログアウト","退出登录"],
["오락실 관리자 설정","Arcade administration","ゲームセンター管理","游戏厅管理"],
["후원 관리","Manage support","支援の管理","管理赞助"],
["후원 승인 관리","Approve donations","支援の承認","审核赞助"],
["게임 기록 관리","Manage game records","ゲーム記録の管理","管理游戏成绩"],
["대상 게임","Game","対象ゲーム","选择游戏"],
["좋아요 초기화","Reset likes","いいねをリセット","重置点赞"],
["랭킹 초기화","Reset rankings","ランキングをリセット","重置排行榜"],
["닉네임 수정","Edit nickname","ニックネームを編集","编辑昵称"],
["닉네임","nickname","ニックネーム","昵称"],
["닉네임을 2~12자로 입력해 주세요.","Enter a nickname with 2–12 characters.","ニックネームを2〜12文字で入力してください。","请输入 2–12 个字符的昵称。"],
["입장하기","Enter","入場する","进入"],
["저장","Save","保存","保存"],
["취소","Cancel","キャンセル","取消"],
["닫기","Close","閉じる","关闭"],
["다시 연결","Reconnect","再接続","重新连接"],
["링크 복사됨","Link copied","リンクをコピーしました","链接已复制"],
["게임 시작","Start game","ゲーム開始","开始游戏"],
["게임시작","Start game","ゲーム開始","开始游戏"],
["플레이","Play","プレイ","游玩"],
["게임하기","Play","プレイ","开始游玩"],
["시작","Start","開始","开始"],
["재시작","Restart","リスタート","重新开始"],
["다시 시작","Restart","リスタート","重新开始"],
["다시 도전","Retry","再挑戦","再试一次"],
["정지","Pause","一時停止","暂停"],
["게임 계속","Resume","再開","继续游戏"],
["처음 화면","Start screen","スタート画面","开始界面"],
["처음부터","Start over","最初から","从头开始"],
["게임 종료","Game over","ゲーム終了","游戏结束"],
["게임 방법","How to play","遊び方","玩法说明"],
["게임방법","How to play","遊び方","玩法说明"],
["점수판 보기","View scores","スコアを見る","查看成绩"],
["점수","Score","スコア","分数"],
["최고점","Best score","最高スコア","最高分"],
["최고점수","Best score","最高スコア","最高分"],
["최종 점수","Final score","最終スコア","最终得分"],
["최종 기록","Final result","最終記録","最终成绩"],
["도달 단계","Stage reached","到達ステージ","到达关卡"],
["달성 순위","Rank achieved","今回の順位","本次排名"],
["단계","Stage","ステージ","关卡"],
["스테이지","Stage","ステージ","关卡"],
["라운드","Round","ラウンド","轮次"],
["목숨","Lives","残りライフ","生命"],
["비행기","Ships","機体","战机"],
["남은 공","Balls left","残りボール","剩余球数"],
["콤보","Combo","コンボ","连击"],
["좌우로 드래그","Drag left or right","左右にドラッグ","左右拖动"],
["전체화면","Fullscreen","全画面","全屏"],
["사운드","Sound","サウンド","声音"],
["좋아요","Like","いいね","点赞"],
["익명","Anonymous","匿名","匿名"],
["저장 다시 시도","Retry save","保存を再試行","重试保存"],
["랭킹을 불러오는 중이에요.","Loading rankings…","ランキングを読み込み中…","正在加载排行榜…"],
["랭킹을 불러오고 있어요.","Loading rankings…","ランキングを読み込み中…","正在加载排行榜…"],
["아직 등록된 기록이 없어요.","No records yet.","まだ記録がありません。","暂无记录。"],
["아직 기록이 없습니다.","No records yet.","まだ記録がありません。","暂无记录。"],
["아직 저장된 점수가 없습니다.","No scores yet.","まだスコアがありません。","暂无成绩。"],
["랭킹을 불러오지 못했어요.","Could not load rankings.","ランキングを読み込めませんでした。","无法加载排行榜。"],
["추억의 갤러그","Retro Space Shooter","レトロ宇宙シューティング","复古太空射击"],
["두더지를 잡아라","Whack-a-Mole","もぐらたたき","打地鼠"],
["스네이크","Snake","スネーク","贪吃蛇"],
["핀볼","Pinball","ピンボール","弹球"],
["컬러병 맞추기","Color Bottle Sort","カラーボトル仕分け","彩瓶分类"],
["지뢰찾기","Starlight Minesweeper","星空マインスイーパー","星光扫雷"],
["장애물 달리기","Obstacle Run","障害物ラン","障碍跑"],
["벽돌깨기","Brick Breaker","ブロック崩し","打砖块"],
["기억력 챌린지","Memory Challenge","記憶力チャレンジ","记忆挑战"],
["숫자 야구","Number Baseball","数字野球","数字棒球"],
["실타래 풀기","Untangle","糸ほどき","解开线团"],
["색길 채우기","Color Paths","色の道","彩色路径"],
["스도쿠","Sudoku","数独","数独"],
["별빛 한붓그리기","Starlight One-Stroke","星空ひと筆書き","星光一笔画"],
["빈칸 채우기","Fill the Grid","マス埋めパズル","填满方格"],
["로또 번호 생성기","Lottery Number Generator","ロト番号ジェネレーター","彩票号码生成器"],
["번호 생성","Generate numbers","番号を生成","生成号码"],
["복사","Copy","コピー","复制"],
["초기화","Reset","リセット","重置"],
["달콤한 오락실이 계속 문을 열 수 있도록","Help keep Sweet Arade open","Sweet Aradeが営業を続けられるように","让甜蜜街机继续营业"],
["따뜻한 커피 한 잔의 응원을 보내주세요","Send your support with a warm cup of coffee","温かいコーヒー一杯で応援してください","请用一杯暖咖啡表达支持"],
["달콤한 오락실을 빛내주신","They make Sweet Arade shine","Sweet Aradeを輝かせてくださった","让甜蜜街机闪耀"],
["소중한 후원자님들을 소개합니다","Meet our wonderful supporters","大切なサポーターの皆さまをご紹介します","认识我们珍贵的赞助者"],
["후원하기","Support","支援する","赞助"],
["후원 명예의 전당","Supporters Hall of Fame","支援者の殿堂","赞助名人堂"],
["명예의 전당","Hall of Fame","殿堂","名人堂"],
["후원자 훈장","Supporter badge","支援者バッジ","赞助者徽章"],
["후원번호 발급","Get support code","支援コードを発行","获取赞助编号"],
["후원번호","Support code","支援コード","赞助编号"],
["번호 복사","Copy code","コードをコピー","复制编号"],
["작은 응원이 더 많은 무료 게임을 만듭니다.","A little support helps us make more free games.","小さな応援が、もっと多くの無料ゲームにつながります。","小小的支持能帮助我们制作更多免费游戏。"],
["달콤한 오락실을 응원해주신 소중한 후원자님들입니다.","Thank you to the supporters of Sweet Arade.","Sweet Aradeを応援してくださった支援者の皆さまです。","感谢支持 Sweet Arade 的赞助者们。"],
["Buy Me a Coffee에서 원하는 후원 금액을 입력해 주세요.","Enter your preferred amount on Buy Me a Coffee.","Buy Me a Coffeeで希望の支援金額を入力してください。","请在 Buy Me a Coffee 中输入您希望赞助的金额。"],
["Buy Me a Coffee에서 원하는 금액을 입력하고, 결제 전 후원 메시지에 위 후원번호를 붙여넣어 주세요.","Enter any amount on Buy Me a Coffee and paste the code into your message before paying.","Buy Me a Coffeeで金額を入力し、決済前にメッセージ欄に支援コードを貼り付けてください。","请在 Buy Me a Coffee 中输入金额，并在付款前将赞助编号粘贴到留言中。"],
["후원 메시지에 발급받은 번호를 남겨주세요. 입금이 확인되면 명예의 전당에 닉네임","Add the code to your message. After payment is verified, the Hall of Fame will display a plaque for nickname","支援メッセージにコードを記入してください。入金確認後、殿堂にニックネーム","请在赞助留言中填写编号。确认入账后，名人堂将展示昵称"],
["의 명패가 전시됩니다.","","のプレートが掲載されます。","的铭牌。"],
["아직 등록된 후원자가 없어요.","No supporters listed yet.","まだ支援者の登録がありません。","暂无已登记的赞助者。"],
["후원 명패를 불러오고 있어요.","Loading supporter plaques…","支援者プレートを読み込み中…","正在加载赞助者铭牌…"],
["랭킹을 확인할 게임","Select a game leaderboard","ランキングを表示するゲーム","选择游戏排行榜"],
["오락실 방문 및 가입 통계","Arcade visitor and player totals","訪問者数と登録者数","游戏厅访问与注册统计"],
["오락실 입장","Enter Sweet Arade","Sweet Aradeに入場","进入 Sweet Arade"],
["새 닉네임","New nickname","新しいニックネーム","新昵称"],
["닉네임을 확인하고 있어요.","Checking your nickname…","ニックネームを確認中…","正在检查昵称…"],
["닉네임을 저장하고 있어요.","Saving your nickname…","ニックネームを保存中…","正在保存昵称…"],
["닉네임을 저장하지 못했어요. 다시 시도해 주세요.","Could not save your nickname. Try again.","ニックネームを保存できませんでした。もう一度お試しください。","无法保存昵称。请重试。"],
["처음 입장하려면 닉네임을 2~12자로 입력해 주세요.","Enter a nickname with 2–12 characters to play.","初めて遊ぶには、2〜12文字のニックネームを入力してください。","首次游玩请输入 2–12 个字符的昵称。"],
["닉네임을 확인하거나 수정한 뒤 입장하세요.","Check or edit your nickname before entering.","ニックネームを確認または編集してから入場してください。","请确认或编辑昵称 后进入。"],
["현재 닉네임","Current nickname","現在のニックネーム","当前昵称"],
["닉네임이 필요해요.","A nickname is required.","ニックネームが必要です。","需要昵称。"],
["공용 랭킹을 불러오고 있어요.","Loading leaderboard…","ランキングを読み込み中…","正在加载排行榜…"],
["공용 랭킹을 불러오지 못했어요.","Could not load the leaderboard.","ランキングを読み込めませんでした。","无法加载排行榜。"],
["아직 내 기록이 없어요.","You have no records yet.","まだ自分の記録がありません。","你还没有成绩。"],
["아직 저장된 점수가 없어요.","No scores saved yet.","まだ保存されたスコアがありません。","暂无已保存的成绩。"],
["아직 점수 기록이 없습니다.","No scores saved yet.","まだ保存されたスコアがありません。","暂无已保存的成绩。"],
["아직 클리어 기록이 없어요.","No clears yet.","まだクリア記録がありません。","暂无通关记录。"],
["비행기를 좌우로 움직이며 적을 맞히세요. PC는 방향키와 스페이스바, 휴대폰은 드래그와 자동 발사를 사용해요.","Move your ship left or right and shoot enemies. Use the arrow keys and Space on PC, or drag with auto-fire on mobile.","機体を左右に動かして敵を撃ちましょう。PCでは方向キーとスペース、スマホではドラッグと自動射撃を使います。","左右移动战机并射击敌人。电脑使用方向键和空格键，手机拖动并自动射击。"],
["튀어나오는 두더지를 빠르게 눌러 점수를 모으세요. 폭탄은 피하고 연속으로 맞혀 콤보를 쌓으세요.","Tap moles quickly to score. Avoid bombs and chain hits for combos.","飛び出すもぐらを素早くタップ。爆弾を避け、連続ヒットでコンボをつなげましょう。","快速点击出现的地鼠得分。避开炸弹，连续击中可累积连击。"],
["방향키나 화면 조이스틱으로 이동하고 먹이를 모으세요. 상대의 몸과 위험물에 닿지 않도록 조심하세요.","Use the arrow keys or on-screen joystick to collect food. Avoid other snakes and hazards.","方向キーか画面のジョイスティックで移動し、エサを集めます。他のヘビや障害物を避けましょう。","用方向键或屏幕摇杆移动并收集食物，避开其他蛇和危险物。"],
["공을 발사한 다음 좌우 플리퍼로 받아치세요. 범퍼와 타깃을 맞히면 점수가 올라가요.","Launch the ball and use both flippers to keep it in play. Hit bumpers and targets to score.","ボールを発射し、左右のフリッパーで打ち返しましょう。バンパーやターゲットに当てると得点します。","发射弹球后用左右挡板击回。击中缓冲器和目标即可得分。"],
["병 하나를 선택해 빈 병이나 맨 위 색이 같은 병에 부으세요. 병마다 한 가지 색만 남기면 클리어예요.","Pour into an empty bottle or one with the same top color. Clear the stage by sorting each bottle into one color.","空の瓶か一番上の色が同じ瓶に注ぎます。各瓶が一色になればクリアです。","将颜色倒入空瓶或顶部颜色相同的瓶中。每个瓶子只剩一种颜色即可通关。"],
["숫자가 가리키는 주변 지뢰 수를 보고 안전한 칸을 모두 여세요. 의심되는 칸은 깃발로 표시할 수 있어요.","Use the numbers to reveal every safe square. Flag squares you think contain mines.","数字を手がかりに安全なマスをすべて開きましょう。地雷がありそうなマスには旗を立てられます。","根据数字提示打开所有安全方格。可用旗帜标记疑似地雷。"],
["캐릭터를 고르고 스페이스바나 화면을 눌러 점프하세요. 길게 누르면 더 높게 뛰어요.","Choose a character, then press Space or tap to jump. Hold for a higher jump.","キャラクターを選び、スペースか画面タップでジャンプ。長押しすると高く跳べます。","选择角色后按空格键或轻触屏幕跳跃。长按可以跳得更高。"],
["게임판을 누르면 공이 발사돼요. 받침대를 움직여 공을 받아치고 벽돌을 모두 깨세요.","Tap the board to launch the ball. Move the paddle to bounce it and break every brick.","盤面をタップしてボールを発射。パドルで打ち返し、すべてのブロックを壊しましょう。","点击游戏区域发球，移动挡板反弹小球并击碎所有砖块。"],
["카드의 위치를 외우세요. 카드가 뒤집힌 뒤 공개되는 문제에 맞는 카드만 고르세요.","Memorize the cards, then select only those that match the clue revealed after they flip.","カードの位置を覚え、裏返ったあとに出る問題に合うカードだけを選びます。","记住卡牌的位置。翻面后，根据公布的问题只选择符合条件的牌。"],
["서로 다른 숫자 세 개를 맞히세요. 위치까지 같으면 스트라이크, 숫자만 있으면 볼이에요.","Guess three different digits. A strike means the right digit and position; a ball means the right digit elsewhere.","異なる3つの数字を当てましょう。数字と位置が一致するとストライク、数字だけ一致するとボールです。","猜出三个不同数字。数字和位置都正确是好球，只有数字正确是坏球。"],
["실 끝을 빈 구멍으로 옮겨 교차를 없애세요. 제한시간 동안 최대한 많은 단계를 푸세요.","Move thread ends to empty holes to remove crossings. Solve as many stages as you can within the time limit.","糸の端を空いている穴へ動かし、交差をなくしましょう。制限時間内にできるだけ多くのステージを解きます。","将线端移至空孔以消除交叉，在限时内尽量多闯关。"],
["색 블록에서 상하좌우로 길을 늘려 모든 칸을 채우세요. 다른 색의 길과 겹칠 수 없어요.","Extend paths from colored blocks to fill every tile. Paths of different colors cannot overlap.","色ブロックから上下左右に道を伸ばして全マスを埋めます。違う色の道は重ねられません。","从彩色方块向上下左右延伸路径，填满所有方格。不同颜色的路径不能重叠。"],
["가로줄·세로줄·3×3 구역에 1부터 9까지 한 번씩 들어가도록 빈칸을 채우세요. 후보 숫자는 메모할 수 있어요.","Fill each row, column and 3×3 box with digits 1–9. You can pencil in candidates.","各行・列・3×3の区画に1〜9が一度ずつ入るように埋めます。候補の数字をメモできます。","在每行、每列和每个 3×3 宫格内各填一次 1–9。可以记录候选数字。"],
["연결된 별을 따라 도형의 모든 선을 밝히세요. 화살표나 ×2 표시가 있는 선은 해당 규칙을 따라야 해요.","Trace the connected stars to light every line. Follow the rules on arrows and ×2 lines.","つながった星をたどり、すべての線を光らせます。矢印や×2がある線は表示されたルールに従います。","沿相连的星星点亮所有线条。带箭头或 ×2 的线须遵循相应规则。"],
["빛나는 시작점에서 상하좌우로 이어 모든 빈칸을 한 번씩 지나가세요. 단계마다 10초가 주어져요.","Start at the glowing tile and visit each empty square once. Each stage has a 10-second limit.","光る始点から上下左右に進み、すべての空きマスを一度ずつ通ります。各ステージの制限時間は10秒です。","从发光的起点向上下左右移动，每个空格只经过一次。每关限时 10 秒。"],
["입금이 확인되면 명예의 전당에 명패가 전시됩니다.","Your plaque will appear in the Hall of Fame after payment is verified.","入金確認後、殿堂にプレートが掲載されます。","确认入账后，铭牌将展示在名人堂。"],
["후원번호를 복사했어요.","Support code copied.","支援コードをコピーしました。","已复制赞助编号。"],
["공지사항","Announcements","お知らせ","公告"],
["공지사항 관리","Manage announcements","お知らせの管理","管理公告"],
["공지사항 등록","New announcement","お知らせを投稿","发布公告"],
["공지사항 수정","Edit announcement","お知らせを編集","编辑公告"],
["등록된 공지사항","Published announcements","公開済みのお知らせ","已发布的公告"],
["등록된 공지사항이 없어요.","No announcements yet.","お知らせはまだありません。","暂无公告。"],
["공지사항을 불러오고 있어요.","Loading announcements…","お知らせを読み込み中…","正在加载公告…"],
["이 공지사항을 삭제할까요?","Delete this announcement?","このお知らせを削除しますか？","要删除此公告吗？"],
["제목","Title","タイトル","标题"],
["상세 글","Body","本文","正文"],
["등록","Publish","投稿","发布"],
["수정","Edit","編集","编辑"],
["수정 저장","Save changes","変更を保存","保存修改"],
["삭제","Delete","削除","删除"],
["사주운세","Four Pillars Fortune","四柱推命","四柱运势"],
["타이밍 스택","Timing Stack","タイミングスタック","时机叠塔"],
["층수","Layers","段数","层数"],
["최종 층수","Final layers","最終段数","最终层数"],
["최고 콤보","Best combo","最高コンボ","最高连击"],
["기록 공유","Share score","記録を共有","分享成绩"],
["탭 · 클릭 · 스페이스바","Tap · Click · Space","タップ・クリック・スペース","轻触 · 点击 · 空格"],
["움직이는 블록이 아래 블록과 겹칠 때 탭하세요. 퍼펙트가 5번 이어지면 줄어든 너비가 회복돼요.","Tap when the blocks overlap. Five consecutive perfect drops restore some width.","ブロックが重なったときにタップ。パーフェクトが5回続くと幅が回復します。","方块重叠时轻触。连续完美放置五次可恢复部分宽度。"],
["빛의 반사","Reflected Light","光の反射","光线反射"],
["과녁 맞추기","Sweet Target","スイートターゲット","甜蜜打靶"],
["2048","2048 Number Merge","2048 数字パズル","2048 数字合并"],
["같은 그림 찾기","Picture Pairs","絵合わせ","图片配对"],
["미니 미로","Mini Maze","ミニ迷路","迷你迷宫"],
["라이트 아웃","Lights Out","ライツアウト","熄灯"],
["미니 미로","Mini Maze","ミニ迷路","迷你迷宫"],
["반응속도","Reaction Time Test","反応速度テスト","反应速度测试"],
["가위바위보","Rock Paper Scissors Streak","じゃんけん連勝チャレンジ","石头剪刀布连胜"],
["오늘의 타로","Daily Tarot","今日のタロット","今日塔罗"],
["순위","Rank","順位","排名"]
].map(([ko,en,ja,zh]) => [ko,[en,ja,zh]]));

const extraLanguages = ["zh-TW","es","pt-BR","fr","de","it","id","th","vi"];
const extra = new Map(`
챔피언 영역|冠軍領地|Territorios de campeones|Territórios dos campeões|Territoires des champions|Gebiete der Champions|Territori dei campioni|Wilayah juara|อาณาเขตแชมเปียน|Lãnh địa nhà vô địch
게임에서 1위가 되면 그 영역의 챔피언이 됩니다.|獲得遊戲第一名即可佔領對應領地。|Queda primero en un juego para conquistar su territorio.|Fique em primeiro em um jogo para conquistar seu território.|Prenez la première place à un jeu pour conquérir son territoire.|Belege Platz eins in einem Spiel, um sein Gebiet zu erobern.|Arriva primo in un gioco per conquistare il suo territorio.|Raih peringkat pertama dalam game untuk menguasai wilayahnya.|คว้าอันดับหนึ่งในเกมเพื่อครองอาณาเขตของเกมนั้น|Đứng đầu một trò chơi để chiếm lãnh địa của trò đó.
추천 TOP 5|推薦 TOP 5|5 recomendados|Top 5 recomendados|Top 5 recommandé|Top 5 Empfehlungen|Top 5 consigliati|5 rekomendasi|5 เกมแนะนำ|5 trò chơi đề xuất
🏅 금메달 다관왕 TOP 3|🏅 金牌榜 TOP 3|🏅 Top 3 en medallas de oro|🏅 Top 3 em medalhas de ouro|🏅 Top 3 des médaillés d’or|🏅 Top 3 nach Goldmedaillen|🏅 Top 3 per medaglie d’oro|🏅 Top 3 peraih medali emas|🏅 3 อันดับผู้ได้เหรียญทองสูงสุด|🏅 Top 3 người giành nhiều huy chương vàng nhất
공지사항|公告|Anuncios|Avisos|Annonces|Ankündigungen|Annunci|Pengumuman|ประกาศ|Thông báo
홈|首頁|Inicio|Início|Accueil|Startseite|Home|Beranda|หน้าแรก|Trang chủ
오락실|遊戲廳|Salón arcade|Arcade|Arcade|Spielhalle|Sala giochi|Arkade|อาร์เคด|Khu trò chơi
언어|語言|Idioma|Idioma|Langue|Sprache|Lingua|Bahasa|ภาษา|Ngôn ngữ
프로필|個人資料|Perfil|Perfil|Profil|Profil|Profilo|Profil|โปรไฟล์|Hồ sơ
앱 공유|分享應用程式|Compartir app|Compartilhar app|Partager l’appli|App teilen|Condividi app|Bagikan aplikasi|แชร์แอป|Chia sẻ ứng dụng
앱 설치|安裝應用程式|Instalar app|Instalar app|Installer l’appli|App installieren|Installa app|Instal aplikasi|ติดตั้งแอป|Cài ứng dụng
관리자|管理員|Administrador|Administrador|Administration|Verwaltung|Amministratore|Admin|ผู้ดูแล|Quản trị
닉네임 수정|編輯暱稱|Editar ID de jugador|Editar ID de jogador|Modifier l’identifiant|Spiel-ID ändern|Modifica ID giocatore|Ubah ID pemain|แก้ไข ID ผู้เล่น|Sửa ID người chơi
닉네임|暱稱|ID de jugador|ID de jogador|Identifiant de jeu|Spiel-ID|ID giocatore|ID pemain|ID ผู้เล่น|ID người chơi
게임 랭킹|遊戲排行榜|Clasificaciones|Classificações|Classements|Bestenlisten|Classifiche|Peringkat gim|อันดับเกม|Bảng xếp hạng
게임별 랭킹|各遊戲排行榜|Clasificaciones por juego|Classificações por jogo|Classements par jeu|Bestenlisten je Spiel|Classifiche per gioco|Peringkat tiap gim|อันดับแต่ละเกม|Xếp hạng theo trò chơi
랭킹|排行榜|Clasificación|Classificação|Classement|Bestenliste|Classifica|Peringkat|อันดับ|Xếp hạng
전체|全部|Todos|Todos|Tout|Alle|Tutti|Semua|ทั้งหมด|Tất cả
두뇌·퍼즐|益智解謎|Ingenio y puzles|Lógica e quebra-cabeças|Réflexion et puzzles|Denksport und Rätsel|Logica e rompicapi|Asah otak dan teka-teki|เกมฝึกสมองและปริศนา|Trí tuệ và giải đố
아케이드|街機|Arcade|Arcade|Arcade|Arcade|Arcade|Arkade|อาร์เคด|Arcade
운세·추첨|運勢與抽獎|Suerte y sorteos|Sorte e sorteios|Chance et tirages|Glück und Ziehungen|Fortuna e sorteggi|Peruntungan dan undian|เสี่ยงโชคและสุ่ม|May mắn và quay số
퍼즐|益智|Puzle|Quebra-cabeça|Puzzle|Rätsel|Rompicapo|Teka-teki|ปริศนา|Giải đố
추첨|抽獎|Sorteo|Sorteio|Tirage|Ziehung|Sorteggio|Undian|สุ่ม|Quay số
방문자|訪客|Visitantes|Visitantes|Visiteurs|Besucher|Visitatori|Pengunjung|ผู้เข้าชม|Lượt truy cập
가입자|註冊玩家|Jugadores|Jogadores|Joueurs|Spieler|Giocatori|Pemain|ผู้เล่น|Người chơi
게임 시작|開始遊戲|Iniciar juego|Iniciar jogo|Lancer le jeu|Spiel starten|Avvia partita|Mulai bermain|เริ่มเกม|Bắt đầu chơi
게임하기|開始遊玩|Jugar|Jogar|Jouer|Spielen|Gioca|Mainkan|เล่น|Chơi
게임 종료|遊戲結束|Fin de la partida|Fim de jogo|Partie terminée|Spiel beendet|Fine partita|Gim selesai|จบเกม|Kết thúc
재시작|重新開始|Reiniciar|Reiniciar|Recommencer|Neu starten|Ricomincia|Mulai ulang|เริ่มใหม่|Chơi lại
닫기|關閉|Cerrar|Fechar|Fermer|Schließen|Chiudi|Tutup|ปิด|Đóng
저장|儲存|Guardar|Salvar|Enregistrer|Speichern|Salva|Simpan|บันทึก|Lưu
취소|取消|Cancelar|Cancelar|Annuler|Abbrechen|Annulla|Batal|ยกเลิก|Hủy
좋아요|按讚|Me gusta|Curtir|J’aime|Gefällt mir|Mi piace|Suka|ถูกใจ|Thích
점수|分數|Puntuación|Pontuação|Score|Punkte|Punteggio|Skor|คะแนน|Điểm
순위|排名|Puesto|Posição|Rang|Platz|Posizione|Posisi|อันดับ|Hạng
최종 점수|最終得分|Puntuación final|Pontuação final|Score final|Endpunktzahl|Punteggio finale|Skor akhir|คะแนนสุดท้าย|Điểm cuối
도달 단계|到達關卡|Nivel alcanzado|Fase alcançada|Niveau atteint|Erreichte Stufe|Livello raggiunto|Tahap dicapai|ด่านที่ถึง|Màn đã đạt
달성 순위|本次排名|Puesto obtenido|Posição obtida|Rang atteint|Erreichter Platz|Posizione ottenuta|Peringkat diraih|อันดับที่ได้|Hạng đạt được
후원하기|贊助|Apoyar|Apoiar|Soutenir|Unterstützen|Sostieni|Dukung|สนับสนุน|Ủng hộ
후원 명예의 전당|贊助名人堂|Salón de colaboradores|Galeria de apoiadores|Galerie des soutiens|Ehrenhalle der Unterstützer|Galleria dei sostenitori|Galeri pendukung|หอเกียรติยศผู้สนับสนุน|Bảng vinh danh nhà tài trợ
명예의 전당|名人堂|Salón de la fama|Galeria de honra|Panthéon|Ehrenhalle|Sala d’onore|Galeri kehormatan|หอเกียรติยศ|Bảng vinh danh
후원번호 발급|取得贊助編號|Obtener código de apoyo|Obter código de apoio|Obtenir un code de soutien|Unterstützungscode abrufen|Ottieni codice di sostegno|Dapatkan kode dukungan|รับรหัสสนับสนุน|Lấy mã ủng hộ
후원자 훈장|贊助者徽章|Insignia de patrocinio|Emblema de apoiador|Insigne de soutien|Unterstützerabzeichen|Distintivo sostenitore|Lencana pendukung|ตราผู้สนับสนุน|Huy hiệu ủng hộ
추억의 갤러그|復古太空射擊|Disparos espaciales retro|Tiro espacial retrô|Tir spatial rétro|Retro-Weltraumshooter|Sparatutto spaziale rétro|Penembak ruang angkasa retro|เกมยิงอวกาศย้อนยุค|Bắn súng không gian cổ điển
두더지를 잡아라|打地鼠|Golpea al topo|Acerte a toupeira|Tape-taupe|Maulwurfjagd|Colpisci la talpa|Pukul tikus tanah|ตีตัวตุ่น|Đập chuột chũi
스네이크|貪吃蛇|Serpiente|Cobrinha|Serpent|Schlange|Serpente|Ular|เกมงู|Rắn săn mồi
핀볼|彈珠台|Pinball|Pinball|Flipper|Flipper|Flipper|Pinball|พินบอล|Pinball
컬러병 맞추기|彩瓶分類|Botellas de colores|Garrafas coloridas|Tri des bouteilles|Flaschen sortieren|Bottiglie colorate|Sortir botol warna|เรียงขวดสี|Xếp chai màu
지뢰찾기|星光踩地雷|Buscaminas estelar|Campo minado estelar|Démineur étoilé|Sternen-Minesweeper|Campo minato stellare|Penyapu ranjau bintang|กู้ระเบิดแสงดาว|Dò mìn ánh sao
장애물 달리기|障礙跑|Carrera de obstáculos|Corrida de obstáculos|Course d’obstacles|Hindernislauf|Corsa a ostacoli|Lari rintangan|วิ่งข้ามสิ่งกีดขวาง|Chạy vượt chướng ngại vật
벽돌깨기|打磚塊|Rompebloques|Quebra-blocos|Casse-briques|Blockbrecher|Rompi mattoni|Pecah bata|ทำลายอิฐ|Phá gạch
기억력 챌린지|記憶挑戰|Reto de memoria|Desafio de memória|Défi mémoire|Gedächtnis-Challenge|Sfida di memoria|Tantangan ingatan|ท้าทายความจำ|Thử thách trí nhớ
숫자 야구|數字棒球|Béisbol numérico|Beisebol numérico|Baseball des nombres|Zahlen-Baseball|Baseball numerico|Bisbol angka|เบสบอลตัวเลข|Bóng chày số
실타래 풀기|解開線團|Desenredar|Desembaraçar|Démêler|Entwirren|Districa|Urai benang|แก้ปมด้าย|Gỡ rối
색길 채우기|彩色路徑|Caminos de colores|Caminhos coloridos|Chemins colorés|Farbenpfade|Percorsi colorati|Jalur warna|เส้นทางสี|Đường màu
스도쿠|數獨|Sudoku|Sudoku|Sudoku|Sudoku|Sudoku|Sudoku|ซูโดกุ|Sudoku
별빛 한붓그리기|星光一筆畫|Trazo estelar|Traço estelar|Tracé étoilé|Sternenzug|Tratto stellare|Garis bintang|วาดดาวเส้นเดียว|Nét vẽ ánh sao
빈칸 채우기|填滿方格|Rellena la cuadrícula|Preencha a grade|Remplir la grille|Felder füllen|Riempi la griglia|Isi kisi|เติมตาราง|Điền kín ô
로또 번호 생성기|樂透號碼產生器|Generador de lotería|Gerador de loteria|Générateur de loto|Lottozahlengenerator|Generatore del lotto|Pembuat nomor lotre|สุ่มเลขลอตเตอรี่|Tạo số xổ số
`.trim().split("\n").map(row => { const [key,...values] = row.split("|"); return [key,values]; }));
const extraColumn = extraLanguages.indexOf(selectedLanguage);
const column = { ko: undefined, ja: 1, "zh-CN": 2 }[selectedLanguage] ?? (selectedLanguage === "ko" ? undefined : 0);
export function translate(text) {
  if (column === undefined || !/[가-힣]/.test(text)) return text;
  const value = text.trim();
  const direct = extra.get(value)?.[extraColumn] ?? dictionary.get(value)?.[column];
  if (direct !== undefined) return direct ? text.replace(value, direct) : "";
  if (/^[\d,.]+(?:점|초|단계|위)(?:\s*·\s*[\d,.]+(?:점|초|단계|위))*$/.test(value)) {
    return text.replace(/([\d,.]+)(점|초|단계|위)/g, (_, number, unit) => ({
      점: [number+" pts",number+"点",number+"分"],
      초: [number+" s",number+"秒",number+"秒"],
      단계: ["Stage "+number,"ステージ"+number,"第"+number+"关"],
      위: ["#"+number,number+"位","第"+number+"名"]
    })[unit][column]);
  }
  return text.replace(/달콤한 오락실/g, "Sweet Arade");
}

if (column !== undefined) {
  document.documentElement.lang = selectedLanguage;
  const excluded = "[data-game-id],[data-no-translate],script,style,textarea,code,svg";
  const attributes = ["title", "placeholder", "aria-label", "alt"];
  function revise(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentElement?.closest(excluded)) return;
      const translated = translate(node.data);
      if (translated !== node.data) node.data = translated;
    } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest(excluded)) {
      for (const key of attributes) {
        const text = node.getAttribute(key);
        if (text !== null && translate(text) !== text) node.setAttribute(key, translate(text));
      }
      for (const child of node.childNodes) revise(child);
    }
  }
  revise(document.documentElement);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "childList") for (const node of record.addedNodes) revise(node);
      else revise(record.target);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
}









