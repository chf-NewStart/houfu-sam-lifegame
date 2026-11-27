/* Shared bilingual word bank for Undercover. See pickPair for replay rotation. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.UndercoverWords = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CATEGORIES = [
    { id: 'all',    en: 'All packs',     zh: '全部词包' },
    { id: 'daily',  en: 'Everyday life', zh: '日常生活' },
    { id: 'food',   en: 'Food & drink',  zh: '美食饮品' },
    { id: 'tricky', en: 'Tricky pairs',  zh: '烧脑词对' },
    { id: 'tech',   en: 'Tech & play',   zh: '科技娱乐' },
    { id: 'places', en: 'Out & about',   zh: '出门在外' },
    { id: 'nature', en: 'Nature',        zh: '自然万物' },
  ];

  // Each row contains three words that can all play against one another.
  // The first matchup keeps the group's original pair ID for replay histories.
  const GROUPS = {
    daily: [
      ['d01', 'tricky', '男朋友', 'Boyfriend', '伴侣', 'Partner', '未婚夫', 'Fiancé'],
      ['d02', 'easy', '牙刷', 'Toothbrush', '牙线', 'Dental floss', '漱口水', 'Mouthwash'],
      ['d03', 'standard', '枕头', 'Pillow', '抱枕', 'Throw pillow', '坐垫', 'Seat cushion'],
      ['d04', 'easy', '睡衣', 'Pajamas', '浴袍', 'Bathrobe', '运动服', 'Tracksuit'],
      ['d05', 'standard', '口罩', 'Face mask', '眼罩', 'Sleep mask', '耳塞', 'Earplugs'],
      ['d06', 'tricky', '近视', 'Nearsightedness', '远视', 'Farsightedness', '散光', 'Astigmatism'],
      ['d07', 'standard', '同桌', 'Deskmate', '室友', 'Roommate', '邻居', 'Neighbor'],
      ['d08', 'tricky', '婚礼', 'Wedding', '订婚派对', 'Engagement party', '结婚纪念日', 'Wedding anniversary'],
      ['d09', 'easy', '空调', 'Air conditioner', '电风扇', 'Electric fan', '折扇', 'Folding fan'],
      ['d10', 'easy', '雨伞', 'Umbrella', '雨衣', 'Raincoat', '雨靴', 'Rain boots'],
      ['d11', 'easy', '电梯', 'Elevator', '扶梯', 'Escalator', '楼梯', 'Stairs'],
      ['d12', 'standard', '钱包', 'Wallet', '卡包', 'Card case', '零钱包', 'Coin purse'],
      ['d13', 'tricky', '口红', 'Lipstick', '润唇膏', 'Lip balm', '唇彩', 'Lip gloss'],
      ['d14', 'standard', '洗发水', 'Shampoo', '沐浴露', 'Body wash', '护发素', 'Conditioner'],
      ['d15', 'easy', '拖鞋', 'Slippers', '凉鞋', 'Sandals', '人字拖', 'Flip-flops'],
      ['d16', 'easy', '泳镜', 'Swim goggles', '墨镜', 'Sunglasses', '护目镜', 'Safety goggles'],
      ['d17', 'standard', '闹钟', 'Alarm clock', '秒表', 'Stopwatch', '厨房计时器', 'Kitchen timer'],
      ['d18', 'standard', '快递员', 'Parcel courier', '外卖员', 'Food courier', '邮递员', 'Postal worker'],
      ['d19', 'easy', '帐篷', 'Tent', '吊床', 'Hammock', '睡袋', 'Sleeping bag'],
      ['d20', 'standard', '拉链', 'Zipper', '纽扣', 'Button', '魔术贴', 'Velcro'],
      ['d21', 'standard', '暗恋', 'Secret crush', '初恋', 'First love', '单相思', 'Unrequited love'],
      ['d22', 'tricky', '日记', 'Diary', '回忆录', 'Memoir', '自传', 'Autobiography'],
      ['d23', 'easy', '温度计', 'Thermometer', '体重秤', 'Bathroom scale', '血压计', 'Blood pressure monitor'],
      ['d24', 'standard', '上夜班', 'Working the night shift', '加班', 'Working overtime', '值班待命', 'Being on call'],
    ],
    food: [
      ['f01', 'standard', '奶茶', 'Milk tea', '拿铁', 'Latte', '热可可', 'Hot chocolate'],
      ['f02', 'standard', '锅贴', 'Potstickers', '包子', 'Steamed buns', '馄饨', 'Wontons'],
      ['f03', 'standard', '火锅', 'Hot pot', '烧烤', 'Barbecue', '铁板烧', 'Teppanyaki'],
      ['f04', 'easy', '可乐', 'Cola', '柠檬汽水', 'Lemon soda', '姜汁汽水', 'Ginger ale'],
      ['f05', 'easy', '汉堡', 'Burger', '热狗', 'Hot dog', '三明治', 'Sandwich'],
      ['f06', 'standard', '土豆', 'Potato', '红薯', 'Sweet potato', '芋头', 'Taro'],
      ['f07', 'standard', '橘子', 'Mandarin orange', '橙子', 'Orange', '柚子', 'Pomelo'],
      ['f08', 'easy', '西瓜', 'Watermelon', '菠萝', 'Pineapple', '芒果', 'Mango'],
      ['f09', 'standard', '冰淇淋', 'Ice cream', '冻酸奶', 'Frozen yogurt', '冰沙', 'Slushie'],
      ['f10', 'easy', '薯条', 'French fries', '薯片', 'Potato chips', '薯饼', 'Hash browns'],
      ['f11', 'standard', '寿司卷', 'Sushi roll', '饭团', 'Rice ball', '粽子', 'Zongzi rice dumpling'],
      ['f12', 'standard', '培根', 'Bacon', '火腿', 'Ham', '香肠', 'Sausage'],
      ['f13', 'easy', '红茶', 'Black tea', '绿茶', 'Green tea', '乌龙茶', 'Oolong tea'],
      ['f14', 'standard', '花生', 'Peanuts', '葵花籽', 'Sunflower seeds', '开心果', 'Pistachios'],
      ['f15', 'easy', '草莓', 'Strawberry', '樱桃', 'Cherry', '覆盆子', 'Raspberry'],
      ['f16', 'easy', '蛋糕', 'Cake', '松饼', 'Muffin', '甜甜圈', 'Doughnut'],
      ['f17', 'easy', '炒饭', 'Fried rice', '炒面', 'Stir-fried noodles', '炒米粉', 'Stir-fried rice vermicelli'],
      ['f18', 'standard', '蜂蜜', 'Honey', '果酱', 'Jam', '枫糖浆', 'Maple syrup'],
      ['f19', 'standard', '柠檬水', 'Lemon water', '椰子水', 'Coconut water', '气泡水', 'Sparkling water'],
      ['f20', 'easy', '爆米花', 'Popcorn', '棉花糖', 'Cotton candy', '糖苹果', 'Candy apple'],
      ['f21', 'tricky', '布丁', 'Pudding', '慕斯', 'Mousse', '果冻', 'Fruit jelly'],
      ['f22', 'standard', '奶酪', 'Cheese', '黄油', 'Butter', '奶油', 'Cream'],
      ['f23', 'standard', '香菜', 'Cilantro', '小葱', 'Scallion', '韭菜', 'Garlic chives'],
      ['f24', 'standard', '曲奇', 'Cookie', '薄脆饼干', 'Cracker', '威化饼', 'Wafer'],
    ],
    tricky: [
      ['x01', 'tricky', '裁判', 'Referee', '评委', 'Competition judge', '监考员', 'Exam proctor'],
      ['x02', 'tricky', '奖金', 'Bonus', '小费', 'Tip', '压岁钱', 'Lunar New Year gift money'],
      ['x03', 'tricky', '失眠', 'Insomnia', '倒时差', 'Adjusting to jet lag', '熬夜', 'Staying up late'],
      ['x04', 'tricky', '害羞', 'Shyness', '紧张', 'Nervousness', '尴尬', 'Embarrassment'],
      ['x05', 'easy', '打嗝', 'Hiccup', '打喷嚏', 'Sneeze', '打哈欠', 'Yawn'],
      ['x06', 'standard', '瑜伽', 'Yoga', '普拉提', 'Pilates', '拉伸', 'Stretching'],
      ['x07', 'tricky', '装睡', 'Pretending to sleep', '装傻', 'Playing dumb', '装病', 'Faking an illness'],
      ['x08', 'tricky', '相亲', 'Blind date', '面试', 'Job interview', '试镜', 'Audition'],
      ['x09', 'standard', '旁白', 'Narrator', '解说员', 'Commentator', '导游', 'Tour guide'],
      ['x10', 'standard', '外星人', 'Alien', '幽灵', 'Ghost', '雪人怪', 'Yeti'],
      ['x11', 'easy', '超人', 'Superman', '蜘蛛侠', 'Spider-Man', '蝙蝠侠', 'Batman'],
      ['x12', 'standard', '吸血鬼', 'Vampire', '僵尸', 'Zombie', '狼人', 'Werewolf'],
      ['x13', 'tricky', '魔术师', 'Magician', '催眠师', 'Hypnotist', '读心师', 'Mind reader'],
      ['x14', 'tricky', '卧底警察', 'Undercover cop', '侦探', 'Detective', '间谍', 'Spy'],
      ['x15', 'tricky', '灵感', 'Inspiration', '直觉', 'Intuition', '预感', 'Premonition'],
      ['x16', 'standard', '迟到', 'Arriving late', '爽约', 'Standing someone up', '早退', 'Leaving early'],
      ['x17', 'easy', '假发', 'Wig', '假胡子', 'Fake mustache', '假睫毛', 'False eyelashes'],
      ['x18', 'standard', '纹身', 'Tattoo', '胎记', 'Birthmark', '伤疤', 'Scar'],
      ['x19', 'standard', '滤镜', 'Photo filter', '化妆', 'Makeup', '修图', 'Photo retouching'],
      ['x20', 'tricky', '撒谎', 'Lying', '吹牛', 'Bragging', '夸张', 'Exaggerating'],
      ['x21', 'tricky', '做白日梦', 'Daydreaming', '发呆', 'Zoning out', '冥想', 'Meditating'],
      ['x22', 'tricky', '道歉', 'Apology', '借口', 'Excuse', '坦白', 'Confession'],
    ],
    tech: [
      ['t01', 'easy', '私聊', 'Private chat', '群聊', 'Group chat', '视频通话', 'Video call'],
      ['t02', 'easy', '入耳式耳机', 'In-ear headphones', '头戴式耳机', 'Over-ear headphones', '音箱', 'Speaker'],
      ['t03', 'easy', '笔记本电脑', 'Laptop', '平板电脑', 'Tablet', '智能手机', 'Smartphone'],
      ['t04', 'standard', '充电宝', 'Power bank', '充电线', 'Charging cable', '无线充电板', 'Wireless charging pad'],
      ['t05', 'standard', '表情包', 'Reaction image', '表情符号', 'Emoji', '动图', 'Animated GIF'],
      ['t06', 'standard', '短视频', 'Short video', '直播', 'Livestream', '视频博客', 'Video blog'],
      ['t07', 'easy', '电影票', 'Movie ticket', '演唱会门票', 'Concert ticket', '球赛门票', 'Game ticket'],
      ['t08', 'standard', '电视剧', 'TV drama', '真人秀', 'Reality show', '纪录片', 'Documentary'],
      ['t09', 'standard', '小说', 'Novel', '漫画书', 'Comic book', '有声书', 'Audiobook'],
      ['t10', 'standard', '电子宠物', 'Virtual pet', '机器狗', 'Robot dog', '遥控车', 'Remote-control car'],
      ['t11', 'tricky', '撤销', 'Undo', '删除', 'Delete', '重置', 'Reset'],
      ['t12', 'easy', '密码', 'Password', '指纹解锁', 'Fingerprint unlock', '人脸解锁', 'Face unlock'],
      ['t13', 'standard', '静音模式', 'Silent mode', '飞行模式', 'Airplane mode', '勿扰模式', 'Do not disturb mode'],
      ['t14', 'tricky', '截图', 'Screenshot', '录屏', 'Screen recording', '拍照', 'Taking a photo'],
      ['t15', 'easy', '无人机', 'Drone', '直升机', 'Helicopter', '热气球', 'Hot-air balloon'],
      ['t16', 'standard', '电影院', 'Movie theater', '家庭影院', 'Home theater', '露天影院', 'Outdoor cinema'],
      ['t17', 'easy', '钢琴', 'Piano', '吉他', 'Guitar', '小提琴', 'Violin'],
      ['t18', 'standard', '国际象棋', 'Chess', '围棋', 'Go', '跳棋', 'Chinese checkers'],
      ['t19', 'standard', '扑克牌', 'Playing cards', '麻将牌', 'Mahjong tiles', '多米诺骨牌', 'Dominoes'],
      ['t20', 'standard', '剧本杀', 'Murder mystery game', '密室逃脱', 'Escape room', '寻宝游戏', 'Treasure hunt'],
      ['t21', 'standard', '盲盒', 'Blind box', '扭蛋', 'Capsule toy', '福袋', 'Lucky bag'],
      ['t22', 'easy', '鼠标', 'Mouse', '触控板', 'Trackpad', '触控笔', 'Stylus'],
    ],
    places: [
      ['p01', 'easy', '地铁', 'Subway', '公交车', 'Bus', '有轨电车', 'Tram'],
      ['p02', 'easy', '高铁', 'High-speed train', '飞机', 'Airplane', '长途大巴', 'Coach bus'],
      ['p03', 'easy', '海滩', 'Beach', '泳池', 'Swimming pool', '水上乐园', 'Water park'],
      ['p04', 'standard', '图书馆', 'Library', '书店', 'Bookstore', '报刊亭', 'Newsstand'],
      ['p05', 'standard', '咖啡馆', 'Café', '茶馆', 'Teahouse', '果汁吧', 'Juice bar'],
      ['p06', 'easy', '动物园', 'Zoo', '水族馆', 'Aquarium', '植物园', 'Botanical garden'],
      ['p07', 'easy', '过山车', 'Roller coaster', '摩天轮', 'Ferris wheel', '旋转木马', 'Carousel'],
      ['p08', 'standard', '超市', 'Supermarket', '便利店', 'Convenience store', '农贸市场', 'Farmers market'],
      ['p09', 'standard', '医院', 'Hospital', '药店', 'Pharmacy', '诊所', 'Clinic'],
      ['p10', 'standard', '教室', 'Classroom', '会议室', 'Meeting room', '报告厅', 'Lecture hall'],
      ['p11', 'easy', '体育馆', 'Sports arena', '运动场', 'Sports field', '健身房', 'Gym'],
      ['p12', 'easy', '沙漠', 'Desert', '草原', 'Grassland', '雨林', 'Rainforest'],
      ['p13', 'standard', '山顶', 'Mountaintop', '悬崖', 'Cliff', '峡谷', 'Canyon'],
      ['p14', 'standard', '历史博物馆', 'History museum', '美术馆', 'Art museum', '科学馆', 'Science museum'],
      ['p15', 'easy', '机场', 'Airport', '火车站', 'Train station', '客运码头', 'Ferry terminal'],
      ['p16', 'standard', '青年旅舍', 'Youth hostel', '度假村', 'Holiday resort', '民宿', 'Homestay'],
      ['p17', 'standard', '夜市', 'Night market', '商场', 'Shopping mall', '跳蚤市场', 'Flea market'],
      ['p18', 'easy', '理发店', 'Hair salon', '美甲店', 'Nail salon', '水疗中心', 'Spa'],
      ['p19', 'tricky', '自助餐厅', 'Buffet restaurant', '美食广场', 'Food court', '食堂', 'Cafeteria'],
      ['p20', 'tricky', '阳台', 'Balcony', '露台', 'Terrace', '庭院', 'Courtyard'],
    ],
    nature: [
      ['n01', 'easy', '猫', 'Cat', '老虎', 'Tiger', '狮子', 'Lion'],
      ['n02', 'easy', '狗', 'Dog', '狼', 'Wolf', '狐狸', 'Fox'],
      ['n03', 'easy', '大熊猫', 'Giant panda', '北极熊', 'Polar bear', '棕熊', 'Brown bear'],
      ['n04', 'standard', '企鹅', 'Penguin', '海豚', 'Dolphin', '海豹', 'Seal'],
      ['n05', 'easy', '蜜蜂', 'Bee', '蝴蝶', 'Butterfly', '蜻蜓', 'Dragonfly'],
      ['n06', 'easy', '蚊子', 'Mosquito', '苍蝇', 'Fly', '飞蛾', 'Moth'],
      ['n07', 'easy', '兔子', 'Rabbit', '仓鼠', 'Hamster', '豚鼠', 'Guinea pig'],
      ['n08', 'standard', '乌龟', 'Turtle', '蜗牛', 'Snail', '寄居蟹', 'Hermit crab'],
      ['n09', 'easy', '长颈鹿', 'Giraffe', '斑马', 'Zebra', '羚羊', 'Antelope'],
      ['n10', 'standard', '鲨鱼', 'Shark', '鲸鱼', 'Whale', '剑鱼', 'Swordfish'],
      ['n11', 'standard', '鳄鱼', 'Crocodile', '蜥蜴', 'Lizard', '壁虎', 'Gecko'],
      ['n12', 'standard', '孔雀', 'Peacock', '火烈鸟', 'Flamingo', '鹦鹉', 'Parrot'],
      ['n13', 'easy', '太阳', 'Sun', '月亮', 'Moon', '火星', 'Mars'],
      ['n14', 'standard', '雪', 'Snow', '冰雹', 'Hail', '霜', 'Frost'],
      ['n15', 'standard', '瀑布', 'Waterfall', '间歇泉', 'Geyser', '海浪', 'Ocean wave'],
      ['n16', 'tricky', '彩虹', 'Rainbow', '极光', 'Aurora', '海市蜃楼', 'Mirage'],
      ['n17', 'easy', '玫瑰', 'Rose', '郁金香', 'Tulip', '向日葵', 'Sunflower'],
      ['n18', 'standard', '仙人掌', 'Cactus', '芦荟', 'Aloe vera', '龙舌兰', 'Agave'],
      ['n19', 'standard', '地震', 'Earthquake', '台风', 'Typhoon', '洪水', 'Flood'],
      ['n20', 'standard', '流星', 'Shooting star', '人造卫星', 'Artificial satellite', '彗星', 'Comet'],
    ],
  };

  const PAIRS = Object.entries(GROUPS).flatMap(([cat, rows]) =>
    rows.flatMap(([group, difficulty, zhA, enA, zhB, enB, zhC, enC]) => {
      const a = { zh: zhA, en: enA };
      const b = { zh: zhB, en: enB };
      const c = { zh: zhC, en: enC };
      return [
        { id: group, group, cat, difficulty, a, b },
        { id: group + '-ac', group, cat, difficulty, a, b: c },
        { id: group + '-bc', group, cat, difficulty, a: b, b: c },
      ];
    })
  );

  const groupByPairId = new Map(PAIRS.map(pair => [pair.id, pair.group]));

  function validCategory(cat) {
    return CATEGORIES.some(c => c.id === cat) ? cat : 'all';
  }

  function pairsFor(category) {
    const cat = validCategory(category);
    return cat === 'all' ? PAIRS : PAIRS.filter(pair => pair.cat === cat);
  }

  function pickPair(category, usedIds, rng, difficulty) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const categoryPool = pairsFor(category);
    const filtered = categoryPool.filter(pair => pair.difficulty === difficulty);
    const pool = filtered.length ? filtered : categoryPool;
    const history = Array.isArray(usedIds) ? usedIds : [];
    const pairLastPlayed = new Map(history.map((id, index) => [id, index]));
    const freshPairs = pool.filter(pair => !pairLastPlayed.has(pair.id));
    const available = freshPairs.length ? freshPairs : pool;

    // While there are new themes, avoid a different pairing of last game's words.
    // Once every theme has appeared, rotate to the least recently seen theme.
    const lastPlayed = new Map(history.map((id, index) => [groupByPairId.get(id), index]));
    const age = pair => lastPlayed.get(pair.group) ?? -1;
    const oldest = Math.min(...available.map(age));
    const oldestThemes = available.filter(pair => age(pair) === oldest);
    const earliestPair = Math.min(...oldestThemes.map(pair => pairLastPlayed.get(pair.id) ?? -1));
    const candidates = oldestThemes.filter(pair => (pairLastPlayed.get(pair.id) ?? -1) === earliestPair);
    const index = Math.min(candidates.length - 1, Math.floor(rand() * candidates.length));
    return { pair: candidates[index], flipped: rand() >= 0.5 };
  }

  /* Formats a single word entry ({ zh, en }) for display according to wordLang:
     'zh' → 中文, 'en' → English, 'both' → "English · 中文" (or "中文 · English"). */
  function formatWord(entry, wordLang, uiLang) {
    if (!entry) return '';
    const zh = String(entry.zh || '').trim();
    const en = String(entry.en || '').trim();
    if (wordLang === 'zh') return zh || en;
    if (wordLang === 'en') return en || zh;
    if (zh && en && zh.toLowerCase() !== en.toLowerCase()) {
      return uiLang === 'zh' ? `${zh} · ${en}` : `${en} · ${zh}`;
    }
    return zh || en;
  }

  /* Builds a custom pair from user input (works even if only one language is filled). */
  function customPair(civText, spyText) {
    const a = String(civText || '').trim().slice(0, 24);
    const b = String(spyText || '').trim().slice(0, 24);
    if (!a || !b) return null;
    return {
      id: 'custom',
      cat: 'custom',
      a: { zh: a, en: a },
      b: { zh: b, en: b },
    };
  }

  /* Checks if a player accidentally typed their own secret word in a clue. */
  function containsSecret(clue, entry, wordLang) {
    if (!clue || !entry) return false;
    const raw = String(clue).trim();
    if (!raw) return false;
    const lower = raw.toLowerCase();
    const checkZh = wordLang !== 'en' && entry.zh;
    const checkEn = wordLang !== 'zh' && entry.en;
    if (checkZh) {
      const z = String(entry.zh).trim().toLowerCase();
      if (z && lower.includes(z)) return true;
    }
    if (checkEn) {
      const e = String(entry.en).trim().toLowerCase();
      if (e) {
        if (/^[a-z0-9\s-]+$/.test(e)) {
          const esc = e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          if (new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, 'i').test(lower)) return true;
        } else if (lower.includes(e)) {
          return true;
        }
      }
    }
    return false;
  }

  return {
    CATEGORIES,
    PAIRS,
    validCategory,
    pairsFor,
    pickPair,
    formatWord,
    customPair,
    containsSecret,
  };
});
