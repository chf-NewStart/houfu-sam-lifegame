// Keep the form separate from #sheet so closing it restores the results and replay controls.
(() => {
  'use strict';
  const lang=window.SilRoText;
  lang.add({
    'Feedback':['反馈','بازخورد','ملاحظات','ความคิดเห็น','Comentarios','Geri bildirim'],
    'Send feedback':['发送反馈','ارسال بازخورد','إرسال ملاحظات','ส่งความคิดเห็น','Enviar comentarios','Geri bildirim gönder'],
    'Topic':['主题','موضوع','الموضوع','หัวข้อ','Tema','Konu'],
    'Report a bug':['报告问题','گزارش اشکال','الإبلاغ عن خلل','แจ้งข้อผิดพลาด','Informar de un error','Hata bildir'],
    'Game balance':['游戏平衡','تعادل بازی','توازن اللعبة','สมดุลของเกม','Equilibrio del juego','Oyun dengesi'],
    'Suggest a feature':['建议新功能','پیشنهاد قابلیت','اقتراح ميزة','เสนอฟีเจอร์','Sugerir una función','Özellik öner'],
    'Other':['其他','سایر','أخرى','อื่น ๆ','Otro','Diğer'],
    'Your message':['反馈内容','پیام شما','رسالتك','ข้อความของคุณ','Tu mensaje','Mesajın'],
    'Include this match':['附上本局对战记录','ارسال این بازی','إرفاق هذه المباراة','แนบเกมนี้','Adjuntar esta partida','Bu maçı ekle'],
    'Shares the deal and moves without player names or chat.':[
      '只附上开局和每步操作，不含玩家姓名或聊天内容。','چیدمان آغازین و حرکت‌ها بدون نام بازیکنان یا گفتگو فرستاده می‌شود.',
      'تُرسل التوزيعة والحركات من دون أسماء اللاعبين أو الدردشة.','ส่งไพ่เริ่มต้นและการเดินเกมโดยไม่รวมชื่อผู้เล่นหรือแชต',
      'Se envían el reparto y las jugadas sin nombres ni chat.','Oyuncu adları ve sohbet olmadan dağılım ve hamleler paylaşılır.'],
    'Includes the app version, card costs, game mode and player count when known.':[
      '会附上应用版本、卡牌费用版本、游戏模式和已知的玩家人数。','نسخهٔ برنامه، هزینهٔ کارت‌ها، حالت بازی و در صورت مشخص بودن، تعداد بازیکنان ارسال می‌شود.',
      'تشمل إصدار التطبيق وتكاليف البطاقات ووضع اللعب وعدد اللاعبين إن كان معروفًا.','รวมเวอร์ชันแอป ราคาการ์ด โหมดเกม และจำนวนผู้เล่นหากทราบ',
      'Incluye la versión de la app, los costes de las cartas, el modo y el número de jugadores si se conoce.',
      'Uygulama sürümü, kart bedelleri, oyun modu ve biliniyorsa oyuncu sayısı eklenir.'],
    'Your message goes to the developer’s private inbox for AI-assisted review. No replies. Leave out personal details.':[
      '反馈将发到开发者的私人收件箱，由人工智能协助查看。无法回复，请勿填写个人信息。',
      'برای بررسی با کمک هوش مصنوعی به صندوق خصوصی سازنده می‌رود. پاسخی دریافت نمی‌کنید. اطلاعات شخصی ننویسید.',
      'تصل إلى صندوق المطوّر الخاص للمراجعة بمساعدة الذكاء الاصطناعي. لا يمكن الرد. تجنّب ذكر معلومات شخصية.',
      'ส่งไปที่กล่องข้อความส่วนตัวของผู้พัฒนาโดยมี AI ช่วยตรวจสอบ ไม่มีการตอบกลับ โปรดอย่าใส่ข้อมูลส่วนตัว',
      'Llega al buzón privado del desarrollador para su revisión con ayuda de IA. No recibirás respuesta. Omite los datos personales.',
      'Yapay zekâ desteğiyle incelenmek üzere geliştiricinin özel kutusuna gider. Yanıt verilmez. Kişisel bilgilerini yazma.'],
    'Send':['发送','ارسال','إرسال','ส่ง','Enviar','Gönder'],
    'Sending…':['发送中…','در حال ارسال…','جارٍ الإرسال…','กำลังส่ง…','Enviando…','Gönderiliyor…'],
    'Please write a message.':['请输入反馈内容。','لطفاً پیامی بنویسید.','اكتب رسالة من فضلك.','โปรดกรอกข้อความ','Escribe un mensaje.','Bir mesaj yaz.'],
    'Couldn’t send. Check your connection and try again.':[
      '发送失败。请检查网络后重试。','ارسال نشد. اتصال را بررسی کنید و دوباره تلاش کنید.','تعذّر الإرسال. تحقق من اتصالك وحاول مجددًا.',
      'ส่งไม่สำเร็จ โปรดตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง','No se pudo enviar. Comprueba tu conexión e inténtalo de nuevo.',
      'Gönderilemedi. Bağlantını kontrol edip tekrar dene.'],
    'Too many messages. Please try again later.':[
      '发送次数过多，请稍后重试。','پیام‌های زیادی فرستاده شده است. بعداً دوباره تلاش کنید.','رسائل كثيرة جدًا. حاول لاحقًا.',
      'ส่งข้อความมากเกินไป โปรดลองอีกครั้งภายหลัง','Demasiados mensajes. Inténtalo más tarde.','Çok fazla mesaj gönderildi. Daha sonra tekrar dene.'],
    'Couldn’t attach this match. Uncheck it to send just your message.':[
      '无法附上本局记录。请取消勾选后单独发送反馈。','پیوست بازی ممکن نشد. برای ارسال پیام به تنهایی، تیک بازی را بردارید.',
      'تعذر إرفاق المباراة. أزل علامة الاختيار لإرسال رسالتك وحدها.','แนบเกมไม่ได้ โปรดยกเลิกการเลือกเพื่อส่งเฉพาะข้อความ',
      'No se pudo adjuntar la partida. Desmarca la casilla para enviar solo el mensaje.',
      'Maç eklenemedi. Yalnızca mesajını göndermek için işareti kaldır.'],
    'Thanks! Your feedback is in the developer’s inbox.':[
      '谢谢！反馈已送达开发者的收件箱。','ممنون! بازخورد شما به صندوق سازنده رسید.','شكرًا! وصلت ملاحظاتك إلى صندوق المطوّر.',
      'ขอบคุณ! ข้อความของคุณถึงกล่องข้อความของผู้พัฒนาแล้ว','¡Gracias! Tus comentarios han llegado al buzón del desarrollador.',
      'Teşekkürler! Geri bildirimin geliştiriciye ulaştı.'],
    'Done':['完成','تمام','تم','เสร็จสิ้น','Listo','Tamam']
  });

  const service='https://silro.chf702.chatgpt.site';
  const localRoom=document.getElementById('lobby') && !location.pathname.startsWith('/silro/play/') &&
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const endpoint=(location.origin===service || localRoom?'':service)+'/api/feedback';
  const version=window.webkit?.messageHandlers?.haptic?'ios-61':'web-61';

  function submissionId(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;
    bytes[8]=(bytes[8]&63)|128;
    return Array.from(bytes,(byte,i)=>([4,6,8,10].includes(i)?'-':'')+byte.toString(16).padStart(2,'0')).join('');
  }

  function open({mode,rules,players,match}){
    if(document.getElementById('feedbackDialog'))return;
    const dialog=document.createElement('dialog');
    dialog.id='feedbackDialog';
    dialog.setAttribute('aria-labelledby','feedbackTitle');
    const topics={bug:'Report a bug',balance:'Game balance',feature:'Suggest a feature',other:'Other'};
    dialog.innerHTML=`
      <button type="button" class="close" aria-label="Close">${Art.icon('close')}</button>
      <h2 id="feedbackTitle">Send feedback</h2>
      <form id="feedbackForm">
        <label for="feedbackTopic">Topic</label>
        <div class="feedbackPicker"><select id="feedbackTopic" name="category">
          ${Object.entries(topics).map(([id,label])=>`<option value="${id}"${id==='other'?' selected':''}>${lang.tr(label)}</option>`).join('')}
        </select>${Art.icon('next')}</div>
        <label for="feedbackMessage"><span>Your message</span><small dir="ltr" id="feedbackCount">0 / 1000</small></label>
        <textarea id="feedbackMessage" name="message" dir="auto" rows="4" required maxlength="1000" aria-describedby="feedbackPrivacy"></textarea>
        ${match?`<label class="feedbackMatch"><input type="checkbox" name="includeMatch">
          <span>Include this match<small>Shares the deal and moves without player names or chat.</small></span></label>`:''}
        <p id="feedbackPrivacy">Your message goes to the developer’s private inbox for AI-assisted review. No replies. Leave out personal details.</p>
        <p>Includes the app version, card costs, game mode and player count when known.</p>
        <p role="alert" hidden></p>
        <button type="submit" class="mainBtn">Send</button>
      </form>
      <div data-feedback-success role="status" hidden>
        <p>Thanks! Your feedback is in the developer’s inbox.</p>
        <button type="button" class="mainBtn wide" data-feedback-done>Done</button>
      </div>`;
    const form=dialog.querySelector('form');
    const {category,message,includeMatch}=form.elements;
    const count=form.querySelector('#feedbackCount'), alert=form.querySelector('[role="alert"]');
    const submit=form.querySelector('[type="submit"]'), close=dialog.querySelector('.close');
    const success=dialog.querySelector('[data-feedback-success]'), done=success.querySelector('button');
    let previous, id;
    close.onclick=done.onclick=()=>dialog.close();
    dialog.oncancel=event=>{if(submit.disabled && !form.hidden)event.preventDefault()};
    dialog.onclose=()=>dialog.remove();
    form.oninput=()=>{
      count.textContent=message.value.length+' / 1000';
      alert.hidden=true;
    };
    function showError(label){
      alert.textContent=lang.tr(label);
      alert.hidden=false;
      alert.scrollIntoView({block:'nearest'});
    }
    form.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled || form.hidden)return;
      const text=message.value.trim();
      if(!text){showError('Please write a message.');message.focus();return;}
      const data={category:category.value,message:text,version,rules,players,mode};
      if(match && includeMatch.checked){
        // Replay fields only. Keep room credentials, names, reactions and timestamps out.
        data.match={seed:match.seed,first:match.first,actions:match.actions.map(
          ({type,take,give,tier,id,patron})=>({type,take,give,tier,id,patron}))};
      }
      // If an acknowledgement was lost, retry with the same id for the same content.
      const content=JSON.stringify(data);
      if(content!==previous){id=submissionId();previous=content;}
      alert.hidden=true;
      for(const field of form.elements)field.disabled=true;
      close.disabled=true;
      submit.textContent=lang.tr('Sending…');
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
          redirect:'error',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({id,...data})});
        if(response.status===429){showError('Too many messages. Please try again later.');return;}
        const result=await response.json();
        if(data.match && result?.error==='invalid_match'){
          showError('Couldn’t attach this match. Uncheck it to send just your message.');
          return;
        }
        if(!response.ok || result?.ok!==true || result.id!==id)throw new Error('No acknowledgement');
        form.reset();
        form.hidden=true;
        success.hidden=false;
        done.focus();
      }catch{
        showError('Couldn’t send. Check your connection and try again.');
      }finally{
        clearTimeout(timer);
        close.disabled=false;
        if(!form.hidden){
          for(const field of form.elements)field.disabled=false;
          submit.textContent=lang.tr('Try again');
          submit.focus({preventScroll:true});
        }
      }
    };
    lang.paint(dialog);
    document.body.append(dialog);
    dialog.showModal();
  }
  window.SilRoFeedback={open};
})();
