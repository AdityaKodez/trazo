import type { StickerCategory, StickerMeta } from "trazo/core";

import jaStickerNames from "./stickers/ja";
import zhCNStickerNames from "./stickers/zh-CN";

export const CATEGORY_SEARCH_ALIASES: Readonly<
  Record<StickerCategory, readonly string[]>
> = {
  winter: ["冬日", "冬季", "寒冬", "雪天", "冬", "ふゆ", "雪景色"],
  ocean: ["海洋", "大海", "海", "海洋生物", "水下", "うみ", "海辺", "マリン"],
  arrows: ["箭头", "线条", "指引", "方向", "矢印", "やじるし", "ライン", "フロー"],
  nature: ["自然", "天气", "植物", "风景", "しぜん", "天気", "ネイチャー"],
  hearts: ["爱心", "心形", "爱", "星星", "闪烁", "ハート", "はーと", "キラキラ", "愛"],
  symbols: ["符号", "图标", "标记", "强调", "記号", "マーク", "シンボル", "アイコン"],
  games: ["游戏", "奖励", "游戏道具", "ゲーム", "アイテム", "報酬"],
  music: ["音乐", "乐器", "音频", "音楽", "楽器", "オーディオ"],
  sports: ["运动", "体育", "球类", "スポーツ", "球技"],
  "retro-tech": ["复古科技", "老电脑", "复古电子", "レトロ機器", "レトロパソコン", "レトロ家電"],
  cats: ["猫", "猫咪", "小猫", "喵", "喵星人", "ねこ", "ネコ", "猫ちゃん", "キャット"],
  characters: ["角色", "人物", "卡通", "动漫", "キャラ", "キャラクター"],
  school: ["校园", "学校", "文具", "学习", "书桌", "文房具", "がっこう", "スクール"],
  food: ["美食", "食物", "零食", "吃", "餐饮", "食べ物", "たべもの", "フード", "グルメ"],
};

/** Cross-language search aliases (Simplified Chinese, Japanese Kanji/Kana, common synonyms). */
export const STICKER_SEARCH_KEYWORDS: Readonly<
  Record<string, readonly string[]>
> = {
  snowman: ["堆雪人", "雪だるま", "ゆきだるま"],
  snowflake: ["雪晶", "冰晶", "ゆきのけっしょう"],
  "knitted-mitten": ["毛线手套", "ミトン", "手袋"],
  "hot-cocoa": ["热巧克力", "ココア", "ホットチョコレート"],
  "ice-skate": ["滑冰", "溜冰鞋", "アイススケート"],
  "winter-robin": ["欧亚鸲", "ヨーロッパコマドリ"],
  "bobble-hat": ["毛线帽", "针织帽", "ニット帽"],
  "wooden-sled": ["滑雪橇", "雪橇", "そり遊び"],

  "crt-monitor": ["显示器", "显像管", "大屁股显示器", "ブラウン管", "ディスプレイ", "モニター"],
  "mechanical-keyboard": ["键盘", "键帽", "打字", "キーボード", "メカニカル", "キーキャップ"],
  "wired-mouse": ["鼠标", "有线鼠标", "マウス", "有線マウス"],
  "floppy-disk": ["软盘", "磁盘", "保存", "フロッピー", "フロッピーディスク", "保存"],
  "instant-camera": ["拍立得", "即时成像", "照相机", "チェキ", "インスタントカメラ", "写真"],
  "ramen-bowl": ["拉面", "面条", "筷子", "ラーメン", "らーめん", "麺"],
  onigiri: ["饭团", "海苔", "おにぎり", "おむすび", "海苔"],
  strawberry: ["草莓", "浆果", "いちご", "苺", "イチゴ"],
  "fried-egg": ["煎蛋", "荷包蛋", "鸡蛋", "目玉焼き", "たまご"],
  "soft-serve-cone": ["甜筒", "冰淇淋", "软冰淇淋", "ソフトクリーム", "アイス"],
  "potted-cactus": ["仙人掌", "盆栽", "サボテン", "さぼてん", "鉢植え"],
  "monstera-leaf": ["龟背竹", "叶子", "モンステラ", "葉っぱ"],
  snail: ["蜗牛", "かたつむり", "カタツムリ", "でんでん虫"],
  butterfly: ["蝴蝶", "蝶", "ちょうちょ", "チョウ"],
  "crescent-moon": ["月牙", "月亮", "弯月", "三日月", "お月さま"],
  "torn-masking-tape": ["美纹纸", "纸胶带", "マスキングテープ", "マステ"],
  "map-pin": ["地图定位", "图钉", "位置标记", "地図ピン", "位置情報", "地図マーカー"],
  "hand-drawn-x": ["叉号", "手绘叉", "错误标记", "バツ", "ばつ", "バツ印"],
  "dotted-trail": ["虚线", "点线", "路径", "点線", "破線", "軌跡"],
  "corner-brackets": ["角标", "取景框", "裁切标记", "四隅", "枠", "トリミングマーク"],

  // Ocean (16)
  "baby-squid": ["鱿鱼", "乌贼", "章鱼", "紫色", "可爱", "イカ", "いか", "子イカ"],
  "conch-shell": ["海螺", "贝壳", "螺旋", "法螺", "巻貝", "まきがい", "貝殻", "シェル"],
  "flapjack-octopus": ["章鱼", "面蛸", "小飞象章鱼", "深海", "蓝色", "可爱", "めんだこ", "タコ", "たこ"],
  seahorse: ["海马", "黄色", "珊瑚", "たつのとしご", "たつのおとしご", "シーホース"],
  shrimp: ["虾", "大虾", "鲜虾", "橙色", "エビ", "海老", "シュリンプ"],
  starfish: ["海星", "星星", "粉色", "海滩", "ひとで", "スターフィッシュ", "星"],
  "sea-turtle": ["海龟", "乌龟", "绿色", "龟壳", "うみがめ", "カメ", "かめ", "タートル"],
  "red-octopus": ["章鱼", "八爪鱼", "红色", "触手", "たこ", "タコ", "蛸", "オクトパス"],
  "blue-minnow": ["小鱼", "鱼", "蓝色", "游泳", "さかな", "魚", "サカナ", "フィッシュ"],
  "red-crab": ["螃蟹", "蟹", "钳子", "红色", "海滩", "かに", "カニ", "蟹", "クラブ"],
  "pearl-clam": ["珍珠", "贝壳", "蛤蜊", "牡蛎", "宝藏", "真珠", "パール", "貝", "二枚貝"],
  "pink-jellyfish": ["水母", "海蜇", "粉色", "飘浮", "くらげ", "クラゲ", "海月", "ジェリーフィッシュ"],
  dolphin: ["海豚", "蓝色", "跳跃", "いるか", "海豚", "ドルフィン"],
  "scallop-shell": ["扇贝", "贝壳", "粉色", "海滩", "ほたて", "ホタテ", "貝殻", "シェル"],
  "striped-fish": ["热带鱼", "条纹鱼", "小丑鱼", "鱼", "黄色", "熱帯魚", "さかな", "魚"],
  "sea-bubble": ["泡泡", "气泡", "水滴", "水泡", "あわ", "泡", "バブル", "しずく"],

  // Arrows (12)
  "curly-arrow": ["箭头", "弯曲箭头", "回环", "指引", "矢印", "やじるし", "アロー", "ループ"],
  spiral: ["螺旋", "漩涡", "卷曲", "蚊香", "渦巻き", "グルグル", "スパイラル"],
  "square-spiral": ["方形", "螺旋", "迷宫", "几何", "四角", "迷路", "うずまき", "スクエア"],
  "loop-ribbon": ["丝带", "回环", "飘带", "线条", "リボン", "ループ", "スウォッシュ"],
  "zigzag-scribble": ["锯齿", "涂鸦", "折线", "手绘", "ぎざぎざ", "ギザギザ", "落書き", "ジグザグ"],
  "loop-arrow-orange": ["箭头", "橙色箭头", "转弯", "引导", "矢印", "やじるし", "オレンジ", "アロー"],
  "vertical-zigzag": ["竖线", "折线", "分隔线", "锯齿", "ジグザグ", "区切り線", "縦線"],
  "down-arrow": ["箭头", "向下", "滚动", "下拉", "下矢印", "やじるし", "スクロール"],
  "peach-coil": ["弹簧", "卷线", "线圈", "蜜桃粉", "コイル", "ばね", "バネ", "くるくる"],
  "sky-coil": ["弹簧", "卷曲", "波浪线", "天蓝", "コイル", "ばね", "うねうね"],
  "wavy-underline": ["下划线", "波浪线", "强调", "标注", "分隔线", "波線", "アンダーライン", "強調"],
  "paper-plane": ["纸飞机", "飞机", "发送", "邮件", "消息", "发布", "紙飛行機", "送信", "メール"],

  // Nature (12)
  "flower-red": ["花", "红花", "花朵", "花瓣", "はな", "花", "フラワー", "赤"],
  "puffy-cloud": ["云", "云朵", "白云", "天空", "天气", "くも", "雲", "クラウド", "空"],
  "flower-yellow": ["花", "雏菊", "黄花", "小花", "デイジー", "はな", "花", "黄色"],
  "ocean-waves": ["海浪", "波浪", "水波", "海洋", "なみ", "波", "ウェーブ", "水"],
  "sun-burst": ["太阳", "阳光", "晴天", "光芒", "たいよう", "太陽", "おひさま", "サン"],
  "splash-drops": ["水滴", "水花", "飞溅", "花瓣", "しずく", "雫", "スプラッシュ"],
  "triple-zigzag": ["波纹", "锯齿", "图案", "波浪", "模様", "パターン", "ジグザグ"],
  "spiky-grass": ["草", "小草", "草地", "植物", "绿色", "くさ", "草", "芝", "グリーン"],
  "scalloped-wave": ["波浪", "花边", "下划线", "装饰线", "波線", "スカラップ", "飾り線"],
  earth: ["地球", "星球", "世界", "宇宙", "全球", "地球儀", "ワールド", "アース", "宇宙"],
  mushroom: ["蘑菇", "香菇", "森林", "菌类", "红色", "キノコ", "茸", "森", "マッシュルーム"],
  "sleepy-fox": ["狐狸", "小狐狸", "睡觉", "森林", "动物", "可爱", "きつね", "キツネ", "狐", "フォックス"],

  // Hearts (14)
  "crown-rays": ["光芒", "射线", "强调", "闪烁", "光線", "バースト", "集中線", "スパーク"],
  "heart-burst": ["爱心", "红心", "心", "喜欢", "点赞", "爱情", "ハート", "はーと", "ラブ", "いいね"],
  "six-star": ["星星", "星", "闪耀", "魔法", "ほし", "星", "スター", "キラキラ"],
  "heart-chevron": ["心形", "爱心", "箭头", "指向", "ハート", "シェブロン", "マーク"],
  "solid-star": ["星星", "星", "收藏", "徽章", "点赞", "ほし", "星", "スター", "お気に入り"],
  "sparkle-four": ["星光", "闪烁", "星星", "魔法", "AI", "人工智能", "キラキラ", "きらきら", "星", "スパークル"],
  "sparkle-cross": ["星芒", "十字", "加号", "闪烁", "星星", "キラキラ", "プラス", "クロス", "星"],
  "bowtie-loop": ["蝴蝶结", "丝带", "可爱", "礼物", "リボン", "蝶結び", "かわいい"],
  "triple-heart-swirl": ["爱心", "多颗心", "旋涡", "浪漫", "ハート", "ラブ", "うずまき"],
  "double-hearts": ["爱心", "双心", "情侣", "喜欢", "甜蜜", "ハート", "ペア", "ラブ"],
  "star-outline": ["星星", "五角星", "评分", "收藏", "ほし", "星", "スター", "評価"],
  "crosshair-burst": ["星爆", "准星", "焦点", "目标", "ターゲット", "バースト", "強調"],
  "party-popper": ["礼花", "庆祝", "派对", "彩纸", "发布", "里程碑", "お祝い", "パーティー", "クラッカー", "祝"],
  crown: ["皇冠", "王冠", "冠军", "会员", "VIP", "金色", "おうかん", "クラウン", "キング", "優勝"],

  // Games (8)
  "game-coin": ["金币", "硬币", "游戏", "コイン", "ゲーム"],
  "game-coin-stack": ["金币", "硬币", "游戏", "コイン", "ゲーム"],
  "game-mint-gem": ["宝石", "水晶", "游戏", "宝石", "クリスタル", "ゲーム"],
  "game-xp-badge": ["经验值", "徽章", "升级", "游戏", "経験値", "バッジ", "ゲーム"],
  "game-reward-chest": ["宝箱", "奖励", "游戏", "宝箱", "報酬", "ゲーム"],
  "game-coral-key": ["钥匙", "解锁", "游戏", "鍵", "ゲーム"],
  "chess-knight": ["国际象棋", "棋子", "马", "チェス", "ナイト", "駒"],
  "ludo-die": ["飞行棋", "骰子", "ルドー", "サイコロ", "ダイス"],

  // Sports (6)
  badminton: ["羽毛球", "羽毛球拍", "バドミントン", "シャトル", "ラケット"],
  "cricket-bat": ["板球", "球棒", "クリケット", "バット"],
  "cricket-ball": ["板球", "红球", "クリケット", "ボール"],
  football: ["足球", "サッカー", "サッカーボール", "フットボール"],
  "cricket-stumps": ["板球", "三柱门", "クリケット", "ウィケット", "スタンプ"],
  "table-tennis": ["乒乓球", "球拍", "卓球", "ピンポン", "ラケット"],

  // Music (6)
  headphones: ["耳机", "听歌", "ヘッドフォン", "イヤホン"],
  cassette: ["盒式磁带", "录音带", "カセット", "テープ"],
  "vinyl-record": ["黑胶", "唱片", "アナログ盤", "レコード盤"],
  "electric-guitar": ["吉他", "摇滚", "ギター", "ロック"],
  microphone: ["话筒", "播客", "マイクロフォン", "カラオケ"],
  "music-notes": ["音符", "旋律", "メロディー", "楽譜"],

  // Symbols (14)
  diamond: ["菱形", "钻石", "宝石", "几何", "ひし形", "ダイヤモンド", "宝石"],
  "anger-mark": ["强调", "生气", "青筋", "漫画符号", "井号", "怒り", "漫符", "強調", "イライラ"],
  triangle: ["三角", "三角形", "播放", "几何", "三角", "トライアングル", "再生"],
  "circle-ring": ["圆圈", "圆环", "圈出", "标记", "まる", "丸", "リング", "サークル"],
  asterisk: ["星号", "注释", "重点", "星星", "米字", "アスタリスク", "注釈", "強調"],
  "lightning-bolt": ["闪电", "雷电", "能量", "快速", "效率", "かみなり", "雷", "稲妻", "サンダー", "スピード"],
  "question-mark": ["问号", "疑问", "帮助", "问答", "FAQ", "はてな", "クエスチョン", "質問", "ヘルプ"],
  "exclamation-mark": ["感叹号", "惊叹号", "注意", "提醒", "警告", "びっくり", "エクスクラメーション", "注意"],
  "diagonal-hatch": ["斜线", "阴影", "笔触", "装饰", "斜線", "ハッチ", "アクセント"],
  hashtag: ["井号", "标签", "话题", "数字", "ハッシュ", "タグ", "シャープ"],
  trophy: ["奖杯", "冠军", "获奖", "第一", "荣誉", "里程碑", "賞", "優勝", "カップ"],
  rocket: ["火箭", "发射", "上线", "发布", "创业", "加速", "宇宙", "ろけっと", "ローンチ", "起動"],
  "speech-bubble": ["气泡", "对话框", "聊天", "评论", "引用", "消息", "吹き出し", "コメント", "チャット"],
  checkmark: ["勾", "打勾", "对号", "完成", "通过", "确认", "认证", "チェック", "完了", "OK"],

  // Cats (8)
  "heart-cat": ["猫", "小猫", "猫咪", "爱心", "比心", "喜欢", "粉色", "ねこ", "ネコ", "ハート", "かわいい"],
  "daisy-cat": ["猫", "小猫", "猫咪", "花朵", "雏菊", "委屈", "可爱", "ねこ", "ネコ", "花", "デイジー"],
  "hugging-cats": ["猫", "双猫", "拥抱", "抱抱", "橘猫", "好朋友", "ねこ", "ネコ", "ハグ", "仲良し"],
  "flower-cat": ["猫", "小猫", "送花", "开心", "礼物", "花", "ねこ", "ネコ", "プレゼント"],
  "bowtie-cat": ["猫", "小猫", "蝴蝶结", "猫脸", "可爱", "ねこ", "ネコ", "リボン", "蝶ネクタイ"],
  "stacked-cats": ["猫", "双猫", "叠在一起", "贴贴", "开心", "ねこ", "ネコ", "仲良し", "ペア"],
  "cheering-cat": ["猫", "小猫", "加油", "欢呼", "开心", "应援", "ねこ", "ネコ", "応援", "やったー"],
  "heart-hug": ["拥抱", "抱心", "爱心", "可爱", "简笔画", "ハート", "ハグ", "ぎゅっ", "愛"],
  "banana-cat": ["香蕉猫", "香蕉", "小猫", "バナナ猫", "バナナ", "ねこ"],
  "banana-cat-sunglasses": ["香蕉猫", "墨镜", "太阳镜", "バナナ猫", "バナナ", "サングラス"],
  "flame-cat": ["火焰猫", "火苗", "烈焰", "炎の猫", "炎", "ほのお", "ねこ"],
  "popcorn-cat": ["爆米花猫", "爆米花", "电影院", "ポップコーン猫", "ポップコーン", "映画館"],
  "dumpling-cat": ["蒸笼猫", "饺子", "小笼包", "蒸笼", "せいろ猫", "せいろ", "点心", "餃子"],
  "juice-box-cat": ["果汁盒猫", "果汁", "草莓", "吸管", "ジュース猫", "パックジュース", "いちご", "ストロー"],

  // Characters (5)
  "pink-dino": ["鳄鱼", "恐龙", "小恐龙", "粉色", "傲娇", "ワニ", "わに", "恐竜", "ピンク"],
  "spider-man": ["蜘蛛侠", "漫威", "超级英雄", "蜘蛛", "面具", "ヒーロー", "マーベル", "蜘蛛"],
  stitch: ["史迪奇", "星际宝贝", "迪士尼", "外星人", "蓝色", "ディズニー", "エイリアン"],
  "little-green-alien": ["三眼仔", "外星人", "玩具总动员", "皮克斯", "绿色", "エイリアン", "トイストーリー", "緑"],
  "woody-wink": ["胡迪", "牛仔", "玩具总动员", "皮克斯", "警长", "眨眼", "トイストーリー", "カウボーイ"],
  snoopy: ["史努比", "史诺比", "花生漫画", "狗屋", "午睡", "スヌーピー", "犬小屋", "昼寝"],
  pingu: ["小企鹅", "企鹅家族", "ピングー", "ペンギン"],
  totoro: ["龙猫", "吉卜力", "雨滴", "树叶", "トトロ", "ジブリ", "葉っぱ"],
  "perry-the-platypus": ["鸭嘴兽泰瑞", "探员 P", "飞哥与小佛", "カモノハシペリー", "エージェントP", "フィニアスとファーブ"],
  gromit: ["阿高", "格罗米特", "超级无敌掌门狗", "茶杯", "グルミット", "ウォレスとグルミット", "ティーカップ"],
  moomin: ["姆明", "姆明谷", "马克杯", "ムーミン", "ムーミン谷", "マグカップ"],
  "pink-croc-gold-star": ["粉色小鳄鱼", "鳄鱼", "金星", "表扬", "ピンクのワニ", "金の星", "ごほうび"],

  // School (13)
  "yellow-pencil": ["铅笔", "写字", "画画", "文具", "黄色", "えんぴつ", "鉛筆", "ペンシル", "書く"],
  "blue-crayon": ["蜡笔", "涂色", "画画", "蓝色", "美术", "クレヨン", "くれよん", "お絵かき", "青"],
  "crayon-box": ["蜡笔", "蜡笔盒", "画画", "彩色", "美术", "クレヨン", "色鉛筆", "アート"],
  highlighter: ["荧光笔", "马克笔", "记号笔", "学习", "划线", "マーカー", "ハイライター", "勉強"],
  "spiral-notebook": ["笔记本", "本子", "笔记", "日记", "手账", "ノート", "メモ", "手帳", "日記"],
  "book-stack": ["书", "书本", "一叠书", "阅读", "学习", "图书馆", "本", "ほん", "読書", "勉強", "ブック"],
  "open-book": ["书", "翻开的书", "阅读", "书页", "文档", "本", "ほん", "読書", "ドキュメント"],
  "school-backpack": ["书包", "背包", "双肩包", "上学", "リュック", "バッグ", "カバン", "通学"],
  "school-eraser": ["橡皮", "橡皮擦", "擦除", "文具", "消しゴム", "イレーザー", "文房具"],
  "wooden-ruler": ["尺子", "直尺", "木尺", "测量", "数学", "设计", "定規", "じょうぎ", "ものさし", "ルーラー"],
  "craft-scissors": ["剪刀", "裁剪", "手工", "剪切", "はさみ", "ハサミ", "鋏", "カット"],
  "pencil-sharpener": ["卷笔刀", "削笔刀", "转笔刀", "文具", "えんぴつ削り", "シャープナー"],
  "tiny-paperclip": ["回形针", "曲别针", "文具", "クリップ", "ゼムクリップ", "文房具"],

  // Food (7)
  pizza: ["披萨", "比萨", "芝士", "快餐", "零食", "ぴざ", "ピッツァ", "チーズ"],
  burger: ["汉堡", "汉堡包", "芝士汉堡", "快餐", "午餐", "バーガー", "ファストフード"],
  "french-fries": ["薯条", "炸薯条", "土豆", "快餐", "零食", "ポテト", "ポテトフライ"],
  sandwich: ["三明治", "面包", "午餐", "野餐", "早餐", "サンド", "パン", "ランチ"],
  pastry: ["蛋糕", "草莓蛋糕", "甜点", "点心", "甜品", "ケーキ", "スイーツ", "デザート", "いちご"],
  "iced-coffee": ["咖啡", "冰咖啡", "冰美式", "拿铁", "饮品", "奶茶", "饮料", "コーヒー", "カフェ", "ラテ", "ドリンク"],
  "glazed-donut": ["甜甜圈", "多拿滋", "甜点", "糖霜", "甜品", "どーなつ", "スイーツ", "おやつ"],
};

export { isStickerSearchKeyboardMash } from "./keyboard-mash";

const WORD_SEPARATOR = /[\s\-_]/;
const CJK_CHAR = /[\u3040-\u30ff\u3400-\u9fff]/;

interface MatchTierWeights {
  exact: number;
  startsWithWord: number;
  exactWord: number;
  startsWith: number;
  wordStartsWith: number;
  cjkContains: number;
  contains: number;
}

const NAME_WEIGHTS: MatchTierWeights = {
  exact: 600,
  startsWithWord: 570,
  exactWord: 550,
  startsWith: 520,
  wordStartsWith: 500,
  cjkContains: 500,
  contains: 260,
};

const IDENTIFIER_WEIGHTS: MatchTierWeights = {
  exact: 440,
  startsWithWord: 430,
  exactWord: 410,
  startsWith: 395,
  wordStartsWith: 380,
  cjkContains: 380,
  contains: 240,
};

const TAG_WEIGHTS: MatchTierWeights = {
  exact: 350,
  startsWithWord: 340,
  exactWord: 330,
  startsWith: 315,
  wordStartsWith: 300,
  cjkContains: 300,
  contains: 200,
};

const CATEGORY_WEIGHTS: MatchTierWeights = {
  exact: 150,
  startsWithWord: 145,
  exactWord: 140,
  startsWith: 130,
  wordStartsWith: 120,
  cjkContains: 120,
  contains: 100,
};

function scoreFieldMatch(
  text: string | undefined,
  normalizedQuery: string,
  weights: MatchTierWeights,
  isCjkQuery: boolean,
): number {
  if (!text) return 0;
  const lower = text.toLowerCase();
  if (lower === normalizedQuery) return weights.exact;

  let best = 0;
  let pos = lower.indexOf(normalizedQuery);
  while (pos !== -1) {
    const end = pos + normalizedQuery.length;
    const isWordStart = pos === 0 || WORD_SEPARATOR.test(lower[pos - 1]);
    const isWordEnd = end === lower.length || WORD_SEPARATOR.test(lower[end]);

    let score = isCjkQuery ? weights.cjkContains : weights.contains;
    if (pos === 0) {
      score = isWordEnd ? weights.startsWithWord : weights.startsWith;
    } else if (isWordStart) {
      score = isWordEnd ? weights.exactWord : weights.wordStartsWith;
    }

    if (score > best) {
      best = score;
      if (best === weights.startsWithWord) break;
    }
    pos = lower.indexOf(normalizedQuery, pos + 1);
  }

  return best;
}

function scoreListMatch(
  values: readonly string[] | undefined,
  normalizedQuery: string,
  weights: MatchTierWeights,
  isCjkQuery: boolean,
): number {
  if (!values) return 0;
  let best = 0;
  for (const value of values) {
    const score = scoreFieldMatch(value, normalizedQuery, weights, isCjkQuery);
    if (score > best) {
      best = score;
      if (best === weights.exact) break;
    }
  }
  return best;
}

/**
 * Scores a normalized lowercase query against display names (en/zh-CN/ja),
 * identifiers (id/componentName), tags/keywords, and category/aliases.
 * Higher scores rank higher; 0 means no match.
 */
export function scoreStickerSearch(
  item: StickerMeta,
  normalizedQuery: string,
): number {
  if (!normalizedQuery) return 1;
  const isCjkQuery = CJK_CHAR.test(normalizedQuery);

  return Math.max(
    scoreFieldMatch(item.name, normalizedQuery, NAME_WEIGHTS, isCjkQuery),
    scoreFieldMatch(zhCNStickerNames[item.id], normalizedQuery, NAME_WEIGHTS, isCjkQuery),
    scoreFieldMatch(jaStickerNames[item.id], normalizedQuery, NAME_WEIGHTS, isCjkQuery),
    scoreFieldMatch(item.id, normalizedQuery, IDENTIFIER_WEIGHTS, isCjkQuery),
    scoreFieldMatch(item.componentName, normalizedQuery, IDENTIFIER_WEIGHTS, isCjkQuery),
    scoreListMatch(item.tags, normalizedQuery, TAG_WEIGHTS, isCjkQuery),
    scoreListMatch(STICKER_SEARCH_KEYWORDS[item.id], normalizedQuery, TAG_WEIGHTS, isCjkQuery),
    scoreFieldMatch(item.category, normalizedQuery, CATEGORY_WEIGHTS, isCjkQuery),
    scoreListMatch(CATEGORY_SEARCH_ALIASES[item.category], normalizedQuery, CATEGORY_WEIGHTS, isCjkQuery),
  );
}

/**
 * Matches a normalized lowercase query against English metadata AND Chinese/Japanese
 * display names, sticker aliases, and category aliases—independent of the active UI locale.
 */
export function matchesStickerSearch(
  item: StickerMeta,
  normalizedQuery: string,
): boolean {
  return scoreStickerSearch(item, normalizedQuery) > 0;
}
