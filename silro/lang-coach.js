// Practice text only. The questions and the legal answers still come from the bot.
(() => {
  const strings = {};
  function add(lines) {
    for (const line of lines.trim().split('\n')) {
      const [en, ...translations] = line.split('|');
      if (translations.length === 6) strings[en] = translations;
    }
  }
  add(`
Coach|教练|مربی|المدرب|โค้ช|Entrenador|Koç
Opening|开局|آغاز|البداية|ช่วงต้น|Apertura|Açılış
Midgame|中盘|میانه|منتصف اللعب|ช่วงกลาง|Medio juego|Orta oyun
Endgame|残局|پایان|النهاية|ช่วงท้าย|Final|Son oyun
Final round|最后一轮|دور آخر|الجولة الأخيرة|รอบสุดท้าย|Última ronda|Son tur
Game phases|游戏阶段|مراحل بازی|مراحل اللعب|ช่วงของเกม|Fases de juego|Oyun evreleri
First purchases|刚开始购牌|خریدهای اول|المشتريات الأولى|ซื้อไพ่ใบแรก ๆ|Primeras compras|İlk alımlar
Everyone owns 3+ cards|每人至少买了3张牌|همه دست‌کم ۳ کارت دارند|لدى كل لاعب ٣ بطاقات أو أكثر|ทุกคนซื้อไพ่แล้วอย่างน้อย 3 ใบ|Todos tienen 3 cartas o más|Herkesin en az 3 kartı var
Someone has 10+ points|有人达到10分|کسی به ۱۰ امتیاز رسیده|بلغ أحدهم ١٠ نقاط|มีคนได้ 10 แต้มขึ้นไป|Alguien alcanza 10 puntos|Biri 10 puana ulaştı
Now|当前|اکنون|الآن|ตอนนี้|Ahora|Şimdi
Finished|已结束|تمام شد|انتهت|จบแล้ว|Fin|Bitti
Priority?|先选什么？|اولویت؟|الأولوية؟|เน้นอะไร|¿Meta?|Öncelik?
What comes first?|优先考虑什么？|اول چه هدفی داری؟|ما أولويتك؟|เน้นอะไรก่อน|¿Qué priorizas?|Önce neye odaklanırsın?
What now?|下一步？|حالا چه؟|والآن؟|ต่อไปล่ะ|¿Y ahora?|Şimdi?
The table changed. What now?|牌面变了，怎么调整？|وضع عوض شد. حالا چه؟|تغيّر الوضع. ما خطتك؟|กระดานเปลี่ยนแล้ว เอาไงต่อ|Cambió la mesa. ¿Y ahora?|Masa değişti. Şimdi ne yaparsın?
Points|得分|امتیاز|نقاط|แต้ม|Puntos|Puan
Discount|折扣|تخفیف|خصم|ส่วนลด|Descuento|İndirim
Patron|贵族|حامی|نبيل|ผู้อุปถัมภ์|Noble|Soylu
Skip|跳过|رد|تخطّ|ข้าม|Omitir|Geç
History|记录|تاریخچه|السجل|ประวัติ|Historial|Geçmiş
Move history|行动记录|تاریخچهٔ حرکت‌ها|سجل الحركات|ประวัติการเล่น|Historial de jugadas|Hamle geçmişi
Practice hints|练习提示|راهنمای تمرین|تلميحات التدريب|คำใบ้ฝึกเล่น|Pistas de práctica|Alıştırma ipuçları
Show practice questions and a Hint shortcut.|显示练习问题和顶部提示按钮。|نمایش پرسش‌های تمرینی و میان‌بر راهنما.|عرض أسئلة التدريب واختصار التلميح.|แสดงคำถามฝึกเล่นและปุ่มลัดคำใบ้|Muestra preguntas de práctica y un acceso a Pista.|Alıştırma sorularını ve ipucu kısayolunu göster.
Get a hint|获取提示|راهنمایی بگیر|احصل على تلميح|ขอคำใบ้|Pedir una pista|İpucu al
Turn on practice hints|开启练习提示|فعال‌کردن راهنمای تمرین|تفعيل تلميحات التدريب|เปิดคำใบ้ฝึกเล่น|Activar pistas de práctica|Alıştırma ipuçlarını aç
Turn off practice hints|关闭练习提示|بستن راهنمای تمرین|إيقاف تلميحات التدريب|ปิดคำใบ้ฝึกเล่น|Desactivar pistas de práctica|Alıştırma ipuçlarını kapat
Turn on coach|开启教练|فعال‌کردن مربی|تفعيل المدرب|เปิดโค้ช|Activar entrenador|Koçu aç
Turn off coach|关闭教练|بستن مربی|إيقاف المدرب|ปิดโค้ช|Desactivar entrenador|Koçu kapat
Hint|提示|راهنما|تلميح|คำใบ้|Pista|İpucu
Move hint|走法提示|راهنمای حرکت|تلميح للحركة|คำใบ้ตานี้|Jugada sugerida|Hamle ipucu
Simple example|简单示例|مثال ساده|مثال بسيط|ตัวอย่างง่าย ๆ|Ejemplo sencillo|Basit örnek
One possible route|一种走法|یک مسیر ممکن|مسار ممكن|แนวทางหนึ่ง|Una ruta posible|Olası bir yol
Back to board|返回棋盘|بازگشت به صفحه|العودة للوحة|กลับกระดาน|Volver al tablero|Tahtaya dön
Show move|查看走法|نمایش حرکت|عرض الحركة|ดูวิธีเล่น|Ver jugada|Hamleyi gör
Show on board|在棋盘上看|نمایش روی صفحه|عرض على اللوحة|ดูบนกระดาน|Ver en el tablero|Tahtada göster
Play move|按此操作|اجرای حرکت|العب الحركة|เล่นตามนี้|Jugar|Hamleyi oyna
Play anyway|仍然这样走|به هر حال بازی کن|العب رغم ذلك|เล่นต่อไป|Jugar igual|Yine de oyna
Back to review|返回复盘|بازگشت به مرور|العودة للمراجعة|กลับไปทบทวน|Volver al análisis|İncelemeye dön
Retry move|重走这步|تلاش دوباره|أعد المحاولة|ลองอีกครั้ง|Reintentar|Tekrar dene
Your move|你的走法|حرکت تو|حركتك|ตาของคุณ|Tu jugada|Hamlen
Another option|另一种走法|گزینهٔ دیگر|خيار آخر|อีกทางเลือก|Otra opción|Başka bir seçenek
Coach this move|分析这步|بررسی حرکت|حلّل الحركة|วิเคราะห์ตานี้|Analizar jugada|Hamleyi incele
Right.|答对了。|درست است.|صحيح.|ถูกต้อง|Correcto.|Doğru.
Covered|已够|کافی است|متوفر|พอแล้ว|Cubierto|Yeterli
Before Silk|未算丝绸|بدون ابریشم|قبل الحرير|ก่อนใช้ผ้าไหม|Sin contar Seda|İpek hariç
Still needed|还缺|هنوز لازم است|ما ينقصك|ยังขาด|Falta|Eksik
Wild in hand|手中万能币|جایگزین در دست|البديل في يدك|ตัวแทนในมือ|Comodines en mano|Eldeki joker
Wild|万能币|جایگزین|بديل|ตัวแทน|Comodín|Joker
Missing|还缺|کمبود|ينقصك|ขาด|Falta|Eksik
You’d hold|你将持有|خواهی داشت|سيكون لديك|คุณจะมี|Tendrías|Elinde olacak
Prices after discounts|折后价格|قیمت پس از تخفیف|السعر بعد الخصم|ราคาหลังหักส่วนลด|Coste con descuentos|İndirimli fiyatlar
Take goods|拿货|کالا بردار|خذ بضائع|หยิบสินค้า|Tomar bienes|Mal al
Pass this turn|跳过这回合|این نوبت را رد کن|تخطَّ هذا الدور|ผ่านตานี้|Pasar turno|Sıranı geç
You pay|你支付|می‌پردازی|تدفع|คุณจ่าย|Pagas|Ödediğin
Nothing|免费|هیچ|لا شيء|ฟรี|Nada|Ücretsiz
Same time|一样快|برابر|المدة نفسها|เท่ากัน|Igual|Aynı sürede
Slower|更慢|کندتر|أبطأ|ช้ากว่า|Más lento|Daha yavaş
Faster|更快|سریع‌تر|أسرع|เร็วกว่า|Más rápido|Daha hızlı
A double|拿两个同色|دوتای هم‌رنگ|قطعتان بلون واحد|หยิบคู่|Dos del mismo|Aynı renkten iki
Yes|是|بله|نعم|ใช่|Sí|Evet
No|否|نه|لا|ไม่|No|Hayır
Your opponent|对手|حریفت|خصمك|คู่แข่ง|Tu rival|Rakibin
your opponent|对手|حریفت|خصمك|คู่แข่ง|tu rival|rakibin
your rival|对手|حریفت|خصمك|คู่แข่ง|tu rival|rakibin
Which scoring card does this move bring closer?|这步让你更接近哪张得分牌？|این حرکت تو را به کدام کارت امتیازی نزدیک می‌کند؟|أي بطاقة نقاط تقرّبك منها هذه الحركة؟|ตานี้ช่วยให้ใกล้ซื้อไพ่ทำแต้มใบไหน|¿Qué carta con puntos te acerca esta jugada?|Bu hamle hangi puan kartına yaklaştırır?
Can you beat a rival to your target, or is it worth reserving?|能抢先买到吗？值得预留吗？|زودتر می‌خری یا بهتر است رزرو کنی؟|هل تسبق خصمك أم يستحق الأمر حجز البطاقة؟|จะซื้อทันคู่แข่งหรือควรจองไว้|¿Llegas antes o conviene reservar?|Rakibinden önce alabilir misin, yoksa ayırmalı mısın?
Count the turns to collect goods and buy a card. If two cards take the same time, aim for more points.|算上拿货和买牌的回合。耗时相同就选分高的。|نوبت‌های جمع‌آوری و خرید را بشمار. اگر برابرند امتیاز بیشتر را بگیر.|احسب أدوار الجمع والشراء. عند تساوي المدة فضّل النقاط الأكثر.|นับตาหยิบสินค้าและซื้อ ถ้าใช้เวลาเท่ากันให้เลือกแต้มสูงกว่า|Cuenta los turnos de recoger y comprar. A igual tiempo, busca más puntos.|Toplama ve satın alma hamlelerini say. Aynı sürede daha çok puan hedefle.
Count the turns to two big buys. Reserve a target if a rival can get there first.|算算两张高分牌各要几回合。对手能抢先，就考虑预留。|نوبت‌های دو خرید بزرگ را بشمار. اگر حریف جلو می‌افتد رزرو کن.|احسب أدوار شراء بطاقتين كبيرتين. احجز هدفك إذا سبقك خصمك إليه.|นับตาที่ต้องใช้ซื้อไพ่ใหญ่สองใบ จองไว้ถ้าคู่แข่งจะถึงก่อน|Cuenta los turnos para dos compras grandes. Reserva si un rival llega antes.|İki büyük alım için hamleleri say. Rakip önce alabiliyorsa kartı ayır.
Count patron points and check who can still reply. Fewer purchases break a tie.|算上贵族分，看看谁还能行动。同分时买牌少的赢。|امتیاز حامی و نوبت‌های باقی را حساب کن. در تساوی خرید کمتر برنده است.|احسب نقاط النبلاء ومن بقي له دور. عند التعادل يفوز الأقل شراءً.|รวมแต้มผู้อุปถัมภ์ ดูว่าใครยังเล่นได้ แต้มเท่ากันคนซื้อไพ่น้อยกว่าชนะ|Suma los nobles y mira quién puede responder. Desempata quien compró menos.|Soylu puanlarını ekle ve kimin sırası kaldığına bak. Eşitlikte daha az kart alan kazanır.
`);
  add(`
Can you beat the lead now?|现在能反超吗？|می‌توانی جلو بیفتی؟|هل تتصدر الآن؟|ตอนนี้แซงได้ไหม|¿Puedes adelantar ahora?|Şimdi öne geçebilir misin?
Who gets a reply if you finish?|你达标后谁还能行动？|بعد از تو چه کسی نوبت دارد؟|من سيلعب بعد إنهائك؟|ถ้าจบ ใครยังเล่นต่อได้|¿Quién juega si cierras?|Bitirirsen kim oynayabilir?
You act last.|你最后行动。|تو آخری.|أنت الأخير.|คุณเล่นคนสุดท้าย|Juegas al final.|Son sıra sende.
Count possible patron points before comparing scores.|先加上可能获得的贵族分再比较。|امتیاز احتمالی حامی را هم حساب کن.|أضف نقاط النبلاء المحتملة قبل المقارنة.|รวมแต้มผู้อุปถัมภ์ที่อาจได้ก่อนเทียบ|Suma posibles nobles antes de comparar.|Karşılaştırmadan önce olası soylu puanlarını ekle.
One player still has a turn.|还有一人能行动。|یک نفر هنوز نوبت دارد.|بقي دور للاعب واحد.|เหลืออีกหนึ่งคน|Queda un jugador por jugar.|Bir kişinin daha sırası var.
Can a market block stop the finish?|抢走明牌能阻止对手达标吗？|گرفتن کارت بازار جلوی پایان را می‌گیرد؟|هل يمنع أخذ بطاقة من السوق النهاية؟|ตัดไพ่ตลาดแล้วหยุดเขาได้ไหม|¿Basta quitar una carta del mercado?|Pazardaki kartı almak yeter mi?
Check public reservations and patron points. Taking a market card can’t remove a reservation.|看看公开的预留牌和贵族分。抢明牌挡不住预留牌。|رزروهای آشکار و امتیاز حامی را ببین. کارت بازار رزرو را حذف نمی‌کند.|راجع الحجوزات المكشوفة والنبلاء. أخذ بطاقة السوق لا يلغي الحجز.|ดูไพ่จองที่เปิดเผยและแต้มผู้อุปถัมภ์ หยิบจากตลาดตัดไพ่จองไม่ได้|Revisa reservas visibles y nobles. Quitar una carta del mercado no anula una reserva.|Açık ayrılan kartlara ve soylulara bak. Pazardan almak ayrılan kartı engellemez.
Would one block be enough?|挡一张就够了吗？|یک سد کافی است؟|هل يكفي منع بطاقة واحدة؟|ตัดใบเดียวพอไหม|¿Basta un bloqueo?|Bir kartı engellemek yeter mi?
Who can finish next?|谁下一手能达标？|چه کسی می‌تواند تمام کند؟|من يستطيع الإنهاء الآن؟|ใครจบเกมได้ในตาถัดไป|¿Quién puede cerrar ahora?|Kim bitirebilir?
How can you close the gap?|怎么补齐分差？|چطور فاصله را کم کنی؟|كيف تعوّض الفارق؟|จะไล่แต้มอย่างไร|¿Cómo recortas la distancia?|Farkı nasıl kapatırsın?
Count each purchase as a turn, even when it’s free.|每次买牌都花一回合，免费也一样。|هر خرید حتی رایگان یک نوبت است.|كل شراء يستهلك دورًا حتى لو كان مجانيًا.|ซื้อไพ่ฟรีก็ใช้หนึ่งตา|Cada compra cuesta un turno, incluso gratis.|Ücretsiz olsa bile her alım bir hamle.
Is it time to block or score?|该拦对手还是得分？|سد کنی یا امتیاز بگیری؟|هل تمنع أم تسجّل؟|จะตัดไพ่หรือทำแต้ม|¿Bloquear o puntuar?|Engel mi, puan mı?
Compare your fastest score before spending a turn blocking.|花回合拦人前，先算自己最快几步得分。|پیش از سد کردن سریع‌ترین راه امتیاز را بسنج.|قارن أسرع طريق للنقاط قبل أن تنفق دورًا للمنع.|เทียบทางทำแต้มเร็วสุดก่อนเสียตาตัดไพ่|Antes de bloquear, calcula tu vía más rápida para puntuar.|Engellemeden önce en hızlı puan yoluna bak.
Can one take open two buys?|拿一次货能买得起两种牌吗？|یک برداشت، دو گزینهٔ خرید؟|هل يتيح جمع واحد خيارين؟|หยิบครั้งเดียวซื้อได้สองแบบไหม|¿Una recogida, dos opciones?|Tek toplama, iki seçenek mi?
Find two scoring cards you could pay for with the same hand next turn. Either can be your backup.|找两张得分牌，下回合用同一手币就能任选一张。另一张留作备选。|دو کارت امتیازی پیدا کن که نوبت بعد با همین دست بتوانی یکی را بخری. دیگری جایگزین است.|جد بطاقتي نقاط تستطيع شراء إحداهما باليد نفسها في الدور المقبل. الأخرى بديلك.|หาไพ่ทำแต้มสองใบที่ตาหน้าใช้เหรียญชุดเดียวกันเลือกซื้อได้ เผื่อเสียใบหนึ่งไป|Busca dos cartas con puntos que puedas pagar con la misma mano el próximo turno. Si pierdes una, queda la otra.|Sonraki hamlede aynı taşlarla alabileceğin iki puan kartı bul. Biri giderse diğeri kalır.
Which color runs short?|哪种颜色不够？|کدام رنگ کم می‌آید؟|أي لون ينقص؟|สีไหนไม่พอ|¿Qué color falta?|Hangi renk yetmiyor?
A reserve protects the card and gives you one wild Silk. Count the buy as a second turn.|预留能锁定这张牌，还能拿一枚万能丝绸。下回合再买，一共两回合。|رزرو، کارت را برایت نگه می‌دارد و یک ابریشم جایگزین می‌دهد. خرید یک نوبت دیگر می‌برد.|الحجز يضمن لك البطاقة ويمنحك حريرًا يعوّض أي سلعة. الشراء يستغرق دورًا ثانيًا.|จองเพื่อเก็บไพ่ไว้และรับผ้าไหมที่ใช้แทนสินค้าได้ 1 เหรียญ ซื้อในตาถัดไป รวม 2 ตา|Reservar te asegura la carta y te da una Seda comodín. Comprarla lleva otro turno.|Ayırtınca kart senin için saklanır ve bir joker İpek alırsın. Satın almak ikinci hamlendir.
Check each price after discounts. Add your tokens to the bank and count the wild tokens in your hand once.|先减掉折扣。把手里的币和库存相加，手里的万能币只算一次。|قیمت‌ها را پس از تخفیف ببین. مهره‌هایت را با بانک جمع کن و هر مهرهٔ جایگزین دستت را یک بار بشمار.|احسب الأسعار بعد الخصومات. اجمع ما بيدك مع المخزون واحسب كل قطعة بديلة بيدك مرة واحدة.|ดูราคาหลังหักส่วนลด รวมเหรียญในมือกับกองกลาง นับเหรียญแทนสีในมือแค่ครั้งเดียว|Mira cada coste con descuentos. Suma tus fichas a la reserva y cuenta cada comodín de tu mano una sola vez.|İndirimli fiyatlara bak. Taşlarını bankadakilere ekle ve elindeki jokerleri bir kez say.
Which color do rivals need?|对手缺哪种颜色？|رقبا کدام رنگ را می‌خواهند؟|أي لون يحتاجه الخصوم؟|คู่แข่งต้องการสีไหน|¿Qué color necesitan tus rivales?|Rakipler hangi rengi istiyor?
Look for a single token or a stack just big enough for one pair. Which scoring cards need that color?|找只剩一枚或只够拿一次双币的颜色。哪些得分牌要这种颜色？|رنگی با یک مهره یا فقط یک برداشت دوتایی پیدا کن. کدام کارت‌های امتیازی آن را می‌خواهند؟|ابحث عن لون بقيت منه قطعة أو يمكن أخذ زوج منه مرة واحدة فقط. أي بطاقات نقاط تحتاجه؟|หาสีที่เหลือเหรียญเดียวหรือหยิบคู่ได้แค่ครั้งเดียว ไพ่ทำแต้มใบไหนต้องใช้สีนั้น|Busca un color con una sola ficha o que permita tomar un solo par. ¿Qué cartas con puntos lo piden?|Tek taş kalan veya yalnız bir kez çift alınabilen renge bak. Hangi puan kartları o rengi istiyor?
What could a rival score now?|对手现在能得几分？|حریف الان چند امتیاز می‌گیرد؟|كم يسجّل خصم الآن؟|คู่แข่งทำได้กี่แต้มตอนนี้|¿Cuánto puede sumar un rival?|Rakip şimdi kaç puan alabilir?
Check market cards they can already afford. Include any patron they earn.|看对手现在买得起的明牌，算上能拿到的贵族分。|کارت‌های بازار را که حریف می‌تواند بخرد ببین. امتیاز حامی را هم حساب کن.|راجع بطاقات السوق التي يقدر الخصم على شرائها الآن. أضف نقاط أي نبيل يناله.|ดูไพ่ตลาดที่คู่แข่งซื้อได้ตอนนี้ รวมแต้มผู้อุปถัมภ์ด้วย|Mira las cartas del mercado que ya puede pagar. Suma los nobles que consiga.|Pazarda alabileceği kartlara bak. Kazanacağı soyluyu da say.
How close is a patron?|离贵族还差几张？|چقدر تا حامی مانده؟|كم ينقصك لنيل نبيل؟|อีกเท่าไรถึงได้ผู้อุปถัมภ์|¿Cuánto falta para un noble?|Soyluya ne kadar kaldı?
Count missing permanent discounts. Check whether those purchases would also score points.|数数还缺几个永久折扣。买它们能顺便得分吗？|تخفیف‌های دائمی لازم را بشمار. خریدشان امتیاز هم دارد؟|احسب الخصومات الدائمة الناقصة. هل تسجّل تلك المشتريات نقاطًا أيضًا؟|นับส่วนลดถาวรที่ขาด ซื้อไพ่เหล่านั้นได้แต้มด้วยไหม|Cuenta los descuentos permanentes que faltan. ¿Esas compras también puntúan?|Eksik kalıcı indirimleri say. Bu alımlar puan da getirir mi?
Will a discount save a turn?|折扣能省一回合吗？|تخفیف یک نوبت کم می‌کند؟|هل يوفّر الخصم دورًا؟|ส่วนลดช่วยประหยัดตาไหม|¿Ahorras un turno con el descuento?|İndirim bir hamle kazandırır mı?
Which discount helps most?|哪种折扣用处最大？|کدام تخفیف بیشتر کمک می‌کند؟|أي خصم يفيد أكثر؟|ส่วนลดไหนช่วยได้มากสุด|¿Qué descuento ayuda más?|En faydalı indirim hangisi?
Count how many scoring cards each color still makes cheaper after your discounts.|先扣掉现有折扣，再数各颜色还能让几张得分牌降价。|پس از تخفیف‌های فعلی بشمار هر رنگ چند کارت امتیازی را ارزان‌تر می‌کند.|بعد خصوماتك الحالية، عدّ بطاقات النقاط التي يخفض كل لون كلفتها.|หักส่วนลดที่มีแล้วนับว่าแต่ละสียังลดราคาไพ่ทำแต้มได้กี่ใบ|Tras tus descuentos, cuenta cuántas cartas con puntos abarata cada color.|Mevcut indirimlerden sonra her rengin kaç puan kartını ucuzlattığını say.
Can you score and keep Silk?|能得分又留住丝绸吗？|با حفظ ابریشم امتیاز می‌گیری؟|هل تسجّل وتحتفظ بالحرير؟|ทำแต้มโดยเก็บผ้าไหมไว้ได้ไหม|¿Puedes puntuar y guardar Seda?|İpeği saklayıp puan alır mısın?
Compare your best buy with Silk and your best buy without it.|比较用丝绸和不用丝绸，买牌分别最多能得几分。|بهترین خرید با ابریشم و بدون آن را مقایسه کن.|قارن أفضل شراء بالحرير وأفضل شراء من دونه.|เทียบแต้มสูงสุดที่ซื้อได้เมื่อใช้และไม่ใช้ผ้าไหม|Compara tu mejor compra con Seda y sin ella.|İpek kullanarak ve kullanmadan yapabileceğin en iyi alımları karşılaştır.
Check affordable cards and your reserves.|看买得起的牌，别漏了预留牌。|کارت‌های قابل خرید و رزروهایت را ببین.|راجع ما يمكنك شراؤه وبطاقاتك المحجوزة.|ดูไพ่ที่ซื้อได้รวมทั้งไพ่จอง|Revisa las cartas que puedes pagar y tus reservas.|Alabileceğin ve ayırdığın kartlara bak.
Subtract discounts and your tokens.|减去折扣和手里的币。|تخفیف‌ها و مهره‌هایت را کم کن.|اطرح الخصومات وقطعك.|หักส่วนลดและเหรียญในมือ|Resta tus descuentos y fichas.|İndirimlerini ve taşlarını çıkar.
A pair needs at least 4 in stock.|库存至少有4枚才能拿一对。|برای برداشتن جفت، بانک باید حداقل ۴ مهره از آن رنگ داشته باشد.|لأخذ زوج يلزم وجود ٤ قطع من اللون على الأقل.|หยิบคู่ได้เมื่อสีนั้นเหลืออย่างน้อย 4 เหรียญ|Para tomar un par deben quedar al menos 4.|Çift almak için en az 4 taş kalmalı.
Buying takes another turn.|买牌还要一回合。|خرید یک نوبت دیگر می‌خواهد.|يلزم دور آخر للشراء.|ซื้อใช้เพิ่มอีกหนึ่งตา|Comprar cuesta otro turno.|Alım bir hamle daha alır.
Which colors can you collect together?|哪些颜色能一起拿？|کدام رنگ‌ها را با هم برمی‌داری؟|أي ألوان تجمعها معًا؟|สีไหนหยิบพร้อมกันได้|¿Qué colores puedes tomar juntos?|Hangi renkleri birlikte toplayabilirsin?
Add a turn to buy.|再加一回合买牌。|برای خرید یک نوبت اضافه کن.|أضف دورًا للشراء.|บวกอีกหนึ่งตาเพื่อซื้อ|Suma un turno para comprar.|Alım için bir hamle ekle.
Divide printed points by turns. Both counts include the buy. Assume the cards and goods stay available.|牌面分数除以回合数。两种都已算入买牌的回合，假设牌和货都还在。|امتیاز روی کارت را بر تعداد نوبت‌ها تقسیم کن. هر دو شامل خریدند. فرض کن کارت‌ها و کالاها می‌مانند.|اقسم النقاط المطبوعة على عدد الأدوار. كلاهما يشمل الشراء. افترض بقاء البطاقات والبضائع.|หารแต้มบนไพ่ด้วยจำนวนตา ทั้งคู่รวมตาซื้อแล้ว สมมติว่าไพ่และสินค้ายังอยู่|Divide los puntos impresos entre los turnos. Ambos incluyen la compra. Supón que siguen disponibles las cartas y los bienes.|Karttaki puanı hamle sayısına böl. İkisine de alım dahil. Kart ve malların kaldığını varsay.
`);
  add(`
Can you finish this turn?|这回合能达标吗？|این نوبت تمام می‌کنی؟|هل تنهي هذا الدور؟|ตานี้จบได้ไหม|¿Puedes cerrar este turno?|Bu hamlede bitirir misin?
Can you catch the leader?|能追上第一名吗？|به نفر اول می‌رسی؟|هل تلحق بالمتصدر؟|ตามผู้นำทันไหม|¿Alcanzas al líder?|Lidere yetişir misin?
Could someone finish before you?|有人能抢先达标吗？|کسی زودتر تمام می‌کند؟|هل ينهي أحد قبلك؟|ใครจบก่อนคุณได้ไหม|¿Pueden cerrar antes que tú?|Biri önce bitirebilir mi?
Count the points from one purchase and any patron it earns. Check who still gets a turn.|算一张牌加贵族能得几分，再看谁还能行动。|امتیاز یک خرید و حامی‌اش را بشمار. چه کسی نوبت دارد؟|احسب نقاط شراء واحد ونبيله. من بقي له دور؟|รวมแต้มซื้อหนึ่งใบกับผู้อุปถัมภ์ ดูว่าใครยังมีตา|Suma una compra y su noble. Mira quién sigue.|Bir alım ve soylunun puanlarını say. Kimin sırası kaldı?
You can win now|现在就能赢|الان می‌توانی ببری|يمكنك الفوز الآن|ชนะได้ตอนนี้|Puedes ganar ya|Şimdi kazanabilirsin
One move from losing|再走一步就可能输|یک حرکت تا باخت|حركة واحدة قبل الخسارة|อีกตาอาจแพ้|A una jugada de perder|Kaybetmeye bir hamle
Your last turn|你的最后一手|آخرین نوبت تو|دورك الأخير|ตาสุดท้ายของคุณ|Tu último turno|Son hamlen
Nobody gets another turn.|没人再有回合。|نوبت دیگری نیست.|لا دور آخر لأحد.|ไม่มีใครได้เล่นอีก|No quedan turnos.|Başka sıra yok.
They win the tie with fewer purchases.|对方买牌更少，同分获胜。|حریف با خرید کمتر می‌برد.|يفوز الخصم عند التعادل بمشتريات أقل.|คู่แข่งชนะเพราะซื้อน้อยกว่า|Gana el empate por comprar menos.|Daha az kartla eşitliği kazanır.
Which good is missing from both?|两张牌都缺哪种货？|هر دو چه کم دارند؟|ما الذي ينقص البطاقتين؟|ทั้งสองใบขาดสินค้าอะไร|¿Qué bien falta en ambas?|İkisinde hangi mal eksik?
How many turns would it take?|共需几回合？|چند نوبت لازم است؟|كم دورًا يلزم؟|ใช้กี่ตา|¿Cuántos turnos necesitas?|Kaç hamle gerekir?
Count permanent discounts only.|只算永久折扣。|فقط تخفیف دائمی را بشمار.|احسب الخصومات الدائمة فقط.|นับเฉพาะส่วนลดถาวร|Cuenta solo descuentos permanentes.|Sadece kalıcı indirimleri say.
Count both purchases on the detour.|绕路要算两次买牌。|هر دو خرید مسیر را بشمار.|احسب عمليتي الشراء في المسار البديل.|นับการซื้อทั้งสองครั้ง|Cuenta las dos compras del desvío.|Diğer yolda iki alımı da say.
Check the bank and your hand.|看看库存和手里的币。|بانک و دستت را ببین.|راجع المخزون ويدك.|ดูกองกลางและในมือ|Mira la reserva y tu mano.|Bankaya ve eline bak.
Which good helps both cards?|哪种货两张牌都用得上？|کدام کالا به هر دو کمک می‌کند؟|أي بضاعة تفيد البطاقتين؟|สินค้าไหนช่วยทั้งสองใบ|¿Qué bien ayuda con ambas cartas?|Hangi mal iki karta da yarar?
Their best market buy right now, including patrons.|算上贵族，看对手现在买明牌最多得几分。|بهترین خرید بازار با حامی را بشمار.|أفضل شراء متاح من السوق مع النبلاء.|รวมแต้มผู้อุปถัมภ์ในการซื้อจากตลาดที่ดีที่สุด|Su mejor compra del mercado, con nobles.|Soylular dahil en iyi pazar alımına bak.
Most points you can add now?|现在最多能加几分？|الان حداکثر چند امتیاز می‌گیری؟|ما أقصى نقاط تضيفها الآن؟|ตอนนี้เพิ่มได้มากสุดกี่แต้ม|¿Cuánto puedes sumar ahora?|Şimdi en çok kaç puan alırsın?
Include any patron you earn.|算上能获得的贵族。|حامی را هم حساب کن.|أضف أي نبيل تناله.|รวมผู้อุปถัมภ์ที่ได้|Incluye los nobles que consigas.|Kazandığın soyluyu ekle.
Check printed points only, including your reserves.|只看牌面分数，包括预留牌。|فقط امتیاز چاپی را ببین، حتی رزروها.|احسب النقاط المطبوعة فقط مع الحجوزات.|ดูแต้มบนไพ่เท่านั้น รวมไพ่จอง|Solo puntos impresos, también de tus reservas.|Ayrılanlar dahil sadece basılı puanları say.
Which discount helps more Tier III cards?|哪种折扣能帮到更多三级牌？|کدام تخفیف برای کارت‌های بیشتری از ردهٔ III مفید است؟|أي خصم يفيد بطاقات أكثر من المستوى III؟|ส่วนลดไหนช่วยไพ่ระดับ III ได้มากกว่า|¿Qué descuento ayuda a más cartas de nivel III?|Hangi indirim daha çok III. seviye karta yarar?
Count prices it still reduces.|只算还能降价的牌。|قیمت‌هایی را بشمار که هنوز کم می‌کند.|عدّ البطاقات التي لا يزال يخفض كلفتها.|นับราคาที่ยังลดได้|Cuenta los costes que aún reduce.|Hâlâ ucuzlattığı kartları say.
Count only the 10-token limit.|只考虑10枚币的上限。|فقط سقف ۱۰ مهره را در نظر بگیر.|راعِ فقط حدّ ١٠ قطع.|คิดแค่ขีดจำกัด 10 เหรียญ|Solo cuenta el límite de 10 fichas.|Sadece 10 taş sınırını düşün.
No single card is worth that much.|单张牌不够。|یک کارت کافی نیست.|لا تكفي بطاقة واحدة.|ใบเดียวไม่พอ|Una sola carta no basta.|Tek kart yetmez.
Assume the card and goods stay available.|假设牌和货都还在。|فرض کن کارت و کالا می‌مانند.|افترض بقاء البطاقة والبضائع.|สมมติว่าไพ่และสินค้ายังอยู่|Supón que quedan la carta y los bienes.|Kart ve malların kaldığını varsay.
One Silk covers the missing token.|一枚丝绸能补缺。|یک ابریشم کمبود را جبران می‌کند.|قطعة حرير تسد النقص.|ผ้าไหมหนึ่งเหรียญแทนส่วนที่ขาดได้|Una Seda cubre lo que falta.|Bir İpek açığı kapatır.
`);
  const patterns = [];
  function rules(lines) {
    for (const line of lines.trim().split('\n')) {
      const [source,...values] = line.split('|');
      // $1, $2, … are full text spans like a card label or a quantity.
      const escaped = source.replace(/[.*+?^{}()[\]\\]/g, '\\$&').replace(/\$\d/g,'(.+?)');
      patterns.push([new RegExp('^'+escaped+'$'),values]);
    }
  }
  rules(`
Which $1-point card is one token short?|哪张$1分牌只差一枚筹码？|برای کدام کارت $1 امتیازی فقط یک مهره کم داری؟|أي بطاقة بقيمة $1 نقاط تنقصك لشرائها قطعة واحدة؟|ใบไหนให้ $1 แต้มและขาดแค่เหรียญเดียว|¿Para qué carta de $1 puntos te falta solo una ficha?|Hangi $1 puanlık karta tek pulun eksik?
Directly, $1 + 1 buy.|直接买，$1＋1次买牌。|مستقیم، $1 + یک خرید.|مباشرةً، $1 + شراء واحد.|ซื้อโดยตรง $1 + ซื้อ 1 ครั้ง|Directo, $1 + 1 compra.|Doğrudan, $1 + 1 alım.
Discount first, $1 + 2 buys.|先拿折扣，$1＋2次买牌。|اول تخفیف، $1 + دو خرید.|الخصم أولًا، $1 + عمليتا شراء.|เอาส่วนลดก่อน $1 + ซื้อ 2 ครั้ง|Con descuento, $1 + 2 compras.|Önce indirim, $1 + 2 alım.
How many takes for $1?|要拿几次货才能得$1？|برای $1 چند برداشت لازم است؟|كم مرة تجمع لنيل $1؟|หยิบกี่ครั้งถึงได้ $1|¿Cuántas recogidas para $1?|$1 için kaç kez toplarsın?
Can $1 points be as fast as $2?|拿$1分能和$2分一样快吗？|می‌شود $1 امتیاز را به سرعت $2 گرفت؟|هل تكسب $1 نقاط بسرعة $2؟|ทำ $1 แต้มเร็วเท่า $2 ได้ไหม|¿Ganas $1 puntos tan rápido como $2?|$1 puanı $2 kadar hızlı alır mısın?
Both fit $1 + 1 buy if supplies last.|若库存够，两种都是$1＋1次买牌。|اگر کالا بماند هر دو با $1 + یک خرید ممکن‌اند.|كلاهما ممكن في $1 + شراء واحد إذا بقي المخزون.|ถ้าของยังพอ ทั้งคู่ใช้ $1 + ซื้อ 1 ครั้ง|Si hay existencias, ambas usan $1 + 1 compra.|Stok yeterse ikisi de $1 + 1 alım.
How fast can you score $1?|最快几回合能得$1？|چقدر سریع $1 می‌گیری؟|ما أسرع طريقة لنيل $1؟|ทำ $1 ได้เร็วแค่ไหน|¿En cuánto consigues $1?|$1 ne kadar sürer?
One price needs $1, another needs $2.|一张要$1，另一张要$2。|یکی $1 و دیگری $2 لازم دارد.|تحتاج بطاقة إلى $1 والأخرى إلى $2.|ใบหนึ่งใช้ $1 อีกใบใช้ $2|Una carta requiere $1 y otra $2.|Biri $1, diğeri $2 gerektirir.
$1 in $2 or $3 in $4?|$2拿$1，还是$4回合拿$3分？|$1 در $2 یا $3 در $4؟|$1 في $2 أم $3 في $4؟|$1 ใน $2 หรือ $3 ใน $4|¿$1 en $2 o $3 en $4?|$2 ile $1 mı, $4 ile $3 mü?
Coach. $1|教练。$1|مربی. $1|المدرب. $1|โค้ช $1|Entrenador. $1|Koç. $1
Coach · $1|教练 · $1|مربی · $1|المدرب · $1|โค้ช · $1|Entrenador · $1|Koç · $1
Round $1 · Leading score $2 · Goal $3|第$1轮 · 领先$2分 · 目标$3|دور $1 · پیشتاز $2 · هدف $3|جولة $1 · الصدارة $2 · الهدف $3|รอบ $1 · นำ $2 · เป้า $3|Ronda $1 · Líder $2 · Meta $3|Tur $1 · Lider $2 · Hedef $3
Someone reaches $1|有人达到$1分|کسی به $1 رسیده|بلغ أحدهم $1|มีคนถึง $1|Alguien alcanza $1|Biri $1 puana ulaştı
Find two ways to reach $1 so a single block can’t stop you.|找两条达到$1分的路，免得被一招堵死。|دو راه برای رسیدن به $1 پیدا کن تا یک سد کافی نباشد.|جد طريقين لبلوغ $1 كي لا يوقفك منع واحد.|หาสองทางไปถึง $1 เผื่อทางหนึ่งถูกตัด|Busca dos vías a $1 por si bloquean una.|Biri engellenirse diye $1 için iki yol bul.
The lead is $1. Count patron points and check who wins a tie on purchases.|领先者$1分。加上贵族分，同分比谁买牌少。|پیشتاز $1 دارد. حامی و خرید کمتر در تساوی را حساب کن.|الصدارة $1. احسب النبلاء والأقل شراء عند التعادل.|ผู้นำมี $1 รวมแต้มผู้อุปถัมภ์และดูว่าใครซื้อน้อยกว่า|El líder tiene $1. Suma nobles y revisa el desempate por compras.|Lider $1 puanda. Soyluları ve eşitlikte alım sayısını kontrol et.
$1 players still have a turn each.|还有$1人各有一回合。|هنوز $1 نفر نوبت دارند.|بقي دور لكل من $1 لاعبين.|ยังเหลืออีก $1 คน คนละหนึ่งตา|Aún juegan $1 personas.|$1 kişi daha oynayacak.
$1 has $2.|$1有$2分。|$1 اکنون $2 دارد.|لدى $1 الآن $2.|$1 มี $2 แต้ม|$1 tiene $2.|$1 şu an $2 puanda.
Count every visible buy that reaches $1, including patron points.|算上贵族，数数有几张明牌能让对手达到$1分。|تمام خریدهای آشکار برای رسیدن به $1 با حامی را بشمار.|عدّ كل شراء ظاهر يبلغ $1 مع النبلاء.|นับทุกทางซื้อที่เห็นซึ่งถึง $1 รวมผู้อุปถัมภ์|Cuenta las compras visibles que alcanzan $1 con nobles.|Soylular dahil $1 puana ulaştıran görünür alımları say.
Check whether a purchase plus a patron reaches $1 before your next turn.|你再行动前，对手能靠买牌加贵族达到$1分吗？|آیا پیش از نوبتت خرید و حامی به $1 می‌رساند؟|هل يصل شراء مع نبيل إلى $1 قبل دورك؟|ซื้อไพ่พร้อมผู้อุปถัมภ์ถึง $1 ก่อนตาคุณไหม|¿Una compra con noble llega a $1 antes de tu turno?|Sıran gelmeden bir alım ve soylu ile $1 mümkün mü?
Visible buys reach at most $1 now.|目前明牌最多能让对手达到$1分。|با خریدهای آشکار حداکثر به $1 می‌رسد.|بالمشتريات الظاهرة يبلغ $1 كحد أقصى.|ไพ่ที่เห็นทำให้ถึงได้สูงสุด $1|Con compras visibles llega como máximo a $1.|Görünen alımlarla en fazla $1 olur.
You need $1.|你还差$1。|هنوز $1 لازم داری.|ينقصك $1.|ยังขาด $1|Te falta ganar $1.|$1 daha gerekiyor.
You need $1 to reach $2.|还差$1就到$2分。|برای $2 هنوز $1 لازم است.|تحتاج $1 لبلوغ $2.|ต้องเพิ่ม $1 เพื่อถึง $2|Necesitas $1 para llegar a $2.|$2 için $1 daha gerek.
You need $1 to tie the current lead.|还差$1追平。|تا تساوی $1 مانده.|تحتاج $1 للتعادل.|ขาด $1 จะเสมอ|Necesitas $1 para empatar.|Eşitlik için $1 gerekiyor.
Reserve tier $1 blind|盲抽预留$1级牌|رزرو پنهان از رده $1|احجز عشوائيًا من المستوى $1|จองสุ่มระดับ $1|Reservar a ciegas del nivel $1|$1. seviyeden kapalı ayır
Buy $1|购买$1|خرید $1|اشترِ $1|ซื้อ $1|Comprar $1|$1 al
Reserve $1|预留$1|رزرو $1|احجز $1|จอง $1|Reservar $1|$1 ayır
Turn $1|第$1步|نوبت $1|الدور $1|ตา $1|Turno $1|Hamle $1
$1 to go|还差$1|$1 مانده|تبقى $1|เหลือ $1|Falta $1|$1 kaldı
Which card pairs with $1 to reach $2?|哪张牌配$1能到$2分？|کدام کارت با $1 به $2 می‌رسد؟|أي بطاقة مع $1 تبلغ $2؟|ใบไหนคู่กับ $1 แล้วถึง $2|¿Qué carta con $1 alcanza $2?|$1 ile hangi kart $2 yapar?
If $1 goes, what can you buy next turn?|$1被抢，下回合买什么？|اگر $1 رفت، بعد چه می‌خری؟|إذا اختفت $1 ماذا تشتري في دورك القادم؟|ถ้าเสีย $1 ตาหน้าซื้ออะไรได้|Si se llevan $1, ¿qué puedes comprar después?|$1 giderse sonraki hamlede ne alırsın?
Which closes the gap on $1?|哪个能补齐$1的缺口？|کدام کمبود $1 را جبران می‌کند؟|ما الذي يسد نقص $1؟|อะไรช่วยเติมส่วนขาดของ $1|¿Qué cubre lo que falta para $1?|Hangisi $1 açığını kapatır?
Which helps $1?|哪个能帮你获得$1？|کدام به $1 کمک می‌کند؟|ما الذي يساعدك على نيل $1؟|อะไรช่วยให้ได้ $1|¿Qué ayuda a conseguir a $1?|Hangisi $1 için yararlı?
Is $1 faster via $2?|先买$2再买$1更快吗？|از راه $2 زودتر به $1 می‌رسی؟|هل تصل إلى $1 أسرع عبر $2؟|ผ่าน $2 ไป $1 เร็วกว่าไหม|¿Llegas antes a $1 pasando por $2?|$2 üzerinden $1 daha mı hızlı?
What covers the gap on $1?|什么能补上$1的缺口？|چه چیزی کمبود $1 را می‌پوشاند؟|ما الذي يغطي نقص $1؟|อะไรทดแทนส่วนขาดของ $1|¿Qué cubre lo que falta para $1?|$1 açığını ne kapatır?
What score can $1 reach?|$1能到几分？|$1 به چند می‌رسد؟|كم يمكن أن يبلغ $1؟|$1 ได้สูงสุดกี่แต้ม|¿A cuánto puede llegar $1?|$1 kaç puana ulaşabilir?
How short are you on $1?|$1还差多少？|برای $1 چقدر کم داری؟|كم ينقصك لشراء $1؟|ยังขาดเท่าไรสำหรับ $1|¿Cuánto te falta para $1?|$1 için ne eksik?
How many turns to buy $1?|买$1需几回合？|تا خرید $1 چند نوبت مانده؟|كم دورًا لشراء $1؟|ซื้อ $1 ใช้กี่ตา|¿Cuántos turnos para comprar $1?|$1 için kaç hamle gerek?
Can one card get you to $1?|一张牌能达到$1分吗？|با یک کارت به $1 می‌رسی؟|هل تبلغ $1 ببطاقة واحدة؟|ไพ่ใบเดียวถึง $1 ไหม|¿Llegas a $1 con una carta?|Tek kartla $1 olur mu?
How many more discounts for $1?|买$1还缺几个折扣？|چند تخفیف دیگر برای $1 لازم است؟|كم خصمًا إضافيًا يلزم لشراء $1؟|ยังต้องมีส่วนลดอีกเท่าไรจึงซื้อ $1 ได้|¿Cuántos descuentos más para $1?|$1 için kaç indirim daha gerek?
`);
  add(`
Reserving for silk could help.|可预留拿丝绸。|رزرو برای ابریشم مفید است.|قد يفيد الحجز للحرير.|ลองจองเพื่อรับผ้าไหม|Puedes reservar por Seda.|İpek için ayırabilirsin.
The bank has no silk for this reservation.|这次预留拿不到丝绸。|بانک ابریشم ندارد.|لا حرير لهذا الحجز.|ไม่มีผ้าไหมสำหรับการจองนี้|No queda Seda para esta reserva.|Bu ayırma için İpek kalmadı.
You are at 10 tokens. Another take will require returns.|已满10枚。再拿就要退还。|۱۰ مهره داری. برای برداشت بعدی باید پس بدهی.|معك ١٠ قطع. الجمع التالي يتطلب إرجاع قطع.|มี 10 เหรียญแล้ว หยิบอีกต้องคืน|Tienes 10 fichas. Si tomas más, tendrás que devolver.|10 taşın var. Bir daha alırsan iade gerekir.
Taking goods just moves them from the bank to your hand.|拿货只会把库存移到你手里。|برداشت فقط کالا را از بانک به دستت می‌برد.|الجمع ينقل البضائع من المخزون إلى يدك فقط.|หยิบแค่ย้ายของจากกองกลางมาในมือ|Tomar bienes solo los pasa de la reserva a tu mano.|Mal almak yalnızca bankadan eline taşır.
There is no other legal move.|没有其他合法行动。|حرکت مجاز دیگری نیست.|لا توجد حركة أخرى قانونية.|ไม่มีทางเล่นอื่น|No hay otra jugada legal.|Başka geçerli hamle yok.
This is your final action and adds no points.|这是最后一手，没加分。|آخرین حرکتت امتیازی ندارد.|حركتك الأخيرة لا تضيف نقاطًا.|ตาสุดท้ายนี้ไม่ได้แต้ม|Tu última jugada no suma puntos.|Son hamlen puan getirmiyor.
Returning the same tokens leaves your hand unchanged.|拿了又退，手中不变。|با پس دادن همان مهره‌ها دستت عوض نمی‌شود.|إعادة القطع نفسها لا تغيّر يدك.|คืนเหรียญเดิมแล้วมือไม่เปลี่ยน|Devolver las mismas fichas no cambia tu mano.|Aynı taşları iade etmek elini değiştirmez.
What’s your backup if a rival blocks you?|被拦了有什么备选？|اگر حریف راهت را بست چه؟|ما البديل إذا منعك خصم؟|ถ้าโดนตัดมีแผนสำรองไหม|¿Y si te bloquean?|Engellenirsen B planın ne?
Count patron points too.|别漏算贵族分。|حامی را هم حساب کن.|احسب نقاط النبلاء أيضًا.|นับแต้มผู้อุปถัมภ์ด้วย|Suma también los nobles.|Soylu puanlarını da say.
You lose the tie on purchases.|同分时你买牌多，落败。|در تساوی خرید بیشتری داری و می‌بازی.|تخسر التعادل لكثرة مشترياتك.|แพ้แต้มเสมอเพราะซื้อมากกว่า|Pierdes el desempate por compras.|Eşitlikte daha çok kartla kaybedersin.
You win the tie with fewer purchases.|同分时你买牌少，获胜。|با خرید کمتر می‌بری.|تفوز بالتعادل لقلة مشترياتك.|ซื้อไพ่น้อยกว่าจึงชนะ|Ganas el desempate por menos compras.|Az alımla eşitliği kazanırsın.
This ends in a draw.|本局平局。|بازی مساوی می‌شود.|تنتهي بالتعادل.|จบเสมอ|Acaba en empate.|Berabere biter.
Your opponent gets one last turn.|对手还能走最后一手。|حریفت یک نوبت دیگر دارد.|لخصمك دور أخير.|คู่แข่งเหลืออีกหนึ่งตา|Tu rival tiene un último turno.|Rakibin son bir hamlesi var.
`);
  rules(`
$1 can reach $2 points with $3 next turn.|$1下回合靠$3可到$2分。|$1 نوبت بعد با $3 به $2 می‌رسد.|يمكن أن يبلغ $1 في دوره التالي $2 بفضل $3.|$1 ใช้ $3 ไปถึง $2 แต้มในตาหน้าได้|$1 puede llegar a $2 con $3 el próximo turno.|$1 sonraki hamlede $3 ile $2 puana çıkabilir.
$1 can reach $2 points with $3 on their final turn.|$1最后一手靠$3可到$2分。|$1 در نوبت آخر با $3 به $2 می‌رسد.|قد يبلغ $1 في دوره الأخير $2 عبر $3.|$1 ใช้ $3 ถึง $2 แต้มในตาสุดท้ายได้|$1 puede alcanzar $2 con $3 en su último turno.|$1 son hamlede $3 ile $2 puana çıkabilir.
$1 can reach $2 points with $3 on the final reply.|$1最后一手靠$3可到$2分。|$1 در نوبت آخر با $3 به $2 می‌رسد.|قد يبلغ $1 في دوره الأخير $2 عبر $3.|$1 ใช้ $3 ถึง $2 แต้มในตาสุดท้ายได้|$1 puede alcanzar $2 con $3 en su último turno.|$1 son hamlede $3 ile $2 puana çıkabilir.
$1 can reach $2 with $3.|$1靠$3可到$2分。|$1 با $3 به $2 می‌رسد.|قد يبلغ $1 الهدف $2 عبر $3.|$1 ใช้ $3 ได้ถึง $2|$1 puede llegar a $2 con $3.|$1, $3 ile $2 puana çıkabilir.
$1 puts you at $2.|$1让你到$2分。|با $1 به $2 می‌رسی.|تبلغ $2 عبر $1.|$1 ทำให้ถึง $2|Con $1 llegas a $2.|$1 ile $2 puana çıkarsın.
This move leaves you at $1.|这步后你有$1分。|بعد از این حرکت $1 داری.|بعد هذه الحركة لديك $1.|ตานี้จบที่ $1|Te quedas con $1.|Bu hamleyle $1 olursun.
$1 becomes affordable.|现在买得起$1了。|حالا می‌توانی $1 بخری.|يمكنك الآن شراء $1.|ซื้อ $1 ได้แล้ว|Ya puedes pagar $1.|Artık $1 alabilirsin.
Buying $1 would save 1 $2 on $3.|买$1后，买$3可少付1个$2。|خرید $1 برای $3 یک $2 کم می‌کند.|شراء $1 يوفر قطعة $2 عند شراء $3.|ซื้อ $1 แล้วลด $2 หนึ่งเหรียญให้ $3|Comprar $1 ahorra 1 de $2 en $3.|$1 alırsan $3 için 1 $2 az ödersin.
This saves 1 $1 on $2.|买$2少付1个$1。|برای $2 یک $1 کمتر می‌پردازی.|توفر قطعة $1 على $2.|ประหยัด $1 หนึ่งเหรียญเมื่อซื้อ $2|Ahorras 1 de $1 en $2.|$2 için 1 $1 az ödersin.
Your tokens cover $1 of the $2 needed for $3 ($4).|买$3（$4）已有$1/$2。|برای $3 ($4) اکنون $1 از $2 داری.|لديك $1 من $2 اللازمة لشراء $3 ($4).|มี $1 จาก $2 ที่ต้องใช้ซื้อ $3 ($4)|Cubres $1 de $2 para $3 ($4).|$3 ($4) için $1/$2 hazır.
You can now afford $1 scoring cards, including $2.|现在能买$1张得分牌，包括$2。|اکنون $1 کارت امتیازی از جمله $2 را می‌توانی بخری.|يمكنك شراء $1 بطاقات نقاط منها $2.|ซื้อไพ่ทำแต้มได้ $1 ใบ รวม $2|Puedes pagar $1 cartas con puntos, entre ellas $2.|$2 dahil $1 puan kartı alabilirsin.
You can now afford $1 for $2.|能买$1，得$2。|حالا $1 می‌خری و $2 می‌گیری.|يمكنك شراء $1 ونيل $2.|ซื้อ $1 ได้ $2|Puedes comprar $1 y ganar $2.|$1 alıp $2 kazanabilirsin.
$1 is also affordable as a backup.|备选$1也买得起。|گزینهٔ $1 را هم می‌توانی بخری.|يمكنك أيضًا شراء $1 كبديل.|ซื้อ $1 เป็นแผนสำรองได้|También puedes pagar $1 como alternativa.|Yedek olarak $1 da alabilirsin.
$1 earns $2 without spending tokens.|$1不花币得$2。|$1 بدون مهره $2 می‌دهد.|تمنحك $1 مقدار $2 بلا قطع.|$1 ได้ $2 ฟรี|$1 da $2 sin gastar fichas.|$1 taş harcamadan $2 verir.
$1 earns $2 for $3, including $4.|$1得$2，付$3（含$4）。|$1 به بهای $3 شامل $4، $2 می‌دهد.|$1 تمنح $2 مقابل $3 منها $4.|$1 ได้ $2 จ่าย $3 รวม $4|$1 da $2 por $3, incluidas $4.|$1 sana $2 verir. Bedel $3 ($4 dahil).
$1 earns $2 for $3.|$1得$2，付$3。|$1 به بهای $3، $2 می‌دهد.|$1 تمنح $2 مقابل $3.|$1 ได้ $2 จ่าย $3|$1 da $2 por $3.|$1 sana $3 karşılığı $2 verir.
The silk token makes $1 affordable for $2.|用丝绸就能买$1，得$2。|با ابریشم $1 می‌خری و $2 می‌گیری.|بالحرير يمكنك شراء $1 لنيل $2.|ใช้ผ้าไหมซื้อ $1 ได้ $2|Con Seda puedes comprar $1 para ganar $2.|İpekle $1 alıp $2 kazanabilirsin.
You block $1 from buying $2 for $3 and gain 1 silk token.|挡住$1买$2拿$3，你得1枚丝绸。|جلوی خرید $2 برای $3 توسط $1 را می‌گیری و یک ابریشم می‌گیری.|تمنع $1 من شراء $2 لنيل $3 وتأخذ حريرًا.|กัน $1 ซื้อ $2 เพื่อรับ $3 และได้ผ้าไหม 1 เหรียญ|Impides que $1 compre $2 para ganar $3 y recibes 1 Seda.|$1 için $2 alıp $3 kazanma yolunu kapatır, 1 İpek alırsın.
The bank is short on $1 for $2.|库存的$1不够买$2。|بانک برای $2 به قدر کافی $1 ندارد.|لا يكفي $1 في المخزون لشراء $2.|กองกลางมี $1 ไม่พอซื้อ $2|Falta $1 en la reserva para $2.|$2 için bankada yeterli $1 yok.
$1 adds $2 for $3 total this turn.|$1再加$2，本回合共$3分。|$1 با $2 اضافه، این نوبت $3 می‌شود.|يضيف $1 مقدار $2 ليبلغ مجموع الدور $3.|$1 เพิ่ม $2 รวมตานี้ $3 แต้ม|$1 suma $2 para un total de $3 este turno.|$1 ile $2 eklenir. Bu hamlede toplam $3.
$1 adds $2 this turn.|$1本回合加$2。|$1 این نوبت $2 اضافه می‌کند.|يضيف $1 مقدار $2 هذا الدور.|$1 เพิ่ม $2 ตานี้|$1 suma $2 este turno.|$1 bu hamlede $2 ekler.
$1 earns $2 in the same time.|同期$1得$2。|در همین زمان $1 به تو $2 می‌دهد.|خلال المدة نفسها تمنح $1 مقدار $2.|เวลาเท่ากัน $1 ได้ $2|En ese tiempo $1 da $2.|Aynı sürede $1 ile $2 kazanırsın.
$1 earns $2.|$1得$2。|$1 به تو $2 می‌دهد.|تمنح $1 مقدار $2.|$1 ได้ $2|$1 da $2.|$1 sana $2 verir.
$1 scores $2.|$1得$2。|$1 به تو $2 می‌دهد.|تمنح $1 مقدار $2.|$1 ได้ $2|$1 da $2.|$1 sana $2 verir.
$1 adds $2.|$1加$2。|$1 به تو $2 می‌دهد.|تضيف $1 مقدار $2.|$1 เพิ่ม $2|$1 suma $2.|$1 sana $2 verir.
$1 add $2.|$1加$2。|$1 به تو $2 می‌دهد.|يضيف $1 مقدار $2.|$1 เพิ่ม $2|$1 suma $2.|$1 sana $2 verir.
$1 helps you pay for $2.|$1能帮你买$2。|$1 برای خرید $2 مفید است.|$1 يساعد في شراء $2.|$1 ช่วยจ่ายค่า $2|$1 ayuda a pagar $2.|$1, $2 alımına yarar.
A rival could use it for $1.|对手也能用它买$1。|حریف هم می‌تواند برای $1 استفاده کند.|قد يستخدمه خصم لشراء $1.|คู่แข่งอาจใช้ซื้อ $1|Un rival podría usarlo para $1.|Rakip de $1 için kullanabilir.
$1 offers $2 next turn.|下回合$1可得$2。|$1 نوبت بعد $2 می‌دهد.|تمنح $1 مقدار $2 في دورك التالي.|ตาหน้า $1 ได้ $2|$1 da $2 el próximo turno.|Sonraki hamlede $1 ile $2 alırsın.
A rival is one take from $1.|对手再拿一次就能买$1。|حریف تا $1 یک برداشت فاصله دارد.|ينقص الخصم جمع واحد لشراء $1.|คู่แข่งหยิบอีกครั้งก็ซื้อ $1 ได้|A un rival le falta una recogida para $1.|Rakip bir kez daha toplayıp $1 alabilir.
$1 helps $2.|$1可用于$2。|$1 به $2 کمک می‌کند.|يفيد $1 في $2.|$1 ช่วยได้ $2|$1 ayuda en $2.|$1 şu kadarına yarar $2.
$1 needed.|需要$1。|نیاز به $1.|المطلوب $1.|ต้องใช้ $1|Necesitas $1.|$1 gerek.
Hand + bank cover $1.|手中加库存共有$1。|دست و بانک روی هم $1 دارند.|اليد والمخزون يغطيان $1.|มือและกองกลางรวม $1|Mano y reserva cubren $1.|El ve banka toplam $1.
Still $1 short.|还差$1。|هنوز $1 کم داری.|ينقصك $1.|ยังขาด $1|Aún falta $1.|Eksik $1.
Each $1 discount or extra Silk covers one.|每个$1折扣或额外丝绸可抵一个。|هر تخفیف $1 یا ابریشم اضافه یکی را جبران می‌کند.|كل خصم $1 أو حرير إضافي يعوّض واحدة.|ส่วนลด $1 หรือผ้าไหมเพิ่มแต่ละอันแทนได้หนึ่ง|Cada descuento de $1 o Seda adicional cubre uno.|Her $1 indirimi veya ek İpek birini karşılar.
The bank has no $1.|库存没有$1。|بانک $1 ندارد.|لا يوجد $1 في المخزون.|กองกลางไม่มี $1|No queda $1 en la reserva.|Bankada $1 yok.
Silk covers the missing $1.|丝绸能补缺的$1。|ابریشم جای $1 را می‌گیرد.|الحرير يعوّض $1 الناقص.|ผ้าไหมแทน $1 ที่ขาด|La Seda cubre $1.|İpek eksik $1 yerine geçer.
You have $1.|你有$1。|تو $1 داری.|لديك $1.|คุณมี $1|Tienes $1.|$1 var.
Your discounts cut its price from $1 to $2.|折扣后从$1降到$2。|تخفیف قیمت را از $1 به $2 می‌رساند.|تخفض الخصومات السعر من $1 إلى $2.|ส่วนลดลดราคาจาก $1 เหลือ $2|Los descuentos bajan el coste de $1 a $2.|İndirimlerle bedel $1 iken $2 olur.
Your score would be $1.|你的分数将是$1。|امتیازت $1 می‌شود.|تصبح نتيجتك $1.|คุณจะมี $1 แต้ม|Tendrías $1 puntos.|Puanın $1 olur.
It costs $1 after discounts.|折后需$1。|پس از تخفیف $1 است.|بعد الخصم يلزم $1.|หลังลดใช้ $1|Con descuentos cuesta $1.|İndirim sonrası $1.
Your hand holds 10, so you need at least $1 more.|最多拿10枚币，还需至少$1个折扣。|سقف دست ۱۰ است. حداقل $1 تخفیف دیگر لازم است.|الحد ١٠ قطع. تحتاج $1 خصومات إضافية على الأقل.|มือจุ 10 ต้องลดอีกอย่างน้อย $1|Caben 10 fichas. Faltan al menos $1 descuentos.|El sınırı 10. En az $1 indirim daha gerek.
$1 then $2 would leave you at $3.|$1再$2可到$3分。|با $1 و سپس $2 به $3 می‌رسی.|بعد $1 ثم $2 تبلغ $3.|$1 แล้ว $2 ได้รวม $3|Con $1 y luego $2 llegas a $3.|$1 ve ardından $2 ile $3 olur.
$1 and $2 both need $3.|$1和$2都需要$3。|$1 و $2 هر دو $3 می‌خواهند.|تتطلب $1 و$2 معًا $3.|$1 กับ $2 ต้องใช้ $3 ทั้งคู่|$1 y $2 necesitan $3.|$1 ve $2 için $3 gerekiyor.
a $1 discount|$1折扣|تخفیف $1|خصم $1|ส่วนลด $1|descuento de $1|$1 indirimi
reserve #$1|预留牌#$1|رزرو $1|الحجز $1|ไพ่จอง $1|reserva $1|ayrılan $1
reserved $1 #$2|预留$1 #$2|رزرو $1 شماره $2|$1 المحجوز $2|จอง $1 ใบที่ $2|reserva $1 n.º $2|ayrılan $1 no. $2
`);
  rules(`
One more $1 discount qualifies you for $2 ($3).|再有一个$1折扣就能获得$2（$3）。|با یک تخفیف $1 دیگر، $2 ($3) را می‌گیری.|خصم $1 إضافي يؤهلك لنيل $2 ($3).|ส่วนลด $1 อีกหนึ่งจะได้ $2 ($3)|Con otro descuento de $1 consigues a $2 ($3).|Bir $1 indirimi daha ile $2 ($3) kazanırsın.
Suppose you take $1 for $2.|假设为$2拿$1。|فرض کن برای $2 مقدار $1 برداری.|افترض أخذ $1 من أجل $2.|สมมติหยิบ $1 เพื่อซื้อ $2|Imagina tomar $1 para $2.|$2 için $1 aldığını düşün.
Return $1.|退回$1。|$1 پس بده.|أعد $1.|คืน $1|Devuelve $1.|$1 iade et.
The same take covers $1 for $2.|这次拿货也够买$1得$2。|با همین برداشت $1 را برای $2 می‌خری.|الجمع نفسه يكفي لشراء $1 ونيل $2.|หยิบแบบเดิมซื้อ $1 ได้ $2|La misma recogida permite comprar $1 por $2.|Aynı toplama ile $1 alıp $2 kazanırsın.
$1 is still $2 short.|$1还差$2。|برای $1 هنوز $2 کم داری.|لا يزال ينقصك $2 لشراء $1.|$1 ยังขาด $2|Aún faltan $2 para $1.|$1 için hâlâ $2 eksik.
$1 is worth $2.|$1值$2分。|$1 ارزش $2 دارد.|قيمة $1 هي $2.|$1 มีค่า $2|$1 vale $2.|$1 değeri $2.
You secure $1 for later and gain 1 silk token.|你预留$1，得到1枚丝绸。|$1 را رزرو می‌کنی و یک ابریشم می‌گیری.|تحجز $1 وتأخذ قطعة حرير.|จอง $1 และได้ผ้าไหมหนึ่งเหรียญ|Reservas $1 y ganas 1 Seda.|$1 ayırıp 1 İpek alırsın.
You secure $1 for later.|你预留$1。|$1 را رزرو می‌کنی.|تحجز $1.|จอง $1|Reservas $1.|$1 ayırırsın.
The $1 discount would advance $2 ($3).|$1折扣能让你更接近$2（$3）。|تخفیف $1 تو را به $2 ($3) نزدیک می‌کند.|خصم $1 يقربك من $2 ($3).|ส่วนลด $1 ทำให้ใกล้ได้ $2 ($3)|El descuento de $1 te acerca a $2 ($3).|$1 indirimi seni $2 ($3) hedefine yaklaştırır.
An extra $1 discount helps no current card or patron.|额外的$1折扣对当前牌和贵族都没用。|تخفیف بیشتر $1 فعلاً به هیچ کارت یا حامی کمک نمی‌کند.|خصم $1 إضافي لا يفيد أي بطاقة أو نبيل حاليًا.|ส่วนลด $1 เพิ่มไม่ช่วยไพ่หรือผู้อุปถัมภ์ตอนนี้|Otro descuento de $1 no ayuda con las cartas o nobles actuales.|Ek $1 indirimi mevcut kartlara veya soylulara yaramaz.
`);
  rules(`
Look for a $1 discount.|找$1折扣。|دنبال تخفیف $1 بگرد.|ابحث عن خصم $1.|หาส่วนลด $1|Busca un descuento de $1.|$1 indirimi ara.
$1 points with $2|含$2共$1分|با $2، $1 امتیاز|$1 نقاط مع $2|$1 แต้มรวม $2|$1 puntos con $2|$2 ile $1 puan
`);
  function localize(s,tr,i) {
    if (s.startsWith('Coach. ')) return tr('Coach')+' · '+tr(s.slice(7));
    const sentences = s.split(/(?<=[.?!]) (?=[A-Z0-9]|reserve #)/);
    if (sentences.length>1) {
      const parts=tr(sentences.shift())+(i===0?'':' ')+tr(sentences.join(' '));
      return parts===s?null:parts;
    }
    const formula=s.match(/^((?:\d+ takes? \+ )?\d+ buys?|[A-D]‑I{1,3}(?: \+ [A-Za-z]+)?|reserve #\d+|[A-Za-z]+) = (\d+ (?:points?|turns?))\.$/);
    if(formula) return formula[1].split(' + ').map(tr).join(' + ')+' = '+tr(formula[2])+(i===0?'。':'.');
    const goal=s.match(/^(\d+ points?) on (.+)\.$/);
    if(goal) return tr(goal[2])+' · '+tr(goal[1]);
    const who=s.match(/^Player (\d+)$/);
    if(who) return ['玩家','بازیکن ','اللاعب ','ผู้เล่น ','J','Oyuncu '][i]+who[1];
    const info=s.match(/^([^().]+) \((\d+ points?|a \w+ discount)\)$/);
    if(info) return tr(info[1])+' ('+tr(info[2])+')';
    const silk=s.match(/^(\d+) silk tokens?$/);
    if(silk) return silk[1]+' '+tr('Silk');
    const label=s.match(/^(?:(\d+)-point )?(Tea|Spices|Silk|Porcelain|Glass|Gem) card$/);
    if(label) return tr(label[2])+(label[1]?' · '+tr(label[1]+' points'):'');
    const combo=s.match(/^([^.!?]+) and (\w+)$/);
    if(combo) return tr(combo[1])+' + '+tr(combo[2]);
    if (/^(?:Glass|Spices|Tea|Silk|Gem|Porcelain|Same time|Slower|Faster|Yes|No|A double|\d+ (?:points?|turns?)|reserve #\d+|[A-D]‑I{1,3})(?: \(\+\d+\))?\.$/.test(s)) {
      return tr(s.slice(0,-1))+(i===0?'。':'.');
    }
    const n=s.match(/^(\d+) (point|turn|take|buy|token)s?$/);
    if (n) {
      const units={point:['分','امتیاز','نقاط','แต้ม','punto','puan'],turn:['回合','نوبت','أدوار','ตา','turno','hamle'],take:['次拿货','برداشت','جمع','ครั้งที่หยิบ','recogida','toplama'],buy:['次买牌','خرید','شراء','ครั้งที่ซื้อ','compra','alım'],token:['枚币','مهره','قطع','เหรียญ','ficha','taş']};
      return n[1]+(i?' ':'')+units[n[2]][i]+(i===4&&n[1]!=='1'?'s':'');
    }
    for (const [pattern,values] of patterns) {
      const m=pattern.exec(s);
      if (m && pattern.source.startsWith('^(.+?) has ') && !/^\d+$/.test(m[2])) continue;
      if (m && values[i]) return values[i].replace(/\$(\d)/g,(_,k)=>tr(m[k]));
    }
    return null;
  }
  window.SilRoText.add(strings,[],localize);
})();
