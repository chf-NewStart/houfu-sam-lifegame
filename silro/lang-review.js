// Match history, replay and post-game analysis. Game records retain the original keys.
(() => {
  'use strict';
  const rows = {};
  const add = (en, labels) => { rows[en] = labels.split('|'); };
  add('Match history','对局回顾|سوابق بازی‌ها|سجل المباريات|ประวัติการเล่น|Mis partidas|Maç geçmişi');
  add('Back up','备份|پشتیبان‌گیری|نسخ احتياطي|สำรองข้อมูล|Crear copia|Yedekle');
  add('Restore','恢复|بازیابی|استعادة|กู้คืน|Restaurar|Geri yükle');
  add('Reading…','正在读取…|در حال خواندن…|جارٍ القراءة…|กำลังอ่าน…|Leyendo…|Okunuyor…');
  add('Matches added','新增对局|بازی‌های افزوده‌شده|المباريات المضافة|เกมที่เพิ่ม|Partidas añadidas|Eklenen maçlar');
  add('Choose a valid SilRo history backup.','请选择有效的 SilRo 对局备份。|یک نسخهٔ پشتیبان معتبر از سوابق SilRo انتخاب کنید.|اختر نسخة احتياطية صالحة لسجل SilRo.|เลือกไฟล์สำรองประวัติ SilRo ที่ถูกต้อง|Elige una copia válida del historial de SilRo.|Geçerli bir SilRo geçmiş yedeği seçin.');
  add('Could not save. Check device storage.','无法保存，请检查设备存储空间。|ذخیره نشد. فضای دستگاه را بررسی کنید.|تعذّر الحفظ. تحقّق من مساحة التخزين.|บันทึกไม่ได้ โปรดตรวจสอบพื้นที่ว่างในเครื่อง|No se pudo guardar. Revisa el espacio disponible.|Kaydedilemedi. Cihazın depolama alanını kontrol edin.');
  add('Tap a score to replay.','点比分看回放。|برای بازپخش روی امتیاز بزن.|اضغط على النتيجة لمشاهدة الإعادة.|แตะคะแนนเพื่อดูย้อนหลัง|Toca el marcador para ver la repetición.|Tekrar izlemek için skora dokun.');
  add('Current game','当前对局|بازی فعلی|المباراة الحالية|เกมปัจจุบัน|Partida actual|Bu oyun');
  add('Starred','收藏|ستاره‌دار|المفضلة|ติดดาว|Favoritas|Favoriler');
  add('All','全部|همه|الكل|ทั้งหมด|Todas|Tümü');
  add('Won','胜|برد|فوز|ชนะ|Victoria|Galibiyet');
  add('Shared win','并列获胜|برد مشترک|فوز مشترك|ชนะร่วม|Victoria compartida|Ortak galibiyet');
  add('Unfinished','未完成|ناتمام|غير مكتملة|ยังไม่จบ|Sin terminar|Yarım kaldı');
  add('Star match','收藏这局|ستاره‌دار کردن بازی|أضف إلى المفضلة|ติดดาวเกมนี้|Añadir a favoritas|Favorilere ekle');
  add('Unstar match','取消收藏|حذف ستاره|أزل من المفضلة|เอาดาวออก|Quitar de favoritas|Favorilerden çıkar');
  add('Show more','显示更多|نمایش بیشتر|عرض المزيد|ดูเพิ่ม|Ver más|Daha fazla göster');
  add('No wins saved here yet.','这里还没有保存的胜局。|هنوز بردی اینجا ذخیره نشده است.|لا توجد انتصارات محفوظة هنا بعد.|ยังไม่มีเกมที่ชนะบันทึกไว้ที่นี่|Aún no hay victorias guardadas aquí.|Burada henüz kayıtlı galibiyet yok.');
  add('Tap the star beside a match to find it here.','点对局旁的星星，就能在这里找到它。|ستارهٔ کنار بازی را بزن تا اینجا پیدایش کنی.|اضغط على النجمة بجوار المباراة لتجدها هنا.|แตะดาวข้างเกมเพื่อเก็บไว้ที่นี่|Toca la estrella de una partida para verla aquí.|Bir maçı burada görmek için yanındaki yıldıza dokun.');
  add('Each bot','分别设置|هر ربات|كل روبوت على حدة|บอตแต่ละตัว|Cada bot|Her bot');
  add('All bots','统一难度|همهٔ ربات‌ها|كل الروبوتات|บอตทั้งหมด|Todos los bots|Tüm botlar');
  add('Mixed bots','混合难度|ربات‌های مختلف|مستويات مختلفة|บอตหลายระดับ|Bots de distintos niveles|Farklı seviyeler');
  add('Why I built SilRo','为什么做丝路|چرا SilRo را ساختم|لماذا صمّمت SilRo|ทำไมถึงทำ SilRo|Por qué hice SilRo|SilRo’yu neden yaptım');
  add('Splendor inspired SilRo. I suck at it, and I wanted to practice without waiting ten minutes for someone to move on Board Game Arena.',
    '《丝路》的灵感来自《璀璨宝石》。我玩得太菜，想多练练，又不想在 Board Game Arena 上等别人十分钟才走一步。|برای ساخت SilRo از Splendor الهام گرفتم. توی این بازی افتضاحم و می‌خواستم بدون اینکه در Board Game Arena ده دقیقه منتظر حرکت یکی بمانم، تمرین کنم.|استلهمت SilRo من لعبة Splendor. أنا سيئ فيها وأردت أن أتدرّب من دون أن أنتظر عشر دقائق في Board Game Arena ليلعب أحدهم دوره.|SilRo ได้แรงบันดาลใจจาก Splendor ผมเล่นไม่เก่งเลยอยากฝึกโดยไม่ต้องรอคนอื่นเล่นทีละสิบนาทีใน Board Game Arena|Me inspiré en Splendor para crear SilRo. Se me da fatal y quería practicar sin esperar diez minutos a que alguien jugara en Board Game Arena.|SilRo’yu yaparken Splendor’dan ilham aldım. Çok kötü oynuyorum ve Board Game Arena’da birinin hamlesini on dakika beklemeden pratik yapmak istedim.');
  add('Copy game','复制棋局|کپی بازی|نسخ اللعبة|คัดลอกเกม|Copiar partida|Oyunu kopyala');
  add('Game history','对局记录|تاریخچه بازی|سجل اللعب|ประวัติเกม|Historial|Oyun geçmişi');
  add('History','记录|تاریخچه|السجل|ประวัติ|Historial|Geçmiş');
  add('Rewatch','回放|بازپخش|الإعادة|ดูย้อนหลัง|Repetición|Tekrar izle');
  add('Final board','终局牌面|صفحهٔ پایانی|اللوحة النهائية|กระดานสุดท้าย|Tablero final|Son tahta');
  add('Stats','统计|آمار|الإحصاءات|สถิติ|Estadísticas|İstatistik');
  add('Play','播放|پخش|تشغيل|เล่น|Reproducir|Oynat');
  add('Pause','暂停|مکث|إيقاف مؤقت|หยุดชั่วคราว|Pausa|Duraklat');
  add('Playback speed','播放速度|سرعت پخش|سرعة التشغيل|ความเร็วในการเล่น|Velocidad de reproducción|Oynatma hızı');
  add('Jump to move','跳转到指定步数|رفتن به حرکت|انتقل إلى حركة|ข้ามไปยังตา|Ir a la jugada|Hamleye git');
  add('Wins','胜局|بردها|الانتصارات|ชนะ|Victorias|Galibiyet');
  add('On this device','本机|روی این دستگاه|على هذا الجهاز|บนอุปกรณ์นี้|En este dispositivo|Bu cihazda');
  add('Saved on this device','本机保存|ذخیره‌شده روی این دستگاه|محفوظة على هذا الجهاز|บันทึกในอุปกรณ์นี้|Guardadas en este dispositivo|Bu cihazda kayıtlı');
  add('Completed games will appear here.','已完成的对局会显示在这里。|بازی‌های تمام‌شده اینجا نمایش داده می‌شوند.|ستظهر الألعاب المكتملة هنا.|เกมที่เล่นจบจะแสดงที่นี่|Aquí verás las partidas terminadas.|Biten oyunlar burada görünür.');
  add('Your previous games will appear here.','之前的对局会显示在这里。|بازی‌های قبلی‌ات اینجا نمایش داده می‌شوند.|ستظهر ألعابك السابقة هنا.|เกมก่อนหน้าจะแสดงที่นี่|Aquí verás tus partidas anteriores.|Önceki oyunların burada görünür.');
  add('Current moves','本局行动|حرکت‌های این بازی|حركات هذه اللعبة|ตาในเกมนี้|Jugadas actuales|Bu oyundaki hamleler');
  add('Review this game','复盘本局|مرور این بازی|مراجعة هذه اللعبة|ทบทวนเกมนี้|Revisar esta partida|Bu oyunu incele');
  add('Review game','复盘|مرور بازی|مراجعة اللعبة|ทบทวนเกม|Revisar partida|Oyunu incele');
  add('Paste into chat for coaching. Includes the table and moves.','粘贴到聊天中获取指导。包含牌桌和每一步。|برای راهنمایی در گفتگو بچسبان. شامل میز و حرکت‌هاست.|الصقها في الدردشة لتلقّي نصائح. تشمل الطاولة والحركات.|วางในแชตเพื่อขอคำแนะนำ มีทั้งกระดานและทุกตา|Pega la partida en el chat para pedir consejos. Incluye la mesa y las jugadas.|Tavsiye almak için sohbete yapıştır. Masayı ve hamleleri içerir.');
  add('Bot comments','对手点评|نظر ربات|تعليقات الروبوت|ความเห็นบอต|Comentarios del bot|Bot yorumları');
  add('Show reactions to both sides’ moves','显示对双方行动的点评|واکنش به حرکت‌های هر دو طرف|عرض ردود الفعل على حركات الطرفين|แสดงปฏิกิริยาต่อการเล่นทั้งสองฝ่าย|Mostrar reacciones a las jugadas de ambos|İki tarafın hamlelerine tepkileri göster');
  add('Turn off bot comments','关闭对手点评|قطع نظر ربات|إيقاف تعليقات الروبوت|ปิดความเห็นบอต|Desactivar comentarios del bot|Bot yorumlarını kapat');
  add('Turn on bot comments','开启对手点评|فعال کردن نظر ربات|تفعيل تعليقات الروبوت|เปิดความเห็นบอต|Activar comentarios del bot|Bot yorumlarını aç');
  add('On the table now','当前牌面|اکنون روی میز|على الطاولة الآن|บนโต๊ะตอนนี้|Ahora en la mesa|Şu an masada');
  add('Game analysis','对局分析|تحلیل بازی|تحليل اللعبة|วิเคราะห์เกม|Análisis de partida|Oyun analizi');
  add('Show details','展开详情|نمایش جزئیات|عرض التفاصيل|ดูรายละเอียด|Ver detalles|Ayrıntıları göster');
  add('Hide details','收起详情|پنهان کردن جزئیات|إخفاء التفاصيل|ซ่อนรายละเอียด|Ocultar detalles|Ayrıntıları gizle');
  add('Look for a discount that unlocks a second scoring card.','找一张能让你接着买下一张得分牌的折扣牌。|دنبال تخفیفی باش که خرید دومین کارت امتیازدار را ممکن کند.|ابحث عن خصم يتيح شراء بطاقة نقاط ثانية.|มองหาส่วนลดที่ช่วยให้ซื้อไพ่ทำแต้มใบถัดไปได้|Busca un descuento que te permita comprar otra carta con puntos.|İkinci bir puan kartını almanı sağlayacak bir indirim ara.');
  add('Game summary','对局总结|خلاصه بازی|ملخص اللعبة|สรุปเกม|Resumen de partida|Oyun özeti');
  add('Take the discount with no backup first.','先拿只有一张牌能给的折扣。|اول تخفیفی را بگیر که فقط یک کارت دارد.|خذ أولًا الخصم الذي لا تمنحه إلا بطاقة واحدة.|เลือกส่วนลดที่มีไพ่ให้แค่ใบเดียวก่อน|Consigue primero el descuento que solo ofrece una carta.|Önce tek bir kartın verdiği indirimi al.');
  add('Reserve it now. Silk covers the gap.','现在就预留，用丝绸补齐差额。|همین حالا رزروش کن. ابریشم کمبود را جبران می‌کند.|احجزها الآن. الحرير يعوّض ما ينقصك.|จองเลย ใช้ผ้าไหมแทนเหรียญที่ขาดได้|Resérvala ya. La seda cubre lo que te falta.|Şimdi ayır. İpek eksiği kapatır.');
  add('Reserve this card to cut off the finish.','预留这张牌，挡住对手收官。|این کارت را رزرو کن تا حریف نتواند بازی را تمام کند.|احجز هذه البطاقة لتمنع خصمك من إنهاء اللعبة.|จองไพ่ใบนี้เพื่อกันไม่ให้คู่แข่งจบเกม|Reserva esta carta para impedir que tu rival cierre la partida.|Rakibinin oyunu bitirmesini önlemek için bu kartı ayır.');
  add('One purchase was enough to finish.','只要再买一张牌就能收官。|خرید یک کارت برای پایان بازی کافی بود.|كان شراء بطاقة واحدة كافيًا لإنهاء اللعبة.|ซื้อไพ่แค่ใบเดียวก็จบเกมได้|Bastaba con comprar una carta para terminar la partida.|Oyunu bitirmek için bir kart almak yeterliydi.');
  add('Check which discount your rival needs next.','看看对手下一步还缺哪种折扣。|ببین حریفت در نوبت بعد چه تخفیفی لازم دارد.|تحقّق من الخصم الذي يحتاجه خصمك في دوره المقبل.|ดูว่าตาหน้าคู่แข่งต้องการส่วนลดอะไร|Fíjate en qué descuento necesita tu rival en su próximo turno.|Rakibinin sırada hangi indirime ihtiyacı olduğuna bak.');
  add('This card was free after discounts.','算上折扣，这张牌可以免费买。|با تخفیف‌ها این کارت رایگان بود.|كانت هذه البطاقة مجانية بعد الخصومات.|หักส่วนลดแล้วซื้อไพ่ใบนี้ได้ฟรี|Con los descuentos, esta carta salía gratis.|İndirimlerle bu kart ücretsizdi.');
  add('Buy this card before taking more goods.','先买这张牌，再拿货物。|پیش از برداشتن کالای بیشتر، این کارت را بخر.|اشترِ هذه البطاقة قبل أخذ المزيد من البضائع.|ซื้อไพ่ใบนี้ก่อนหยิบสินค้าเพิ่ม|Compra esta carta antes de tomar más mercancías.|Daha fazla mal almadan önce bu kartı satın al.');
  // These follow a separate player label. Short noun phrases work for
  // both “You” and a named player in languages with verb agreement.
  add('saved a card that also earned a patron.','预留的牌买下后还赢得了一位贵族。|· جذب حامی با خرید کارت رزروشده|· كسب نبيل بشراء بطاقة محجوزة|จองไพ่ไว้ พอซื้อก็ได้ผู้อุปถัมภ์ด้วย|· Un noble al comprar la carta reservada.|· Ayrılan kartla bir soylu.');
  add('earned points and a patron in one turn.','一手既得分又拿到了一位贵族。|· امتیاز و حامی در یک نوبت|· نقاط ونبيل في دور واحد|ได้ทั้งแต้มและผู้อุปถัมภ์ในตาเดียว|· Puntos y un noble en un turno.|· Tek hamlede hem puan hem soylu.');
  add('earned a patron with a free card.','用一张免费牌赢得了一位贵族。|· جذب حامی با یک کارت رایگان|· كسب نبيل ببطاقة مجانية|ได้ผู้อุปถัมภ์จากไพ่ฟรี|· Un noble con una carta gratis.|· Ücretsiz kartla bir soylu.');
  add('earned a patron.','赢得了一位贵族。|· جذب یک حامی|· كسب نبيل|ได้ผู้อุปถัมภ์|· Un noble conseguido.|· Bir soylunun desteği.');
  add('scored first.','率先得分。|· اولین امتیاز بازی|· أول نقاط المباراة|ทำแต้มได้ก่อนใคร|· Primeros puntos de la partida.|· Oyunun ilk puanı.');
  add('scored without spending tokens.','没花筹码就得了分。|· امتیاز بدون خرج ژتون|· نقاط دون إنفاق أي قطعة|ได้แต้มโดยไม่เสียเหรียญ|· Puntos sin gastar fichas.|· Pul harcamadan puan.');
  add('turned a reserved card into points.','靠预留的牌得了分。|· امتیاز از کارت رزروشده|· نقاط من بطاقة محجوزة|ทำแต้มจากไพ่ที่จองไว้|· Puntos con una carta reservada.|· Ayrılan karttan puan.');
  add('built up discounts.','积累了不少折扣。|· جمع کردن تخفیف‌ها|· جمع الخصومات|สะสมส่วนลดได้|· Descuentos acumulados.|· Biriken indirimler.');
  add('scored with a low-cost card.','用低价牌得了分。|· امتیاز با یک کارت ارزان|· نقاط من بطاقة رخيصة|ทำแต้มจากไพ่ราคาถูก|· Puntos con una carta barata.|· Ucuz bir karttan puan.');
  add('collected goods.','收集了货物。|· جمع‌آوری کالا|· جمع البضائع|เก็บสินค้า|· Mercancías recogidas.|· Toplanan mallar.');
  add('reserved a card.','预留了一张牌。|· رزرو یک کارت|· حجز بطاقة|จองไพ่ไว้หนึ่งใบ|· Una carta reservada.|· Bir kart ayrıldı.');
  add('A cheaper card could have earned a patron sooner.','买张更便宜的牌就能更早拿到贵族。|با کارتی ارزان‌تر می‌شد زودتر حامی گرفت.|كان من الممكن كسب نبيل أبكر ببطاقة أرخص.|ไพ่ที่ถูกกว่าจะช่วยให้ได้ผู้อุปถัมภ์เร็วขึ้น|Una carta más barata habría atraído antes a un noble.|Daha ucuz bir kartla daha erken soylu kazanılabilirdi.');
  add('Another card offered a patron right away.','买另一张牌就能立刻拿到贵族。|با کارتی دیگر می‌شد همان لحظه حامی گرفت.|كان شراء بطاقة أخرى سيجلب نبيلًا فورًا.|ซื้อไพ่อีกใบก็ได้ผู้อุปถัมภ์ทันที|Otra carta daba un noble al instante.|Başka bir kart hemen bir soylu kazandırıyordu.');
  add('A free card could have scored more.','有张免费牌能拿更多分。|یک کارت رایگان امتیاز بیشتری می‌داد.|كانت هناك بطاقة مجانية تمنح نقاطًا أكثر.|มีไพ่ฟรีที่ให้แต้มมากกว่า|Había una carta gratis que daba más puntos.|Ücretsiz bir kart daha çok puan veriyordu.');
  add('A free card was ready to score.','当时有张免费牌可以直接得分。|می‌شد با یک کارت رایگان امتیاز گرفت.|كان يمكن كسب نقاط ببطاقة مجانية.|ตอนนั้นมีไพ่ฟรีที่ให้แต้ม|Había una carta gratis que daba puntos.|Ücretsiz bir karttan puan alınabilirdi.');
  add('A different purchase could have ended the game.','买另一张牌就能触发最后一轮。|خرید کارتی دیگر می‌توانست بازی را تمام کند.|كان من الممكن إنهاء المباراة بشراء بطاقة أخرى.|ซื้อไพ่อีกใบก็อาจจบเกมได้|Otra compra podría haber cerrado la partida.|Başka bir kart oyunu bitirebilirdi.');
  add('Reserving a card could have blocked a win.','预留一张牌就可能挡住对手的制胜一手。|رزرو یک کارت می‌توانست جلوی برد حریف را بگیرد.|كان حجز بطاقة قد يمنع فوز الخصم.|จองไพ่ไว้ก็อาจกันคู่แข่งชนะได้|Reservar una carta podría haber frenado la victoria rival.|Bir kartı ayırmak rakibin kazanmasını engelleyebilirdi.');
  add('Reserving a card would have secured the next purchase.','先预留，就能确保下回合买到这张牌。|با رزرو کارت می‌شد خرید نوبت بعد را قطعی کرد.|كان حجز البطاقة سيضمن شراءها في الدور التالي.|จองไพ่ไว้ก็ซื้อได้แน่ในตาถัดไป|Reservar la carta aseguraba la compra del próximo turno.|Kartı ayırmak sonraki turda almayı garantilerdi.');
  add('One different token could have set up two scoring turns.','换拿一枚筹码，就有机会连续两回合得分。|با انتخاب یک ژتون متفاوت می‌شد دو نوبت پیاپی امتیاز گرفت.|كان اختيار قطعة مختلفة قد يتيح التسجيل في دورين متتاليين.|เปลี่ยนเหรียญที่หยิบหนึ่งเหรียญก็อาจทำแต้มได้สองตาติด|Cambiar una ficha al recogerlas permitía puntuar dos turnos seguidos.|Farklı bir pul alarak iki tur üst üste puan kazanılabilirdi.');
  add('Next game','下局建议|بازی بعدی|اللعبة القادمة|เกมหน้า|Próxima partida|Sonraki oyun');
  add('Key move','关键一步|حرکت کلیدی|الحركة الحاسمة|ตาสำคัญ|Jugada clave|Kritik hamle');
  add('Another move','其他行动|حرکت دیگر|حركة أخرى|ตาอื่น|Otra jugada|Diğer hamle');
  add('Where the discount helps','折扣能用在哪？|کاربرد تخفیف|متى يفيد الخصم؟|ส่วนลดช่วยตรงไหน|Dónde ayuda el descuento|İndirim nerede işe yarar?');
  add('View position','查看当时牌面|دیدن وضعیت|عرض الوضع|ดูสถานการณ์|Ver posición|Durumu gör');
  add('Back to results','返回结果|بازگشت به نتایج|العودة للنتائج|กลับไปดูผล|Volver a resultados|Sonuçlara dön');
  add('Back to replay','返回回放|بازگشت به بازپخش|العودة للإعادة|กลับไปดูย้อนหลัง|Volver a la repetición|Tekrara dön');
  add('Select and copy this text, then paste it into chat for coaching.','选中并复制这段文字，粘贴到聊天中获取指导。|متن را انتخاب و کپی کن و برای راهنمایی در گفتگو بچسبان.|حدد النص وانسخه ثم الصقه في الدردشة لطلب النصيحة.|เลือกและคัดลอกข้อความนี้ แล้ววางในแชตเพื่อขอคำแนะนำ|Selecciona y copia el texto. Pégalo en el chat para pedir consejos.|Metni seçip kopyala ve tavsiye almak için sohbete yapıştır.');
  add('Game record','对局记录|گزارش بازی|سجل اللعبة|บันทึกเกม|Registro de partida|Oyun kaydı');
  add('Select all','全选|انتخاب همه|تحديد الكل|เลือกทั้งหมด|Seleccionar todo|Tümünü seç');
  add('Copied!','已复制！|کپی شد!|تم النسخ!|คัดลอกแล้ว!|¡Copiado!|Kopyalandı!');
  add('Game copied. Paste it into chat for coaching.','已复制棋局。粘贴到聊天中获取指导。|بازی کپی شد. برای راهنمایی در گفتگو بچسبان.|نُسخت اللعبة. الصقها في الدردشة لطلب النصيحة.|คัดลอกเกมแล้ว วางในแชตเพื่อขอคำแนะนำ|Partida copiada. Pégala en el chat para pedir consejos.|Oyun kopyalandı. Tavsiye almak için sohbete yapıştır.');
  add('Opening deal','开局牌面|چیدمان آغازین|التوزيع الأول|ไพ่เริ่มต้น|Reparto inicial|İlk dağıtım');
  add('Previous move','上一步|حرکت قبلی|الحركة السابقة|ตาก่อนหน้า|Jugada anterior|Önceki hamle');
  add('Next move','下一步|حرکت بعدی|الحركة التالية|ตาถัดไป|Siguiente jugada|Sonraki hamle');
  add('Play from here','从此处开始|بازی از اینجا|العب من هنا|เล่นจากจุดนี้|Jugar desde aquí|Buradan oyna');
  add('Coach this move','分析这一步|راهنمای این حرکت|تحليل هذه الحركة|ขอคำแนะนำตานี้|Analizar jugada|Hamleyi incele');
  add('Export','导出|خروجی|تصدير|ส่งออก|Exportar|Dışa aktar');
  add('Back to review','返回复盘|بازگشت به مرور|العودة للمراجعة|กลับไปทบทวน|Volver a la revisión|İncelemeye dön');
  add('Retry move','重试这一步|تکرار حرکت|إعادة المحاولة|ลองตานี้อีกครั้ง|Reintentar jugada|Tekrar dene');
  add('Start','开始|آغاز|البداية|เริ่ม|Inicio|Başla');
  add('See results','查看结果|دیدن نتایج|عرض النتائج|ดูผล|Ver resultados|Sonuçları gör');
  add('A draw','平局|مساوی|تعادل|เสมอ|Empate|Berabere');
  add('You won!','你赢了！|بردی!|فزت!|คุณชนะ!|¡Ganaste!|Kazandın!');
  add('Final scores','最终得分|امتیاز نهایی|النتائج النهائية|คะแนนสุดท้าย|Puntuación final|Son puanlar');
  add('Ties favor fewer purchased cards.','同分时购牌少者胜。|در تساوی، خرید کمتر برنده است.|عند التعادل يفوز من اشترى بطاقات أقل.|ถ้าคะแนนเท่ากัน คนที่ซื้อไพ่น้อยกว่าชนะ|En caso de empate gana quien compró menos cartas.|Eşitlikte daha az kart alan kazanır.');
  add('The host can start a rematch.','房主可以再开一局。|میزبان می‌تواند بازی دوباره را شروع کند.|يمكن للمضيف بدء مباراة أخرى.|เจ้าห้องเริ่มเกมใหม่ได้|El anfitrión puede iniciar otra partida.|Oda sahibi yeni oyun başlatabilir.');
  add('Play again','再来一局|بازی دوباره|العب مجددًا|เล่นอีกครั้ง|Volver a jugar|Tekrar oyna');
  add('Room options','房间设置|تنظیمات اتاق|خيارات الغرفة|ตัวเลือกห้อง|Opciones de sala|Oda seçenekleri');
  add('New game options','新局设置|تنظیمات بازی جدید|خيارات لعبة جديدة|ตั้งค่าเกมใหม่|Configurar partida|Yeni oyun ayarları');
  add('Reserved a face-down card','盲留了一张牌|یک کارت پشت‌ورو رزرو شد|حجز بطاقة مقلوبة|จองไพ่คว่ำ|Reservó una carta boca abajo|Kapalı kart ayırdı');
  add('Passed','跳过|رد شد|تخطى الدور|ผ่าน|Pasó|Pas geçti');
  add('The game ends before anyone can reply.','对手来不及回应，游戏就结束了。|پیش از پاسخ رقبا بازی تمام می‌شود.|تنتهي اللعبة قبل أن يرد أي منافس.|เกมจบก่อนคู่แข่งจะได้ตอบโต้|La partida acaba antes de que alguien responda.|Rakipler yanıt veremeden oyun biter.');
  add('No scoring purchase is visible for a rival. A new card could change that.','对手目前无法直接买牌得分。补牌后可能有变。|فعلاً رقیب خرید امتیازی آشکاری ندارد. کارت تازه ممکن است این را عوض کند.|لا يستطيع منافس شراء بطاقة ظاهرة للتسجيل الآن. قد تغيّر بطاقة جديدة ذلك.|ตอนนี้คู่แข่งยังซื้อไพ่ที่เห็นเพื่อทำคะแนนไม่ได้ แต่ไพ่ใหม่อาจเปลี่ยนได้|No se ve una compra que dé puntos al rival. Una carta nueva podría cambiarlo.|Görünen kartlarda rakibe puan getiren bir alım yok. Yeni kart bunu değiştirebilir.');
  add('That was the last turn of the game.','这是全局最后一步。|آخرین نوبت بازی بود.|كان هذا آخر دور في اللعبة.|นั่นคือตาสุดท้ายของเกม|Era el último turno de la partida.|Oyunun son sırasıydı.');
  add('No opposing scoring purchase was visible.','当时看不到对手能直接得分的购牌机会。|خرید امتیازی آشکاری برای رقبا نبود.|لم تكن هناك فرصة شراء ظاهرة تمنح منافسًا نقاطًا.|ตอนนั้นไม่มีไพ่ที่เห็นซึ่งคู่แข่งซื้อแล้วได้คะแนน|No se veía una compra que diera puntos al rival.|Rakipler için görünür bir puanlı alım yoktu.');
  add('Both cards give the same discount.','两张牌的折扣相同。|تخفیف هر دو کارت یکی است.|تمنح البطاقتان الخصم نفسه.|ไพ่ทั้งสองให้ส่วนลดเหมือนกัน|Ambas cartas dan el mismo descuento.|İki kartın indirimi aynı.');
  add('The original move adds no permanent discount.','原来的走法没有增加永久折扣。|حرکت اصلی تخفیف دائمی نمی‌دهد.|لا تضيف الحركة الأصلية خصمًا دائمًا.|การเล่นเดิมไม่ได้เพิ่มส่วนลดถาวร|La jugada original no añade ningún descuento permanente.|Asıl hamle kalıcı indirim sağlamıyor.');
  add('Reserving earns no discount until you buy the card.','留牌后要买下才有折扣。|کارت رزرو شده فقط پس از خرید تخفیف می‌دهد.|لا تحصل على الخصم حتى تشتري البطاقة المحجوزة.|ไพ่ที่จองจะให้ส่วนลดเมื่อซื้อแล้วเท่านั้น|La reserva solo da descuento al comprar la carta.|Ayırdığın kartı satın alınca indirim kazanırsın.');
  add('Compare two scoring routes before committing to a discount.','先比较两条得分路线，再决定要不要拿折扣。|پیش از انتخاب تخفیف، دو راه امتیازگیری را مقایسه کن.|قارن بين طريقتين للتسجيل قبل اختيار الخصم.|เทียบสองทางทำคะแนนก่อนเลือกส่วนลด|Compara dos vías para puntuar antes de elegir un descuento.|İndirime karar vermeden önce iki puan yolunu karşılaştır.');
  add('Before drawing, check if a rival can already buy your target.','拿货前，先看对手能否买走你的目标。|قبل از برداشتن کالا ببین رقیب می‌تواند کارت هدفت را بخرد یا نه.|قبل السحب تحقق إن كان منافس يستطيع شراء هدفك.|ก่อนหยิบ ดูว่าคู่แข่งซื้อไพ่เป้าหมายได้แล้วไหม|Antes de tomar fichas, mira si un rival ya puede comprar tu objetivo.|Fiş almadan önce rakibin hedefini alıp alamadığına bak.');
  add('Before drawing, check whether a rival can finish on a card you can reserve.','拿货前，看看能否留下一张能让对手结束比赛的牌。|قبل از برداشتن کالا ببین با رزرو کدام کارت می‌توانی جلوی پایان بازی به دست رقیب را بگیری.|قبل السحب ابحث عن بطاقة يمكنك حجزها لمنع منافس من إنهاء اللعبة.|ก่อนหยิบ ดูว่ามีไพ่ที่จองเพื่อกันคู่แข่งจบเกมได้ไหม|Antes de tomar fichas, mira si puedes reservar una carta con la que un rival acabaría la partida.|Fiş almadan önce rakibin oyunu bitireceği kartı ayırabilir misin, kontrol et.');
  add('Count the patron before comparing printed points.','比较牌面分数时，也要算上贵族。|هنگام مقایسه امتیاز کارت‌ها حامی را هم حساب کن.|احسب نقاط النبيل عند مقارنة نقاط البطاقات.|นับคะแนนผู้อุปถัมภ์ด้วยเมื่อเทียบแต้มบนไพ่|Al comparar puntos impresos, cuenta también al noble.|Kart puanlarını karşılaştırırken soyluyu da say.');
  add('Check for a finish before taking more goods.','拿货前，看看能否直接结束比赛。|قبل از گرفتن کالای بیشتر ببین می‌توانی بازی را تمام کنی.|قبل أخذ المزيد من السلع تحقق إن كان بإمكانك إنهاء اللعبة.|ก่อนหยิบสินค้าเพิ่ม ดูว่าจบเกมได้ไหม|Antes de tomar más bienes, mira si puedes cerrar la partida.|Daha fazla mal almadan oyunu bitirebilir misin, bak.');
  add('Before buying a discount, check which scoring turn it saves.','买折扣前，先看哪次得分能因此提前。|پیش از خرید تخفیف ببین کدام امتیاز را زودتر می‌گیری.|قبل شراء خصم تحقق متى يسرّع تسجيلك.|ก่อนซื้อส่วนลด ดูว่าช่วยทำคะแนนเร็วขึ้นตาไหน|Antes de comprar un descuento, mira qué jugada de puntos adelanta.|İndirim almadan önce hangi puanı daha erken kazandıracağına bak.');
  add('Check what you can score before spending another turn collecting.','再花一回合拿货前，先看现在能得几分。|پیش از صرف نوبتی دیگر برای جمع‌کردن، امتیاز ممکن را بررسی کن.|تحقق مما يمكنك تسجيله قبل قضاء دور آخر في الجمع.|ก่อนเสียอีกตาไปกับการเก็บ ดูว่าตอนนี้ทำคะแนนได้เท่าไร|Mira cuánto puedes puntuar antes de pasar otro turno reuniendo fichas.|Bir tur daha fiş toplamadan önce alabileceğin puana bak.');
  rows['Count the patron when comparing two buys.']=rows['Count the patron before comparing printed points.'];
  add('Keep a backup scoring card in case your first choice disappears.','准备一张备用得分牌，以防首选被拿走。|اگر انتخاب اولت از دست رفت، یک کارت امتیازی جایگزین در نظر داشته باش.|ضع بطاقة نقاط بديلة في الحسبان إذا فاتك خيارك الأول.|เผื่อไพ่ทำคะแนนสำรองไว้หากตัวเลือกแรกหายไป|Ten otra carta de puntos en mente por si desaparece tu primera opción.|İlk seçimin giderse diye ikinci bir puan kartı düşün.');
  add('In a close finish, an extra zero-point purchase can lose the tiebreak.','比分接近时，多买一张零分牌可能让你在同分时落败。|وقتی امتیازها نزدیک‌اند، یک کارت بی‌امتیاز اضافه ممکن است به باخت در تساوی بینجامد.|إذا تقاربت النتائج فقد تخسر كسر التعادل بشراء بطاقة إضافية بلا نقاط.|เมื่อคะแนนสูสี การซื้อไพ่ศูนย์แต้มเพิ่มอาจทำให้แพ้ตอนตัดสินเสมอ|En un final ajustado, una carta extra sin puntos puede costarte el desempate.|Yakın bir oyunda fazladan bir sıfır puanlı kart eşitlikte kaybettirebilir.');
  add('cards worth 3+ points','至少3分的牌|کارت‌های ۳ امتیازی و بالاتر|البطاقات ذات 3 نقاط فأكثر|ไพ่ 3 แต้มขึ้นไป|Cartas de 3 puntos o más|3 ve üzeri puanlı kartlar');
  add('1- and 2-point cards','1分和2分牌|کارت‌های ۱ و ۲ امتیازی|بطاقات النقطة والنقطتين|ไพ่ 1 และ 2 แต้ม|Cartas de 1 y 2 puntos|1 ve 2 puanlı kartlar');
  add('patrons','贵族|حامیان|النبلاء|ผู้อุปถัมภ์|Nobles|Soylular');
  add('Finished','已结束|پایان|انتهت|จบแล้ว|Finalizada|Bitti');
  add('Practice','练习|تمرین|تدريب|ฝึกเล่น|Práctica|Alıştırma');
  add('took','拿取|برداشت|أخذ|หยิบ|tomó|aldı');
  add('passed','跳过|رد شد|تخطى الدور|ผ่าน|pasó|pas geçti');
  add(', returned','，归还|، برگرداند|، أعاد|คืน|, devolvió|, iade etti');
  add('Tokens –','筹码 –|ژتون –|قطع –|เหรียญ –|Fichas –|Pullar –');
  add('Bank','筹码池|بانک|البنك|กองกลาง|Banco|Havuz');
  add('Take','拿取|بردار|خذ|หยิบ|Tomar|Al');
  add('Buy','购买|خرید|اشترِ|ซื้อ|Comprar|Satın al');
  add('Return','归还|پس بده|أعِد|คืน|Devolver|İade et');
  add('Discounts –','折扣 –|تخفیف –|خصومات –|ส่วนลด –|Descuentos –|İndirimler –');
  const patterns = [
    [/^Move #(\d+)$/, '第$1步','حرکت $1','الحركة $1','ตาที่ $1','Jugada $1','$1. hamle'],
    [/^Move (\d+) \/ (\d+)$/, '第$1步 / 共$2步','حرکت $1 از $2','الحركة $1 من $2','ตา $1 / $2','Jugada $1 / $2','Hamle $1 / $2'],
    [/^Retry #(\d+)$/, '重试第$1步','تکرار حرکت $1','أعد الحركة $1','ลองตา $1 ใหม่','Reintentar $1','$1. hamleyi tekrarla'],
    [/^Before move #(\d+)$/, '第$1步之前','پیش از حرکت $1','قبل الحركة $1','ก่อนตาที่ $1','Antes de la jugada $1','$1. hamleden önce'],
    [/^Scores by round\. Round (\d+) highlighted\.$/,'各轮得分，突出显示第$1轮。','امتیاز هر دور، دور $1 مشخص شده است.','نتائج الجولات مع تمييز الجولة $1.','คะแนนแต่ละรอบ เน้นรอบที่ $1','Puntos por ronda. Se destaca la ronda $1.','Tur puanları. $1. tur vurgulandı.'],
    [/^R(\d+)$/,'第$1轮','دور $1','ج $1','รอบ $1','R$1','T$1'],
    [/^reserved tier (I+) blind$/,'盲留$1级牌','رزرو کور سطح $1','حجز بطاقة مقلوبة من المستوى $1','จองไพ่คว่ำระดับ $1','reservó a ciegas del nivel $1','$1. seviyeden kapalı kart ayırdı'],
    [/^Coach · Move (\d+)$/, '教练 · 第$1步','مربی · حرکت $1','المدرب · الحركة $1','โค้ช · ตา $1','Entrenador · Jugada $1','Koç · Hamle $1']
  ];
  add('Earlier patron rules','旧版贵族规则|قانون قبلی حامی|قواعد النبلاء السابقة|กติกาผู้อุปถัมภ์เดิม|Reglas anteriores de nobles|Önceki soylu kuralları');
  add('Try','试试|امتحان کن|جرّب|ลอง|Prueba|Dene');
  add('Private','暗牌|مخفی|مخفية|ไพ่ลับ|Oculta|Gizli');
  add('Reserved','已预留|رزرو شده|محجوزة|จองแล้ว|Reservada|Ayrıldı');
  // The two choices share one starting hand and the same discounts.
  add('Try this turn again','重试这一步|این نوبت را دوباره بازی کن|أعد لعب هذا الدور|ลองเล่นตานี้อีกครั้ง|Repetir este turno|Bu hamleyi tekrar dene');
  add('You had','你当时有|داشتی|كان لديك|ตอนนั้นคุณมี|Tenías|Elindekiler');
  add('You bought','你买了|خریدی|اشتريت|คุณซื้อ|Compraste|Satın aldın');
  add('You took','你拿了|برداشتی|أخذت|คุณหยิบ|Tomaste|Topladın');
  add('You reserved','你预留了|رزرو کردی|حجزت|คุณจอง|Reservaste|Ayırdın');
  add('Bought','买了|خرید|اشترى|ซื้อ|Compró|Satın aldı');
  add('Took','拿了|برداشت|أخذ|หยิบ|Tomó|Topladı');
  add('Try buying','试试买这张|خرید را امتحان کن|جرّب شراءها|ลองซื้อ|Prueba a comprar|Satın almayı dene');
  add('Try taking','试试拿这些|این‌ها را بردار|جرّب أخذها|ลองหยิบ|Prueba a tomar|Toplamayı dene');
  add('Try reserving','试试预留|رزرو را امتحان کن|جرّب حجزها|ลองจอง|Prueba a reservar|Ayırmayı dene');
  add('No tokens','没有筹码|بدون ژتون|لا قطع|ไม่มีเหรียญ|Sin fichas|Pul yok');
  add('No cost','免费|رایگان|مجانًا|ฟรี|Gratis|Ücretsiz');
  add('Buy next turn','下回合买|نوبت بعد بخر|اشترِ في دورك التالي|ซื้อในตาถัดไป|Compra el próximo turno|Sonraki turda al');
  add('If you buy it later','若之后购买|اگر بعداً آن را بخری|إذا اشتريتها لاحقًا|หากซื้อในภายหลัง|Si la compras después|Daha sonra alırsan');
  add('Block a big purchase','拦下高分牌|جلوی خرید کارت پرامتیاز را بگیر|امنع شراء بطاقة عالية النقاط|กันคู่แข่งซื้อไพ่แต้มสูง|Impide una compra de muchos puntos|Yüksek puanlı kartı engelle');
  add('Check what else your rival can buy before you block.','拦截前，先看对手还买得起哪些牌。|قبل از اینکه جلوی حریفت را بگیری، ببین چه کارت‌های دیگری می‌تواند بخرد.|قبل أن تمنع خصمك من الشراء، انظر ما البطاقات الأخرى التي يستطيع شراءها.|ก่อนจะขวางคู่แข่ง ดูก่อนว่าเขายังซื้อไพ่ใบไหนได้อีกบ้าง|Antes de bloquear a tu rival, mira qué otras cartas puede comprar.|Rakibini engellemeden önce başka hangi kartları alabileceğine bak.');
  add('You can use the silk on another card.','这枚丝绸也能用来买别的牌。|می‌توانی از این ابریشم برای خرید کارت دیگری استفاده کنی.|يمكنك استخدام الحرير لشراء بطاقة أخرى.|คุณใช้ผ้าไหมซื้อไพ่ใบอื่นได้|Puedes usar la seda para comprar otra carta.|İpeği başka bir kart almak için kullanabilirsin.');
  add('Your rival could buy it for free.','对手当时可以免费买下这张牌。|حریفت می‌توانست این کارت را رایگان بخرد.|كان بإمكان خصمك شراؤها مجانًا.|ตอนนั้นคู่แข่งซื้อไพ่ใบนี้ได้ฟรี|Tu rival podía comprarla gratis.|Rakibin bu kartı ücretsiz alabilirdi.');
  add('Before spending, check if one silk would let you buy a bigger card next turn.','花筹码前，先看一枚丝绸能否让你下回合买到分数更高的牌。|پیش از خرج کردن ببین با یک ابریشم می‌توانی نوبت بعد کارتی با امتیاز بیشتر بخری یا نه.|قبل أن تنفق، تحقّق إن كانت قطعة حرير واحدة تكفي لشراء بطاقة أعلى نقاطًا في دورك التالي.|ก่อนจ่าย ลองดูว่าผ้าไหมหนึ่งเหรียญจะช่วยให้ซื้อไพ่แต้มสูงกว่าในตาหน้าได้ไหม|Antes de gastar, mira si una seda te permitiría comprar una carta de más puntos el próximo turno.|Harcamadan önce tek ipekle gelecek tur daha yüksek puanlı bir kart alabilir misin diye bak.');
  rows['Before collecting, check what you can score right away.']=rows['Check what you can score before spending another turn collecting.'];
  add('Compare the points you can earn with the same goods.','比较一下，同样的货物能换几分。|ببین با همان کالاها چقدر می‌توانی امتیاز بگیری.|قارن النقاط التي يمكنك كسبها بالبضائع نفسها.|เปรียบเทียบแต้มที่ได้จากสินค้าแบบเดียวกัน|Compara los puntos que puedes ganar con los mismos bienes.|Aynı mallarla kazanabileceğin puanları karşılaştır.');
  add('Check whether one purchase also earns a patron.','看看能否买牌时一起拿到贵族。|ببین با همین خرید می‌توانی حامی هم بگیری یا نه.|تحقّق إن كانت عملية الشراء تمنحك نبيلًا أيضًا.|ดูว่าซื้อไพ่แล้วจะได้ผู้อุปถัมภ์ด้วยไหม|Mira si al comprar también consigues un noble.|Kartı alınca bir soylu da kazanabilir misin diye bak.');
  add('Check for a winning purchase before you spend a turn setting up.','花一回合准备前，先看能否直接买牌获胜。|پیش از صرف یک نوبت برای آماده‌سازی، ببین همین حالا با خرید کارتی می‌بری یا نه.|قبل أن تقضي دورًا في التحضير، ابحث عن بطاقة تشتريها لتفوز فورًا.|ก่อนใช้หนึ่งตาเตรียมตัว ลองดูว่าซื้อไพ่ใบไหนแล้วชนะเลยได้ไหม|Antes de dedicar un turno a prepararte, mira si hay una compra que te dé la victoria.|Hazırlık için bir tur harcamadan önce sana oyunu kazandıracak bir kart var mı diye bak.');
  add('Check which cards a rival could buy before your next turn.','看看下次轮到你之前，对手能买走哪些牌。|ببین حریف پیش از نوبت بعدی تو چه کارت‌هایی می‌تواند بخرد.|انظر أي بطاقات يستطيع خصمك شراءها قبل دورك التالي.|ดูว่าคู่แข่งซื้อไพ่ใบไหนได้ก่อนถึงตาคุณอีกครั้ง|Mira qué cartas podría comprar un rival antes de tu próximo turno.|Sıra sana gelene kadar rakibinin alabileceği kartlara bak.');
  add('One silk covers the rest.','剩下的用一枚丝绸就够了。|یک ابریشم برای باقی هزینه کافی است.|قطعة حرير واحدة تكفي للباقي.|ผ้าไหมหนึ่งเหรียญจ่ายส่วนที่เหลือได้|Una seda cubre el resto.|Kalanı tek ipekle ödeyebilirsin.');
  add('A rival could buy this card now.','对手当时就能买下这张牌。|حریف همین حالا می‌تواند این کارت را بخرد.|بإمكان خصمك شراء هذه البطاقة الآن.|คู่แข่งซื้อไพ่ใบนี้ได้ทันที|Un rival podría comprar esta carta ahora.|Rakibin bu kartı hemen alabilir.');
  add('You needed','你需要|نیاز داشتی|كنت تحتاج إلى|คุณต้องใช้|Necesitabas|Gereken');
  add('You spent','你花了|خرج کردی|أنفقت|คุณจ่าย|Gastaste|Harcadığın');
  add('After your purchase','购买后|پس از خرید|بعد الشراء|หลังซื้อ|Tras comprar|Satın aldıktan sonra');
  add('Turn to review','关键一手|نوبت برای مرور|دور للمراجعة|ตาที่น่าทบทวน|Turno para revisar|İncelenecek hamle');
  add('Reserving would stop a rival from finishing.','预留这张牌就能阻止对手收官。|با رزرو می‌شد جلوی تمام کردن بازی توسط حریف را گرفت.|كان حجزها سيمنع خصمك من إنهاء اللعبة.|การจองจะกันไม่ให้คู่แข่งจบเกม|Reservarla impediría que un rival cerrara la partida.|Kartı ayırmak rakibin oyunu bitirmesini engellerdi.');
  const review = (s,tr,i) => {
    let m;
    const f=(str,...v)=>str.split('|')[i].replace(/@(\d)/g,(_,n)=>v[n]);
    const goods=x=>x.replace(/\b(porcelain|glass|tea|spices?|gems?|silk)\b/gi,w=>tr(/^spice$/i.test(w)?'Spices':w[0].toUpperCase()+w.slice(1).replace(/^ems$/,'em')));
    const refs=x=>goods(x).replace(/\breserved /g,f('预留|رزرو |محجوزة |จอง |reserva |ayrılan '));
    const take=x=>goods(x.replace(/^two (\w+) tokens$/,'2 $1').replace(/ and /g,', '));
    const prize=p=>p?' (+'+tr(p)+')':'';
    const points=n=>i===2?({1:'نقطة',2:'نقطتين'}[n]||n+(n>=3&&n<=10?' نقاط':' نقطة')):f('@0分|@0 امتیاز|@0 نقاط|@0 แต้ม|@0 pt|@0 puan',n);
    const late=x=>x.startsWith('the missing ')?goods(x.slice(12)):f('差额|کسری|النقص|ส่วนที่ขาด|lo que falta|eksiği');
    if((m=s.match(/^(\d+) points? now or (\d+) next turn\?$/)))return f('现在拿@0分，还是下回合拿@1分？|الان @0 امتیاز یا نوبت بعد @1؟|@0 الآن أم @1 في دورك التالي؟|เอา @0 แต้มตอนนี้ หรือ @1 แต้มตาหน้า?|¿@0 ahora o @1 el próximo turno?|Şimdi @0 puan mı, gelecek tur @1 mi?',i===2||i===4?points(m[1]):m[1],i===2?points(m[2]):m[2]);
    if((m=s.match(/^For (\d+) points?$/)))return f('拿@0分需要|برای @0 امتیاز|لكسب @0|เพื่อรับ @0 แต้ม|Para ganar @0|@0 puan için',i===2||i===4?points(m[1]):m[1]);
    if((m=s.match(/^Your rival could pay (\d+ .+)\.$/)))return f('对手当时能付出@0买下这张牌。|حریفت می‌توانست @0 بپردازد.|كان بإمكان خصمك دفع @0.|ตอนนั้นคู่แข่งจ่าย @0 ได้|Tu rival podía pagar @0.|Rakibin @0 ödeyebilirdi.',tr(m[1]));
    if((m=s.match(/^Reserve this card and their best visible purchase drops from (\d+) points to (\d+)\.$/)))return f('预留这张牌，对手买明牌的单次最高得分就从@0降到@1。|اگر این کارت را رزرو کنی، بیشترین امتیازی که حریفت می‌تواند با خرید یکی از کارت‌های قابل‌مشاهده بگیرد از @0 به @1 کاهش می‌یابد.|إذا حجزت هذه البطاقة، ينخفض أقصى ما يمكن لخصمك كسبه بشراء بطاقة ظاهرة من @0 إلى @1.|ถ้าจองไพ่ใบนี้ แต้มสูงสุดที่คู่แข่งจะได้จากการซื้อไพ่ที่เห็นหนึ่งใบจะลดจาก @0 เหลือ @1|Si reservas esta carta, el máximo que tu rival puede sumar con una carta visible baja de @0 a @1.|Bu kartı ayırırsan rakibin görünen kartlardan birini alarak @0 yerine en fazla @1 kazanabilir.',points(m[1]),points(m[2]));
    if((m=s.match(/^This card was also a threat in (\d+) earlier games?\.$/))){
      const n=Number(m[1]);
      const games=n===1?'مباراة سابقة':n===2?'مباراتين سابقتين':n+(n>=3&&n<=10?' مباريات سابقة':' مباراة سابقة');
      return f('之前有@0局，这张牌也构成了威胁。|این کارت در @0 بازی قبلی هم تهدید بود.|شكّلت هذه البطاقة خطرًا أيضًا في @1.|ไพ่ใบนี้เป็นภัยใน @0 เกมก่อนหน้าด้วย|Esta carta también fue una amenaza en @2.|Bu kart daha önce @0 maçta da tehdit oluşturdu.',n,games,n===1?'1 partida anterior':n+' partidas anteriores');
    }
    const item=key=>i===2&&/^gems?$/.test(key)?'جواهر':goods(key).toLocaleLowerCase(i===5?'tr':'en');
    if((m=s.match(/^No (porcelain|glass|tea|spices|gems) left in the bank\.$/)))return f('筹码池里没有@0了。|در بانک دیگر @0 نمانده است.|نفدت قطع ال@0 من البنك.|กองกลางไม่มี@0เหลือแล้ว|No quedan fichas de @0 en el banco.|Havuzda @0 kalmadı.',item(m[1]));
    if((m=s.match(/^Silk covers the missing (porcelain|glass|tea|spice|gem)\.$/)))return f('用丝绸补上缺的那枚@0。|ابریشم جای @0 را می‌گیرد.|الحرير يعوّض قطعة ال@0 الناقصة.|ใช้ผ้าไหมแทน@0ที่ขาดได้|La seda cubre la ficha de @0 que falta.|Eksik @0 pulu yerine ipek kullanabilirsin.',item(m[1]));
    if((m=s.match(/^You had (\d+) (porcelain|glass|tea|spices?|gems?)\. You needed (\d+) in total\.$/)))return f('你当时有@0枚@1，需要@2枚。|@0 @1 داشتی و @2 لازم بود.|كان لديك @0 من قطع ال@1 والمطلوب @2.|คุณมี@1 @0 เหรียญ แต่ต้องใช้ @2 เหรียญ|Tenías @0 @3 de @1 y necesitabas @2.|Elinde @0 @1 vardı, @2 gerekiyordu.',m[1],item(m[2]),m[3],m[1]==='1'?'ficha':'fichas');
    if(/^\d+ (?:porcelain|glass|tea|spices?|gems?|silk)(?: \+ \d+ (?:porcelain|glass|tea|spices?|gems?|silk))*$/.test(s)){
      return s.replace(/(\d+) (\w+)/g,(_,n,key)=>{
        const label=i===4&&/^gems?$/.test(key)&&n!=='1'?'gemas':i===4&&key==='spice'?'especia':i===2&&key==='gem'?'جوهرة':item(key);
        return f('@0枚@1|@0 @1|@0 @1|@1 @0|@0 @1|@0 @1',n,label);
      });
    }
    if((m=s.match(/^had two free ways to get the (\w+) discount\.$/)))return f('有两张免费牌都能给@0折扣。|· دو کارت رایگان با تخفیف @0|· بطاقتان مجانيتان تمنحان خصم @0|มีไพ่ฟรีสองใบที่ให้ส่วนลด@0|· Dos cartas gratis con descuento de @0.|· @0 indirimi veren iki ücretsiz kart.',goods(m[1]));
    if((m=s.match(/^Buy the only free (\w+) card first\.$/)))return f('先买唯一免费的@0牌。|اول تنها کارت رایگان @0 را بخر.|اشترِ أولًا بطاقة @0 المجانية الوحيدة.|ซื้อไพ่@0ใบเดียวที่ฟรีก่อน|Compra primero la única carta gratis de @0.|Önce ücretsiz olan tek @0 kartını al.',goods(m[1]));
    if((m=s.match(/^needed just one (\w+) discount for a 3-point patron\.$/)))return f('只差一个@0折扣就能拿到3分贵族。|· فقط یک تخفیف @0 تا حامی ۳ امتیازی|· خصم @0 واحد فقط لكسب نبيل بقيمة ٣ نقاط|ขาดส่วนลด@0อีกหนึ่งใบก็ได้ผู้อุปถัมภ์ 3 แต้ม|· Faltaba un descuento de @0 para conseguir un noble de 3 puntos.|· 3 puanlık soylu için sadece bir @0 indirimi eksikti.',goods(m[1]));
    if((m=s.match(/^could already buy that card for (\d+) points?\.$/)))return f('当时就能买下那张牌，拿到@0。|· امکان خرید همان موقع برای کسب @0|· كان بالإمكان شراء تلك البطاقة فورًا وكسب @0|ซื้อไพ่ใบนั้นได้ทันทีเพื่อรับ @0|· Ya era posible comprar esa carta y sumar @0.|· O kartı hemen alıp @0 kazanmak mümkündü.',points(m[1]));
    if((m=s.match(/^(?:was|were) one (\w+) token short of (\d+) points?\.$/)))return f('只差一枚@0筹码就能拿@1。|· فقط یک ژتون @0 تا کسب @1|· قطعة @0 واحدة فقط لكسب @1|ขาด@0แค่หนึ่งเหรียญก็ได้ @1|· Faltaba una ficha de @0 para sumar @1.|· @1 için bir @0 pulu eksikti.',goods(m[1]),points(m[2]));
    if((m=s.match(/^chose (\w+) while the last (\w+) was available\.$/)))return f('拿了@0，当时还能拿最后一枚@1。|· انتخاب @0 وقتی هنوز آخرین ژتون @1 مانده بود|· اختيار @0 مع بقاء آخر قطعة @1|เลือก@0ทั้งที่ยังมี@1เหรียญสุดท้าย|· Elección de @0 cuando aún quedaba la última ficha de @1.|· Son @1 pulu hâlâ varken @0 seçildi.',goods(m[1]),goods(m[2]));
    if((m=s.match(/^Take (\w+) instead to set up (\d+) points? over two turns\.$/)))return f('改拿@0，争取两回合拿到@1。|به‌جایش @0 بردار تا در دو نوبت @1 بگیری.|خذ @0 بدلًا منها لتتمكن من كسب @1 في دورين.|เปลี่ยนไปหยิบ@0เพื่อเตรียมทำ @1 ในสองตา|Toma @0 en su lugar para poder sumar @1 en dos turnos.|İki turda @1 kazanmak için onun yerine @0 al.',goods(m[1]),points(m[2]));
    if((m=s.match(/^could score (\d+) points? instead of (\d+)\.$/)))return f('本可以拿@0，实际拿了@1。|· امکان کسب @0 به‌جای @1|· كان بالإمكان كسب @0 بدلًا من @1|ทำได้ @0 แทน @1|· Opción de sumar @0 en vez de @1.|· @1 yerine @0 kazanmak mümkündü.',points(m[1]),points(m[2]));
    if((m=s.match(/^had (\d+) free purchases worth no points\.$/)))return f('买了@0张免费的零分牌。|· خرید @0 کارت رایگان بدون امتیاز|· بطاقات مجانية بلا نقاط (@0)|ซื้อไพ่ฟรีที่ไม่มีแต้ม @0 ใบ|· @0 compras gratis sin puntos.|· Puan getirmeyen @0 ücretsiz kart alındı.',m[1]);
    if((m=s.match(/^could take (\d+) points? without spending tokens\.$/)))return f('不用花筹码就能拿@0。|· امکان کسب @0 بدون خرج ژتون|· كان بالإمكان كسب @0 من دون إنفاق أي قطعة|รับ @0 ได้โดยไม่เสียเหรียญ|· @0 al alcance sin gastar fichas.|· Pul harcamadan @0 kazanmak mümkündü.',points(m[1]));
    if((m=s.match(/^Pay (.+) for (\d+) points?\.$/)))return f('付@0，拿@1。|@0 بده و @1 بگیر.|ادفع @0 لكسب @1.|จ่าย @0 เพื่อรับ @1|Paga @0 para sumar @1.|@0 ödeyip @1 kazan.',goods(m[1]),points(m[2]));
    if((m=s.match(/^scored (\d+) points? with one card\.$/)))return f('一张牌拿到@0。|· @0 از یک کارت|· @0 من بطاقة واحدة|ได้ @0 จากไพ่ใบเดียว|· @0 con una sola carta.|· Tek karttan @0.',points(m[1]));
    if((m=s.match(/^Buying this card could have earned (\d+) points?\.$/)))return f('买这张牌就能拿@0。|با خرید این کارت می‌شد @0 گرفت.|كان شراء هذه البطاقة يمنح @0.|ซื้อไพ่ใบนี้จะได้ @0|Comprar esta carta daba @0.|Bu kartı almak @0 kazandırabilirdi.',points(m[1]));
    if((m=s.match(/^One silk could have earned (\d+) points instead of (\d+)\.$/)))return f('花一枚丝绸就能拿@0，而不是@1。|با یک ابریشم می‌شد به‌جای @1، @0 گرفت.|بقطعة حرير واحدة كان يمكن كسب @0 بدلًا من @1.|ใช้ผ้าไหมหนึ่งเหรียญก็ได้ @0 แทน @1|Una ficha de seda habría dado @0 en vez de @1.|Bir ipekle @1 yerine @0 alınabilirdi.',points(m[1]),points(m[2]));
    if((m=s.match(/^(.+) scored (\d+) more from cards and (\d+) more from patrons\.$/))){
      if(m[1]==='You')return f('你靠卡牌多拿了@0，靠贵族多拿了@1。|از کارت‌ها @0 و از حامیان @1 بیشتر گرفتی.|تفوقت بفارق @0 من البطاقات و@1 من النبلاء.|คุณได้แต้มมากกว่าจากไพ่ @0 และจากขุนนาง @1|Sacaste @0 más con cartas y @1 más con nobles.|Kartlardan @0, soylulardan @1 daha fazla kazandın.',points(m[2]),points(m[3]));
      return f('@0靠卡牌多拿了@1，靠贵族多拿了@2。|@0 از کارت‌ها @1 و از حامیان @2 بیشتر گرفت.|تفوق @0 بفارق @1 من البطاقات و@2 من النبلاء.|@0 ได้แต้มมากกว่าจากไพ่ @1 และจากขุนนาง @2|@0 sacó @1 más con cartas y @2 más con nobles.|@0 kartlardan @1, soylulardan @2 daha fazla kazandı.',tr(m[1]),points(m[2]),points(m[3]));
    }
    if((m=s.match(/^(.+) scored (\d+) more from (cards|patrons)\.$/))){
      const source=m[3]==='cards'?f('卡牌|کارت‌ها|البطاقات|ไพ่|cartas|kartlardan'):f('贵族|حامیان|النبلاء|ขุนนาง|nobles|soylulardan');
      if(m[1]==='You')return f('你靠@0多拿了@1。|از @0، @1 بیشتر گرفتی.|تفوقت بفارق @1 من @0.|คุณได้แต้มจาก@0มากกว่า @1|Sacaste @1 más con @0.|@0 @1 daha fazla kazandın.',i===5?source[0].toUpperCase()+source.slice(1):source,points(m[2]));
      return f('@0靠@1多拿了@2。|@0 از @1، @2 بیشتر گرفت.|تفوق @0 بفارق @2 من @1.|@0 ได้แต้มจาก@1มากกว่า @2|@0 sacó @2 más con @1.|@0 @1 @2 daha fazla kazandı.',tr(m[1]),source,points(m[2]));
    }
    if((m=s.match(/^Take (\w+) instead of (\w+)$/))){
      return f('把@1换成@0|به‌جای @1، @0 بردار|خذ @0 بدلًا من @1|หยิบ@0แทน@1|Toma @0 en vez de @1|@1 yerine @0 al',goods(m[1]),goods(m[2]));
    }
    if((m=s.match(/^The first discount covers the last (\w+)\. A rival could still reserve either card\.$/))){
      return f('第一张牌的折扣正好补齐最后一枚@0。对手仍可能预留其中一张。|تخفیف کارت اول جای آخرین @0 را می‌گیرد. حریف هنوز می‌تواند یکی از دو کارت را رزرو کند.|خصم البطاقة الأولى يغطي آخر قطعة من @0. ما زال بإمكان الخصم حجز أي من البطاقتين.|ส่วนลดใบแรกช่วยจ่าย@0ที่ขาดอยู่หนึ่งเหรียญ คู่แข่งยังจองใบใดใบหนึ่งได้|El primer descuento cubre la última ficha de @0. Un rival aún podría reservar cualquiera de las dos cartas.|İlk indirim eksik @0 fişini karşılar. Rakibin iki karttan birini hâlâ ayırabilir.',goods(m[1]));
    }
    if((m=s.match(/^(.+) wins$/)))return f('@0获胜|@0 برنده شد|فاز @0|@0 ชนะ|Gana @0|@0 kazandı',tr(m[1]));
    if((m=s.match(/^(.+ & .+) tie$/)))return f('@0并列获胜|@0 برنده مشترک|فوز مشترك بين @0|@0 ชนะร่วมกัน|Victoria compartida de @0|@0 birlikte kazandı',m[1].split(' & ').map(tr).join(' & '));
    if((m=s.match(/^(\d+) moves?$/)))return f('@0步|@0 حرکت|@0 حركة|@0 ตา|@0 jug.|@0 hamle',m[1]);
    if((m=s.match(/^(\d+) (card|patron)s?$/))){
      const unit=m[2]==='card'?f('张牌| کارت| بطاقة| ใบ| carta| kart'):f('位贵族| حامی| نبيل| ผู้อุปถัมภ์| noble| soylu');
      return m[1]+unit+(i===4&&m[1]!=='1'?'s':'');
    }
    if(s.startsWith('Reserved · Private · ')||s.includes(', Private · ')){
      return s.replace(/Reserved · /g,()=>tr('Reserved')+' · ').replace(/Private · /g,()=>tr('Private')+' · ');
    }
    if((m=s.match(/^Goal (\d+)$/)))return f('目标@0分|هدف @0|الهدف @0|เป้าหมาย @0|Meta @0|Hedef @0',m[1]);
    if((m=s.match(/^(.+) and (.+) tied on points and purchases\. They share the win\.$/)))return f('@0和@1得分和购牌数相同，共同获胜。|@0 و @1 با امتیاز و خرید برابر، هر دو برنده شدند.|تساوى @0 و@1 في النقاط والمشتريات، فتشاركا الفوز.|@0 กับ @1 คะแนนและจำนวนไพ่เท่ากัน จึงชนะร่วมกัน|@0 y @1 empataron en puntos y compras. Comparten la victoria.|@0 ve @1 aynı puan ve kart sayısıyla birlikte kazandı.',tr(m[1]),tr(m[2]));
    if((m=s.match(/^(.+) won the tie with (\d+) purchases to (\d+)\.$/)))return f('同分，@0买牌较少获胜（@1比@2）。|@0 در تساوی با خرید کمتر برد (@1 در برابر @2).|حسم @0 التعادل بشراء بطاقات أقل (@1 مقابل @2).|@0 ชนะตอนเสมอเพราะซื้อไพ่น้อยกว่า (@1 ต่อ @2)|@0 ganó el desempate con @1 compras frente a @2.|@0 daha az kartla eşitliği bozdu (@1 / @2).',tr(m[1]),m[2],m[3]);
    if((m=s.match(/^(?:Both bought (\d+) cards\. )?(.+) scored (\d+) from (.+)\. (.+) got (\d+|none) from them\.$/))){
      const equal=m[1]?f('双方都买了@0张牌。|هر دو @0 کارت خریدند. |اشترى كل منهما @0 بطاقة. |ทั้งคู่ซื้อ @0 ใบ |Ambos compraron @0 cartas. |İki taraf da @0 kart aldı. ',m[1]):'';
      return equal+tr(m[4])+' · '+tr(m[2])+' '+points(m[3])+' / '+tr(m[5])+' '+points(m[6]==='none'?0:m[6]);
    }
    if((m=s.match(/^Reserve (.+)\. Silk covers (.+) for (\d+) points? next turn\.$/)))return f('预留@0。用丝绸补@1，下回合可得@2。|@0 را رزرو کن. با ابریشم به جای @1 نوبت بعد @2 بگیر.|احجز @0. عوّض @1 بالحرير لتحصل على @2 في دورك المقبل.|จอง @0 ใช้ผ้าไหมแทน @1 ตาหน้าได้ @2|Reserva @0. Usa seda para cubrir @1 y gana @2 en tu próximo turno.|@0 kartını ayır. İpekle @1 açığını kapatıp sonraki tur @2 al.',refs(m[1]),late(m[2]),points(m[3]));
    if((m=s.match(/^Reserving (.+) would have blocked one way to finish\.$/)))return f('预留@0就能堵住一种收官方式。|رزرو @0 یک راه پایان بازی را می‌بست.|كان حجز @0 سيمنع إحدى طرق إنهاء اللعبة.|การจอง @0 จะปิดทางจบเกมได้หนึ่งทาง|Reservar @0 habría cerrado una vía para terminar la partida.|@0 kartını ayırmak bir bitiriş yolunu kapatırdı.',refs(m[1]));
    if((m=s.match(/^Buying (.+) instead of (.+) would have (?:put (.+) ahead (\d+–\d+)|scored (\d+) points?(?: with (.+))? instead of (\d+))\.$/))){
      const old=m[2];
      const action=old==='reserving'?tr('Reserve'):old.startsWith('taking ')?tr('Take')+' '+take(old.slice(7)):
        f('买@0折扣|خرید تخفیف @0|شراء خصم @0|ซื้อส่วนลด @0|Comprar descuento de @0|@0 indirimi alma',goods(old.slice(9,-9)));
      const effect=m[3]?f('@0以@1领先|@0 با @1 پیش می‌افتاد|يتقدم @0 بنتيجة @1|@0 จะนำ @1|Ventaja de @0 por @1|@0, @1 öne geçerdi',tr(m[3]==='you'?'You':m[3]),m[4]):points(m[7])+' → '+points(m[5])+prize(m[6]);
      return f('@0改为买@1|به‌جای «@0» خرید @1|شراء @1 بدلًا من «@0»|ซื้อ @1 แทน «@0»|Comprar @1 en lugar de «@0»|«@0» yerine @1 al',action,refs(m[1]))+' · '+effect;
    }
    if((m=s.match(/^(.+) scored (\d+) points?(?: with (.+))?\.$/)))return refs(m[1])+prize(m[3])+' · +'+points(m[2]);
    if((m=s.match(/^Score (\d+) points? now(?: including (.+?))? instead of (\d+)\.(?: (.+) can also afford it\.)?$/)))return f('这一步可从@0提升到@1。|همین حالا به جای @0، @1 بگیر.|سجّل @1 الآن بدلًا من @0.|ได้ @1 ทันทีแทน @0|Suma @1 ahora en vez de @0.|Şimdi @0 yerine @1 al.',points(m[3]),points(m[1])+prize(m[2]))+(m[4]?f('@0也买得起。| @0 هم می‌تواند آن را بخرد.| يستطيع @0 شراءها أيضًا.| @0 ก็ซื้อได้| @0 también puede comprarla.| @0 da alabilir.',tr(m[4])):'');
    if((m=s.match(/^Scored (\d+) points?(?: including (.+))? and gained a (\w+) discount\.$/)))return points(m[1])+prize(m[2])+' · '+f('获得@0折扣|گرفتن تخفیف @0|كسب خصم @0|ได้ส่วนลด @0|Descuento de @0|@0 indirimi',goods(m[3]));
    if((m=s.match(/^(.+) can afford it\. (?:Silk covers (.+)\. Buy it next turn for (\d+) points?|Reserving stops that (\d+)-point finish, but you still need more tokens to buy it)\.$/))){
      return f('@0买得起。|@0 می‌تواند آن را بخرد. |يستطيع @0 شراءها. |@0 ซื้อได้แล้ว |@0 puede comprarla. |@0 alabilir. ',tr(m[1]))+(m[4]?
        f('预留能阻止对手以@0分收官，但还需筹码才能买。|رزرو جلوی پایان با @0 امتیاز را می‌گیرد ولی برای خرید ژتون لازم داری.|يمنع الحجز النهاية عند @0 نقطة، لكنك تحتاج قطعًا أخرى للشراء.|จองเพื่อกันจบที่ @0 แต้ม แต่ยังต้องหาเหรียญเพิ่มเพื่อซื้อ|Reservarla evita un cierre con @0 puntos, pero aún faltan fichas para comprarla.|Ayırmak @0 puanlık bitişi önler ama almak için fiş gerekir.',m[4]):
        f('用丝绸补@0，下回合买下可得@1。|ابریشم جای @0 را می‌گیرد. نوبت بعد با خریدش @1 بگیر.|الحرير يعوّض @0. اشترها في دورك المقبل لتكسب @1.|ใช้ผ้าไหมแทน @0 แล้วซื้อตาหน้าเพื่อรับ @1|La seda cubre @0. Cómprala en tu próximo turno por @1.|İpek @0 açığını kapatır. Sonraki tur alıp @1 kazan.',late(m[2]),points(m[3])));
    }
    if((m=s.match(/^(.+) could (?:still )?buy (.+) for (\d+) points?\.$/)))return f('@0能买@1，得@2。|@0 می‌تواند با خرید @1، @2 بگیرد.|يمكن أن يشتري @0 بطاقة @1 ويكسب @2.|@0 ซื้อ @1 ได้ @2|@0 podría comprar @1 y sumar @2.|@0, @1 alarak @2 kazanabilir.',tr(m[1]),refs(m[2]),points(m[3]));
    if((m=s.match(/^(\w+) discount · (?:saves one token on (.+)|helps no other visible scoring card)\. (?:It counts toward (.+)|It helps no current patron)\.$/))){
      const target=m[2]?f('以下每张省一枚|صرفه‌جویی یک ژتون در هر کارت|توفر قطعة لكل بطاقة|ประหยัดใบละ 1 เหรียญ|Ahorra 1 ficha en cada carta|Her kartta 1 fiş tasarruf')+' · '+refs(m[2]):f('其他可见得分牌用不上|به کارت امتیازی دیگری کمک نمی‌کند|لا يفيد بطاقات النقاط الظاهرة الأخرى|ไม่ช่วยไพ่ทำคะแนนใบอื่นที่เห็น|No ayuda a otras cartas de puntos visibles|Görünen başka puan kartında geçmiyor');
      return f('@0折扣|تخفیف @0|خصم @0|ส่วนลด @0|Descuento de @0|@0 indirimi',goods(m[1]))+' · '+target+' · '+(m[3]?tr('patrons')+' '+m[3].split(', ').map(tr).join(', '):f('当前贵族用不上|برای حامی فعلی سودی ندارد|لا يفيد مع النبلاء الحاليين|ไม่ช่วยผู้อุปถัมภ์ที่มีอยู่|No ayuda con los nobles actuales|Mevcut soylulara yaramaz'));
    }
    if((m=s.match(/^(.+) · returned (.+)$/)))return tr(m[1])+' · '+tr('Return')+' '+goods(m[2]);
    if((m=s.match(/^Took (.+)$/)))return tr('took')+' '+take(m[1]);
    if((m=s.match(/^(Bought|Reserved) ((?:[A-D]‑I{1,3}|reserved) \w+(?: #\d+)?)$/)))return f(m[1]==='Bought'?'买了@0|خرید @0|اشترى @0|ซื้อ @0|Compró @0|@0 aldı':'预留了@0|رزرو @0|حجز @0|จอง @0|Reservó @0|@0 ayırdı',refs(m[2]));
    if((m=s.match(/^Try · (Buy|Reserve) (.+)$/)))return tr('Try')+' · '+tr(m[1])+' '+refs(m[2]);
    return null;
  };
  window.SilRoText.add(rows,patterns,review);
})();
