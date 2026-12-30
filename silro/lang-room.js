// Private-table lobby, invite and connection states.
(() => {
  const rows={};
  for (const line of `
Invalid deck.|请选择有效的牌组。|دستهٔ کارت نامعتبر است.|مجموعة بطاقات غير صالحة.|สำรับไพ่ไม่ถูกต้อง|Baraja no válida.|Geçersiz deste.
Sit here|坐这里|اینجا بنشین|اجلس هنا|นั่งตรงนี้|Sentarme aquí|Buraya otur
Make host|设为房主|میزبان کن|تعيين مضيف|ตั้งเป็นเจ้าห้อง|Hacer anfitrión|Oda sahibi yap
Make this player the host?|将房主交给这位玩家吗？|این بازیکن میزبان شود؟|تعيين هذا اللاعب مضيفًا؟|ให้ผู้เล่นนี้เป็นเจ้าห้องไหม|¿Hacer anfitrión a este jugador?|Bu oyuncu oda sahibi olsun mu?
Leave this room?|确定离开房间吗？|از اتاق خارج می‌شوی؟|هل تغادر الغرفة؟|ออกจากห้องนี้ไหม|¿Salir de la sala?|Odadan çıkılsın mı?
Leave this game? A Standard bot will take your seat.|确定离开本局吗？标准电脑将接替你。|از بازی خارج می‌شوی؟ یک ربات معمولی جای تو بازی می‌کند.|هل تغادر اللعبة؟ سيأخذ روبوت عادي مكانك.|ออกจากเกมไหม บอตระดับมาตรฐานจะเล่นแทนคุณ|¿Salir de la partida? Un bot estándar jugará por ti.|Oyundan çıkılsın mı? Yerine standart bir bot oynayacak.
Choose another player.|请选择其他玩家。|بازیکن دیگری انتخاب کن.|اختر لاعبًا آخر.|เลือกผู้เล่นคนอื่น|Elige a otro jugador.|Başka bir oyuncu seç.
Choose an empty seat.|请选择空位。|یک صندلی خالی انتخاب کن.|اختر مقعدًا شاغرًا.|เลือกที่นั่งว่าง|Elige un asiento libre.|Boş bir yer seç.
That seat is taken.|这个座位已有人。|این صندلی پر است.|هذا المقعد مشغول.|ที่นั่งนี้มีคนแล้ว|Ese asiento está ocupado.|Bu yer dolu.
Only the host can do that.|只有房主可以操作。|فقط میزبان می‌تواند این کار را انجام دهد.|وحده المضيف يستطيع فعل ذلك.|เฉพาะเจ้าห้องเท่านั้น|Solo el anfitrión puede hacerlo.|Bunu yalnızca oda sahibi yapabilir.
Rematch|再来一局|بازی دوباره|إعادة المباراة|เล่นอีกครั้ง|Revancha|Rövanş
Accept rematch|接受再战|پذیرش بازی دوباره|قبول إعادة المباراة|ตอบรับการเล่นอีกครั้ง|Aceptar revancha|Rövanşı kabul et
Cancel request|取消邀请|لغو درخواست|إلغاء الطلب|ยกเลิกคำขอ|Cancelar solicitud|İsteği iptal et
Waiting for|等待|در انتظار|بانتظار|กำลังรอ|Esperando a|Beklenen
Ready to play|准备就绪|آمادهٔ بازی|جاهز للعب|พร้อมเล่น|Listos para jugar|Hazır olanlar
Watch replay|观看回放|دیدن بازپخش|مشاهدة التسجيل|ดูย้อนหลัง|Ver repetición|Tekrarı izle
won a patron|获得了贵人|حامی گرفت|فاز براعٍ|ได้รับผู้อุปถัมภ์|consiguió un mecenas|bir hami kazandı
You’re invited|邀请你来玩|دعوت شده‌ای|أنت مدعو|คุณได้รับเชิญ|Te han invitado|Davet edildin
2–4 players|2–4 人|۲ تا ۴ نفر|٢–٤ لاعبين|2–4 คน|2–4 jugadores|2–4 oyuncu
Random first turn|随机先手|شروع تصادفی|بداية عشوائية|สุ่มคนเริ่ม|Inicio al azar|Rastgele başlangıç
Your nickname|昵称|نام مستعار|اسمك المستعار|ชื่อเล่น|Tu apodo|Takma adın
Up to 12 characters|最多 12 个字|حداکثر ۱۲ نویسه|حتى ١٢ حرفًا|สูงสุด 12 ตัวอักษร|Hasta 12 caracteres|En fazla 12 karakter
Join room|加入房间|پیوستن به اتاق|انضم للغرفة|เข้าห้อง|Unirse a la sala|Odaya katıl
Create room|创建房间|ساخت اتاق|أنشئ غرفة|สร้างห้อง|Crear sala|Oda kur
No account needed.|无需注册。|حساب لازم نیست.|لا حاجة لحساب.|ไม่ต้องมีบัญชี|No necesitas cuenta.|Hesap gerekmez.
Room code|房间码|کد اتاق|رمز الغرفة|รหัสห้อง|Código de sala|Oda kodu
Copy code|复制房间码|کپی کد|انسخ الرمز|คัดลอกรหัส|Copiar código|Kodu kopyala
Room code copied.|房间码已复制。|کد اتاق کپی شد.|نُسخ رمز الغرفة.|คัดลอกรหัสห้องแล้ว|Código de sala copiado.|Oda kodu kopyalandı.
Ask your host for the four-digit code.|向房主要四位数房间码。|کد چهاررقمی را از میزبان بگیر.|اطلب الرمز المكوّن من أربعة أرقام من المضيف.|ขอรหัส 4 หลักจากเจ้าห้อง|Pide el código de cuatro cifras al anfitrión.|Dört haneli kodu oda sahibinden iste.
You’ll get a four-digit code to share.|创建后，把四位数房间码发给朋友。|یک کد چهاررقمی برای دعوت از دوستانت می‌گیری.|ستحصل على رمز من أربعة أرقام لمشاركته مع أصدقائك.|คุณจะได้รับรหัส 4 หลักเพื่อแชร์กับเพื่อน|Recibirás un código de cuatro cifras para compartir.|Paylaşmak için dört haneli bir kod alacaksın.
Enter all four digits.|请输入完整的四位数房间码。|هر چهار رقم را وارد کن.|أدخل الأرقام الأربعة كاملة.|กรอกรหัสให้ครบ 4 หลัก|Escribe las cuatro cifras.|Dört haneyi de gir.
Check the room code and try again.|请核对房间码后重试。|کد اتاق را بررسی کن و دوباره تلاش کن.|تحقق من رمز الغرفة وحاول مجددًا.|ตรวจสอบรหัสห้องแล้วลองอีกครั้ง|Revisa el código de sala e inténtalo de nuevo.|Oda kodunu kontrol edip tekrar dene.
Too many attempts. Try again in a minute.|尝试次数太多，请稍等一分钟再试。|تعداد تلاش‌ها زیاد است. یک دقیقه دیگر دوباره امتحان کن.|محاولات كثيرة. حاول مجددًا بعد دقيقة.|ลองหลายครั้งเกินไป โปรดลองอีกครั้งใน 1 นาที|Demasiados intentos. Vuelve a intentarlo en un minuto.|Çok fazla deneme. Bir dakika sonra tekrar dene.
No room codes available. Try again later.|暂无可用房间码，请稍后重试。|در حال حاضر کدی در دسترس نیست. بعداً دوباره تلاش کن.|لا توجد رموز غرف متاحة. حاول لاحقًا.|ไม่มีรหัสห้องว่าง โปรดลองอีกครั้งภายหลัง|No quedan códigos de sala. Inténtalo más tarde.|Kullanılabilir oda kodu yok. Daha sonra tekrar dene.
Open seat|空位|جای خالی|مقعد شاغر|ที่ว่าง|Asiento libre|Boş yer
Add bot|添加电脑|افزودن ربات|أضف روبوتًا|เพิ่มบอต|Añadir bot|Bot ekle
Remove bot|移除电脑|حذف ربات|إزالة الروبوت|ลบบอต|Quitar bot|Botu kaldır
Bot|电脑|ربات|روبوت|บอต|Bot|Bot
Bot difficulty|电脑难度|درجهٔ سختی ربات|مستوى الروبوت|ระดับความยากของบอต|Dificultad del bot|Bot zorluğu
Only the host can change bots.|只有房主可以调整电脑。|فقط میزبان می‌تواند ربات‌ها را تغییر دهد.|وحده المضيف يستطيع تغيير الروبوتات.|เฉพาะเจ้าห้องเท่านั้นที่เปลี่ยนบอตได้|Solo el anfitrión puede cambiar los bots.|Botları yalnızca oda sahibi değiştirebilir.
Invalid bot selection.|请选择有效的电脑难度。|انتخاب ربات نامعتبر است.|اختيار الروبوت غير صالح.|เลือกบอตไม่ถูกต้อง|Selección de bot no válida.|Geçersiz bot seçimi.
Host|房主|میزبان|المضيف|เจ้าห้อง|Anfitrión|Oda sahibi
Guest|来宾|مهمان|ضيف|แขก|Invitado|Misafir
All four seats are taken.|已满四人。|هر چهار جا پر است.|المقاعد الأربعة مشغولة.|ครบสี่คนแล้ว|La mesa está llena.|Dört yer de dolu.
Share invite|分享邀请|ارسال دعوت|شارك الدعوة|แชร์คำเชิญ|Compartir invitación|Daveti paylaş
Copy link|复制链接|کپی پیوند|انسخ الرابط|คัดลอกลิงก์|Copiar enlace|Bağlantıyı kopyala
Anyone with the link can join until the game starts.|开局前，持链接者均可加入。|تا شروع بازی هر کس پیوند را داشته باشد می‌تواند وارد شود.|يمكن لكل من لديه الرابط الانضمام قبل بدء اللعب.|ใครมีลิงก์ก็เข้าร่วมได้ก่อนเริ่มเกม|Cualquiera con el enlace puede unirse antes de empezar.|Oyun başlayana kadar bağlantıyı alan herkes katılabilir.
Your table|你的牌桌|میز تو|طاولتك|โต๊ะของคุณ|Tu mesa|Masan
Waiting for friends|等待朋友|در انتظار دوستان|بانتظار الأصدقاء|รอเพื่อน|Esperando amigos|Arkadaşların bekleniyor
Waiting for the host to start…|等待房主开始…|در انتظار شروع میزبان…|بانتظار بدء المضيف…|รอเจ้าห้องเริ่มเกม…|Esperando al anfitrión…|Oda sahibinin başlatması bekleniyor…
Close room|关闭房间|بستن اتاق|أغلق الغرفة|ปิดห้อง|Cerrar sala|Odayı kapat
Leave room|离开房间|ترک اتاق|غادر الغرفة|ออกจากห้อง|Salir de la sala|Odadan çık
Create a room|创建房间|ساخت اتاق|أنشئ غرفة|สร้างห้อง|Crear una sala|Oda kur
Practice with bots|和电脑练习|تمرین با ربات‌ها|تدرّب مع الروبوتات|ฝึกเล่นกับบอต|Practicar con bots|Botlarla pratik yap
To join a table, open your friend’s invite link.|打开朋友发来的邀请链接即可加入。|برای پیوستن به میز، پیوند دعوت دوستت را باز کن.|افتح رابط دعوة صديقك للانضمام.|เปิดลิงก์เชิญจากเพื่อนเพื่อเข้าร่วม|Abre el enlace de invitación de tu amigo para unirte.|Katılmak için arkadaşının davet bağlantısını aç.
Can’t join this table|无法加入牌桌|ورود به این میز ممکن نیست|تعذر الانضمام للطاولة|เข้าร่วมโต๊ะนี้ไม่ได้|No puedes unirte a la mesa|Bu masaya katılamadın
Room closed|房间已关闭|اتاق بسته شد|أُغلقت الغرفة|ปิดห้องแล้ว|Sala cerrada|Oda kapandı
Back to home|回到首页|بازگشت به خانه|الصفحة الرئيسية|กลับหน้าหลัก|Volver al inicio|Ana sayfaya dön
Couldn’t open room|无法打开房间|اتاق باز نشد|تعذر فتح الغرفة|เปิดห้องไม่ได้|No se pudo abrir la sala|Oda açılamadı
Try again|重试|تلاش دوباره|حاول مجددًا|ลองอีกครั้ง|Reintentar|Tekrar dene
Opening room…|正在打开房间…|در حال باز کردن اتاق…|جارٍ فتح الغرفة…|กำลังเปิดห้อง…|Abriendo sala…|Oda açılıyor…
Back|返回|بازگشت|رجوع|กลับ|Volver|Geri
Use 1–12 letters, numbers, spaces, hyphens or underscores.|请输入 1–12 个字母、文字、数字、空格、连字符或下划线。|از ۱ تا ۱۲ حرف، عدد، فاصله، خط تیره یا زیرخط استفاده کن.|استخدم ١ إلى ١٢ حرفًا أو رقمًا أو مسافة أو شرطة أو شرطة سفلية.|ใช้ตัวอักษร ตัวเลข ช่องว่าง ขีดกลาง หรือขีดล่าง 1–12 ตัว|Usa entre 1 y 12 letras, números, espacios, guiones o guiones bajos.|1–12 harf, rakam, boşluk, tire veya alt çizgi kullan.
Enter a nickname to play.|请输入昵称。|یک نام مستعار وارد کن.|أدخل اسمًا للعب.|ใส่ชื่อเล่นเพื่อเล่น|Escribe un apodo para jugar.|Oynamak için takma ad gir.
This invitation is incomplete.|邀请链接不完整。|دعوت‌نامه ناقص است.|الدعوة غير مكتملة.|คำเชิญไม่สมบูรณ์|La invitación está incompleta.|Davet eksik.
Return to my table|回到我的牌桌|بازگشت به میز من|عد إلى طاولتي|กลับไปที่โต๊ะ|Volver a mi mesa|Masama dön
Invite link copied.|已复制邀请链接。|پیوند دعوت کپی شد.|تم نسخ رابط الدعوة.|คัดลอกลิงก์เชิญแล้ว|Enlace copiado.|Davet bağlantısı kopyalandı.
That name is taken.|昵称已有人使用。|این نام گرفته شده است.|الاسم مستخدم.|ชื่อนี้มีคนใช้แล้ว|El apodo ya está en uso.|Bu ad alınmış.
This game has started.|对局已开始。|بازی شروع شده است.|بدأت اللعبة.|เกมเริ่มแล้ว|La partida ya empezó.|Oyun başladı.
This room is full.|房间已满。|اتاق پر است.|الغرفة ممتلئة.|ห้องเต็ม|La sala está llena.|Oda dolu.
This room has expired or no longer exists.|房间已过期或不存在。|اتاق منقضی شده یا وجود ندارد.|انتهت صلاحية الغرفة أو لم تعد موجودة.|ห้องหมดอายุหรือไม่มีอยู่|La sala ha caducado o ya no existe.|Odanın süresi dolmuş veya oda artık yok.
This room is closed.|房间已关闭。|اتاق بسته شده است.|الغرفة مغلقة.|ห้องปิดแล้ว|La sala está cerrada.|Oda kapalı.
You left the table.|你已离开牌桌。|از میز خارج شدی.|غادرت الطاولة.|คุณออกจากโต๊ะแล้ว|Saliste de la mesa.|Masadan ayrıldın.
The host closed this room.|房主已关闭房间。|میزبان اتاق را بست.|أغلق المضيف الغرفة.|เจ้าห้องปิดห้องแล้ว|El anfitrión cerró la sala.|Oda sahibi odayı kapattı.
Connection interrupted. Reconnecting…|连接中断，正在重连…|ارتباط قطع شد. اتصال دوباره…|انقطع الاتصال. جارٍ الاتصال…|ขาดการเชื่อมต่อ กำลังเชื่อมต่อใหม่…|Conexión interrumpida. Reconectando…|Bağlantı kesildi. Yeniden bağlanılıyor…
Couldn’t connect. Please try again.|连接失败，请重试。|ارتباط برقرار نشد. دوباره تلاش کن.|تعذر الاتصال. حاول مجددًا.|เชื่อมต่อไม่ได้ ลองอีกครั้ง|Sin conexión. Vuelve a intentarlo.|Bağlanılamadı. Tekrar dene.
Updating room…|正在更新房间…|در حال به‌روزرسانی اتاق…|جارٍ تحديث الغرفة…|กำลังอัปเดตห้อง…|Actualizando sala…|Oda güncelleniyor…
Close this room for everyone?|要为所有人关闭房间吗？|اتاق برای همه بسته شود؟|إغلاق الغرفة للجميع؟|ปิดห้องสำหรับทุกคนหรือไม่|¿Cerrar la sala para todos?|Oda herkes için kapatılsın mı?
Join my SilRo table|来和我玩丝路|به میز SilRo من بیا|انضم لطاولتي في SilRo|มาเล่น SilRo ด้วยกัน|Únete a mi mesa de SilRo|SilRo masama katıl
Wait for your turn.|请等待你的回合。|منتظر نوبتت بمان.|انتظر دورك.|รอตาของคุณ|Espera tu turno.|Sıranı bekle.
Invite at least one friend.|请至少邀请一位朋友。|حداقل یک دوست دعوت کن.|ادعُ صديقًا واحدًا على الأقل.|เชิญเพื่อนอย่างน้อย 1 คน|Invita a un amigo como mínimo.|En az bir arkadaşını davet et.
Storage unavailable. Keep this tab open to keep your seat.|无法存储。请保持页面打开以保留座位。|ذخیره ممکن نیست. برای حفظ صندلی این صفحه را باز نگه دار.|تعذر الحفظ. أبقِ الصفحة مفتوحة للاحتفاظ بمقعدك.|บันทึกไม่ได้ เปิดหน้านี้ไว้เพื่อรักษาที่นั่ง|Sin almacenamiento. Mantén abierta esta pestaña para no perder tu asiento.|Kayıt yapılamadı. Yerini korumak için sekmeyi açık tut.
`.trim().split('\n')) {
    const [en,...values]=line.split('|');
    rows[en]=values;
  }
  SilRoText.add(rows,[[/^(\d+) of 4 seats filled$/,'已入座 $1/4','$1 از ۴ نفر','$1 من ٤ مقاعد','$1 จาก 4 ที่นั่ง','$1 de 4 plazas','$1/4 dolu']]);
})();
