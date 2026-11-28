(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const validCode = /^[A-HJ-NP-Z2-9]{7}$/;
  const packs = [
    ['all', 'All word packs', '全部词库'],
    ['daily', 'Everyday life', '日常生活'],
    ['food', 'Food & drink', '美食饮品'],
    ['tricky', 'Tricky pairs', '烧脑词对'],
    ['tech', 'Tech & play', '科技娱乐'],
    ['places', 'Out & about', '出门在外'],
    ['nature', 'Nature', '自然万物'],
  ];
  const wordLanguages = [
    ['both', 'English + 中文', '中文 + English'],
    ['en', 'English', '英语'],
    ['zh', 'Chinese', '中文'],
  ];
  const levels = [
    ['all', 'Mixed difficulty', '混合难度'],
    ['easy', 'Easy', '简单'],
    ['standard', 'Standard', '标准'],
    ['tricky', 'Tricky', '烧脑'],
  ];
  const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const pageUrl = new URL(location.href);
  const override = pageUrl.searchParams.get('relay');
  const relay = localHost
    ? override && /^wss?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\/?$/.test(override)
      ? override.replace(/\/$/, '')
      : 'ws://127.0.0.1:8787'
    : 'wss://lifegame-relay.houfuchen0702.workers.dev';
  const store = {
    get(k) {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
    drop(k) {
      try {
        localStorage.removeItem(k);
      } catch {}
    },
  };
  let lang = store.get('arcade_lang') || (navigator.language?.startsWith('zh') ? 'zh' : 'en');
  const tr = (en, zh) => (lang === 'zh' ? zh : en);
  const role = (value) =>
    ({ civilian: tr('Civilian', '平民'), undercover: tr('Undercover', '卧底'), white: tr('Blank', '白板') })[
      value
    ] || '';
  const savedAvatar = store.get('undercover_avatar');
  let avatar =
    savedAvatar === null
      ? Math.floor(Math.random() * 16)
      : Math.max(0, Math.min(15, Number(savedAvatar) || 0));
  let session = null,
    state = null,
    ws = null,
    connected = false,
    retry = 0,
    retryTimer,
    heartbeat,
    helloTimeout,
    lastHeard = 0;
  let pending = null,
    compose = 'chat',
    dialogType = '',
    previousTurn = '',
    feedLanguage = '',
    feedSignature = '',
    entryError = null,
    roomFeedback = null;
  const key = (code) => 'undercover.room.v2.' + code;
  const randomHex = (bytes) =>
    Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (n) => n.toString(16).padStart(2, '0')).join(
      ''
    );
  let safetyToken;
  function getSafetyToken() {
    if (!safetyToken) {
      const saved = store.get('undercover.safety.v1');
      safetyToken = /^[a-f0-9]{64}$/.test(saved || '') ? saved : randomHex(32);
      store.set('undercover.safety.v1', safetyToken);
    }
    return safetyToken;
  }
  const newCode = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(7)), (n) => alphabet[n % alphabet.length]).join('');
  const myIndex = () => state?.room.seats.findIndex((s) => s.pid === state.me) ?? -1;
  const host = () => !!state && myIndex() === state.room.host;
  const myTurn = () =>
    !!state?.game &&
    ['describing', 'tiebreak'].includes(state.game.phase) &&
    state.game.speaker === myIndex();
  const hostCanEdit = () => host() && !state.game;
  const playerName = (s, i) => s?.name || tr('Player ' + (i + 1), i + 1 + '号玩家');
  const labelFor = (list, value) => {
    const item = list.find((x) => x[0] === value) || list[0];
    return tr(item[1], item[2]);
  };
  const htmlEl = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  function setFace(el, n) {
    const v = Number.isInteger(n) && n >= 0 && n < 16 ? n : 0;
    el.style.setProperty('--x', ((v % 4) * 100) / 3 + '%');
    el.style.setProperty('--y', (Math.floor(v / 4) * 100) / 3 + '%');
  }
  function face(n) {
    const el = htmlEl('i', 'face');
    el.setAttribute('aria-hidden', 'true');
    setFace(el, n);
    return el;
  }
  function button(label, fn, cls = 'button') {
    const b = htmlEl('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function hideDialog() {
    if ($('panel').open) $('panel').close();
  }
  function showDialog(type, title, draw) {
    dialogType = type;
    $('panelTitle').textContent = title;
    const body = $('panelBody');
    body.replaceChildren();
    draw(body);
    if (!$('panel').open) $('panel').showModal();
  }
  function parseCode(value) {
    const raw = (value || '').trim();
    let candidate = raw;
    try {
      candidate = new URL(raw).searchParams.get('room') || '';
    } catch {}
    candidate = candidate.toUpperCase();
    return validCode.test(candidate) ? candidate : '';
  }
  function setUrl(code) {
    const u = new URL(location.href);
    if (code) u.searchParams.set('room', code);
    else u.searchParams.delete('room');
    history.replaceState(null, '', u);
  }
  function inviteUrl() {
    const u = new URL('undercover.html', location.href);
    u.searchParams.set('room', session.code);
    if (localHost && override && relay === override.replace(/\/$/, '')) u.searchParams.set('relay', relay);
    return u.href;
  }
  const errors = {
    'invalid-session': [
      'Your seat is no longer available. Join the room again.',
      '座位已失效，请重新加入房间。',
    ],
    'session-replaced': ['This seat is open in another tab.', '此座位已在另一个标签页打开。'],
    'not-found': [
      'Room not found. Check the code or ask for a new invite.',
      '未找到房间，请检查房间码或向好友索取新邀请。',
    ],
    'room-full': ['This room already has 10 players.', '房间已满 10 人。'],
    'in-progress': [
      'A game is in progress. Join when the group returns to the lobby.',
      '游戏进行中，请等大家返回大厅后再加入。',
    ],
    expired: ['This room has expired. Create a new room to play again.', '房间已过期，请创建新房间。'],
    kicked: ['You were removed from this room.', '你已被移出房间。'],
    'code-taken': ['That room code is taken. Create a room again.', '房间码已被占用，请重新创建。'],
    'need-players': ['At least 3 players must be connected to start.', '至少要有 3 位玩家在线才能开始。'],
    'contains-word': [
      'That contains your secret word. Try describing it another way.',
      '消息含有你的秘密词，试试换种说法。',
    ],
    'host-only': ['Only the host can do that.', '只有房主可以执行此操作。'],
    'wrong-phase': ['The game has moved on. Check the current phase.', '当前环节已改变，请查看游戏进度。'],
    'not-your-turn': [
      'Wait for your turn to give a clue. You can still chat.',
      '请在轮到你时提交线索，你仍可聊天。',
    ],
    'content-filtered': ['Please reword that. Nicknames, chats and clues must follow the community rules.', '请换个说法。昵称、聊天消息和线索都需要遵守社区守则。'],
    suspended: ['Online play is suspended on this device. Contact support to appeal.', '此设备的在线游戏已暂停。如需申诉，请联系游戏支持。'],
    'report-limit': ['Please contact support for additional reports today.', '今天如需继续举报，请联系游戏支持。'],
    'bad-report': ['Choose a reason for your report.', '请选择举报原因。'],
    empty: ['Write something first.', '请先输入内容。'],
    'bad-target': ['Choose another active player.', '请选择另一位在场玩家。'],
    'too-long': ['Shorten your message and try again.', '消息太长，请缩短后重试。'],
    'already-voted': ['Your vote has already been recorded.', '你已经投过票了。'],
    eliminated: ['You can still chat after being voted out.', '你已出局，仍然可以聊天。'],
    'votes-pending': ['Some online players still need to vote.', '还有在线玩家尚未投票。'],
    'player-online': ['The speaker is online again.', '当前发言人已重新上线。'],
    'rate-limit': ['Give the room a moment, then try again.', '发送太快，请稍后再试。'],
    network: [
      'Couldn’t connect to the room. Check your connection and try again.',
      '连接房间失败，请检查网络并重试。',
    ],
    'bad-code': [
      'Enter the 7-character room code or paste an invite link.',
      '请输入 7 位房间码或粘贴邀请链接。',
    ],
    unknown: ['The room couldn’t apply that action. Please try again.', '房间未能处理这个操作，请重试。'],
  };
  function message(code) {
    return tr(...(errors[code] || errors.unknown));
  }
  function feedback(id, txt) {
    $(id).hidden = !txt;
    $(id).textContent = txt || '';
  }
  function joinMode() {
    return $('entryForm').elements.mode.value === 'join';
  }
  function renderHome() {
    const joining = joinMode();
    $('joinFields').hidden = !joining;
    $('joinCodeInput').disabled = !joining;
    $('enterBtn').textContent = session
      ? tr('Connecting…', '正在连接…')
      : joining
        ? tr('Join chat room', '加入聊天室')
        : tr('Create chat room', '创建聊天室');
    $('entryHint').textContent = joining
      ? tr('Ask the host for the room code or invite link.', '向房主索取房间码或邀请链接。')
      : tr('You’ll get an invite link to share with friends.', '创建后，把邀请链接发给朋友即可。');
    $('enterBtn').disabled = !!session;
    $('entryForm').querySelector('fieldset').disabled = !!session;
    setFace($('avatarBtn').querySelector('i'), avatar);
    $('avatarBtn').ariaLabel = tr('Choose your avatar', '选择头像');
    feedback('homeStatus', entryError && message(entryError));
  }
  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = tr('Undercover, but Introverted | Life Game Arcade', '卧底但社恐 | Life Game Arcade');
    document.querySelectorAll('[data-zh]').forEach((el) => {
      if (!el.dataset.en) el.dataset.en = el.textContent;
      el.textContent = tr(el.dataset.en, el.dataset.zh);
    });
    document
      .querySelectorAll('[data-placeholder-en]')
      .forEach((el) => (el.placeholder = tr(el.dataset.placeholderEn, el.dataset.placeholderZh)));
    $('langBtn').textContent = tr('中文', 'English');
    $('langBtn').lang = tr('zh', 'en');
    $('closePanel').ariaLabel = tr('Close', '关闭');
    $('chatFeed').ariaLabel = tr('Room chat', '房间聊天');
    renderHome();
    if (state) renderRoom();
  }
  function stopSocket() {
    clearInterval(heartbeat);
    clearTimeout(helloTimeout);
    clearTimeout(retryTimer);
    const old = ws;
    ws = null;
    connected = false;
    if (old && old.readyState < 2) old.close();
  }
  function finishRoom(code, forget = false) {
    if (forget && session) store.drop(key(session.code));
    stopSocket();
    hideDialog();
    session = null;
    state = null;
    pending = null;
    retry = 0;
    previousTurn = '';
    feedSignature = '';
    compose = 'chat';
    entryError = code;
    roomFeedback = null;
    $('chatFeed').replaceChildren();
    $('revealLineup')?.remove();
    $('chatInput').value = '';
    $('roomScreen').hidden = true;
    $('homeScreen').hidden = false;
    setUrl('');
    renderHome();
  }
  function connect() {
    if (!session) return;
    stopSocket();
    let socket;
    try {
      socket = new WebSocket(relay + '/undercover/' + session.code);
    } catch {
      finishRoom('network');
      return;
    }
    ws = socket;
    helloTimeout = setTimeout(() => {
      if (socket === ws) socket.close();
    }, 10000);
    socket.onopen = () => {
      if (socket !== ws) return;
      socket.send(
        JSON.stringify({
          t: 'hello',
          mode: state ? 'resume' : session.mode,
          token: session.token,
          safetyToken: getSafetyToken(),
          name: session.name,
          avatar,
        })
      );
    };
    socket.onmessage = (e) => {
      if (socket !== ws) return;
      lastHeard = Date.now();
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.t === 'pong') return;
      if (msg.t === 'left') {
        finishRoom(null, true);
        return;
      }
      if (msg.t === 'error') {
        if (!connected || ['expired', 'kicked', 'invalid-session', 'suspended'].includes(msg.code)) {
          if (msg.code === 'code-taken' && session.mode === 'create' && session.collisions < 3) {
            session.collisions++;
            session.code = newCode();
            connect();
            return;
          }
          finishRoom(msg.code, true);
          return;
        }
        if (pending?.requestId === msg.requestId) pending = null;
        roomFeedback = msg.code;
        feedback('roomStatus', message(msg.code));
        if (dialogType === 'vote' && $('panel').open) hideDialog();
        renderComposer();
        return;
      }
      if (msg.t === 'ack') {
        if (msg.action === 'report' && msg.reportId) {
          showDialog('report-receipt', tr('Report received', '举报已收到'), (body) => {
            body.append(htmlEl('p', 'dialog-text', tr('Your report went privately to the game developer. Keep this reference for follow-up.', '你的举报已私下提交给游戏开发者。如需跟进，请保留此编号。')),
              htmlEl('p', 'report-reference', msg.reportId), supportLink(),
              button(tr('Done', '完成'), hideDialog, 'button primary enter'));
          });
        }
        if (pending && pending.requestId === msg.requestId) {
          if (['chat', 'clue'].includes(pending.t) && $('chatInput').value === pending.text)
            $('chatInput').value = '';
          pending = null;
          renderComposer();
        }
        return;
      }
      if (msg.t !== 'state' || !msg.room?.seats) return;
      const reconnected = !connected,
        previousGame = state?.game;
      clearTimeout(helloTimeout);
      connected = true;
      retry = 0;
      state = msg;
      entryError = null;
      store.set(key(session.code), session.token);
      if (reconnected) {
        setUrl(session.code);
        $('homeScreen').hidden = true;
        $('roomScreen').hidden = false;
        clearInterval(heartbeat);
        heartbeat = setInterval(() => {
          if (socket !== ws) return;
          if (Date.now() - lastHeard > 55000) {
            socket.close();
            return;
          }
          if (socket.readyState === WebSocket.OPEN) socket.send('{"t":"ping"}');
        }, 18000);
        if (pending) socket.send(JSON.stringify(pending));
      }
      if (
        $('panel').open &&
        ((dialogType === 'secret' && previousGame?.match !== msg.game?.match) ||
          (dialogType === 'vote' && (msg.game?.phase !== 'voting' || msg.game?.myVote != null)) ||
          (dialogType === 'settings' && !hostCanEdit() && !previousGame && msg.game))
      )
        hideDialog();
      renderRoom();
    };
    socket.onclose = (e) => {
      if (socket !== ws) return;
      connected = false;
      clearInterval(heartbeat);
      clearTimeout(helloTimeout);
      if (e.code === 4001) {
        finishRoom('session-replaced');
        return;
      }
      if (!state && retry >= 2) {
        finishRoom('network');
        return;
      }
      retry++;
      if (state) renderRoom();
      retryTimer = setTimeout(connect, Math.min(8000, 650 * 2 ** (retry - 1)));
    };
  }
  function enter(mode, code) {
    const saved = store.get(key(code));
    session = {
      code,
      mode: saved ? 'resume' : mode,
      token: saved || randomHex(32),
      name: $('myNameInput').value.trim(),
      collisions: 0,
    };
    store.set('undercover_name', session.name);
    store.set('undercover_avatar', String(avatar));
    entryError = null;
    renderHome();
    connect();
  }
  function act(t, data = {}) {
    if (!connected || !ws || ws.readyState !== WebSocket.OPEN) {
      feedback('roomStatus', message('network'));
      return;
    }
    const cmd = { t, ...data, requestId: randomHex(12) };
    if (['chat', 'clue'].includes(t)) {
      if (pending) return;
      pending = cmd;
    }
    roomFeedback = null;
    feedback('roomStatus', '');
    ws.send(JSON.stringify(cmd));
    renderComposer();
  }
  function renderRoster() {
    const { room, game } = state;
    $('seatCount').textContent = String(room.seats.length);
    const list = room.seats.map((p, i) => {
      const alive = game?.players[i]?.alive !== false;
      const row = htmlEl('div', 'person' + (alive ? '' : ' out'));
      const info = htmlEl('div');
      info.append(htmlEl('strong', '', playerName(p, i)));
      const tags = [];
      if (p.pid === state.me) tags.push(tr('You', '你'));
      if (state.blocked?.includes(p.pid)) tags.push(tr('Blocked', '已屏蔽'));
      if (i === room.host) tags.push(tr('Host', '房主'));
      if (!alive) tags.push(tr('Voted out', '已出局'));
      if (!p.online) tags.push(tr('Offline', '离线'));
      if (game?.phase === 'over') tags.push(role(game.players[i].role));
      if (tags.length) info.append(htmlEl('small', '', tags.join(' · ')));
      row.append(face(p.avatar), info);
      if (p.pid !== state.me) {
        const options = button('•••', () => showPlayerOptions(p), 'player-options');
        options.ariaLabel = tr('Player options for ', '玩家选项：') + playerName(p, i);
        row.append(options);
      }
      return row;
    });
    $('roster').replaceChildren(...list);
    $('packText').textContent = labelFor(packs, room.settings.category);
  }
  function renderStage() {
    const { game, room } = state;
    const stage = $('stage'),
      details = htmlEl('div'),
      actions = htmlEl('div', 'stage-actions');
    const phase = game?.phase;
    const stageBtn = (label, fn, primary = false) => {
      const b = button(label, fn, 'button' + (primary ? ' primary' : ''));
      b.disabled = !connected;
      actions.append(b);
    };
    let title = '',
      hint = '';
    if (!game) {
      const online = room.seats.filter((s) => s.online).length;
      $('phase').textContent = tr('Lobby', '大厅');
      title = online < 3 ? tr('Waiting for friends', '等待好友加入') : tr('Ready to play', '可以开始了');
      hint =
        online < 3
          ? tr('Invite ' + (3 - online) + ' more to start.', '还差 ' + (3 - online) + ' 人即可开始。')
          : host()
            ? tr('Start when everyone is here.', '人到齐后就可以发词了。')
            : tr('The host will deal the words.', '等房主发词就能开始。');
      hint +=
        ' ' +
        (room.settings.undercoverKnows
          ? tr('Undercover is told.', '卧底知情。')
          : tr('Roles are hidden.', '身份保密。'));
      if (host() && online >= 3) stageBtn(tr('Deal words', '发词开局'), () => act('start'), true);
    } else if (phase === 'over') {
      $('phase').textContent = tr('Results', '结算');
      title =
        game.winner === 'civilians'
          ? tr('Civilians win!', '平民胜利！')
          : tr('Undercover wins!', '卧底胜利！');
      stageBtn(tr('Reveal results', '查看结果'), showResults);
      if (host()) stageBtn(tr('Play again', '再来一局'), () => act('lobby'), true);
    } else {
      $('phase').textContent = tr('Round ' + game.round, '第 ' + game.round + ' 轮');
      const mine = game.players[myIndex()];
      stageBtn(tr('My word', '我的词'), showSecret);
      if (phase === 'voting') {
        const total = game.players.filter((p) => p.alive).length;
        title = game.tieRound ? tr('Tie-break vote', '平票复投') : tr('Time to vote', '开始投票');
        hint = tr(
          game.voted.length + ' of ' + total + ' voted',
          game.voted.length + '/' + total + ' 人已投票'
        );
        if (mine.alive && game.myVote == null) stageBtn(tr('Cast vote', '去投票'), showVote, true);
        if (game.myVote != null) hint += ' · ' + tr('Your vote is in', '你已投票');
        const waiting = game.players.filter((p) => p.alive && !game.voted.includes(p.seat));
        if (host() && waiting.length && waiting.every((p) => !room.seats[p.seat]?.online))
          stageBtn(tr('Count votes', '结算现有投票'), () => act('tally'));
      } else {
        const i = game.speaker,
          speaker = room.seats[i];
        title = myTurn()
          ? phase === 'tiebreak'
            ? tr('Your turn to defend', '轮到你辩解')
            : tr('Your turn to give a clue', '轮到你给线索')
          : tr(playerName(speaker, i) + ' is speaking', playerName(speaker, i) + ' 正在发言');
        hint = myTurn()
          ? tr(
              'Chat freely. Choose “Turn clue” to finish your turn.',
              '聊天不会结束回合，选“回合线索”后发送才算发言。'
            )
          : tr('You can chat while you listen.', '等线索时也可以继续聊天。');
        if (host() && speaker && !speaker.online)
          stageBtn(tr('Skip offline turn', '跳过离线玩家'), () => act('skip'));
      }
    }
    details.append(htmlEl('strong', '', title));
    if (hint) details.append(htmlEl('p', '', hint));
    stage.replaceChildren(details, actions);
    renderReveal(stage, game);
  }

  function wordParts(word) {
    if (!word) return [tr('No word', '无词')];
    const mode = state.room.settings.wordLang;
    const languages = mode === 'both' ? [lang, lang === 'en' ? 'zh' : 'en'] : [mode];
    return languages.map((language) => word[language]).filter(Boolean);
  }

  function renderReveal(stage, game) {
    const previous = $('revealLineup');
    if (game?.phase !== 'over') {
      previous?.remove();
      return;
    }
    // Chat and presence keep updating after the reveal. Leave the finished
    // lineup in place so a reader's horizontal scroll and focus stay put.
    const key = [session.code, game.match, lang, state.room.settings.wordLang].join('.');
    if (previous?.dataset.key === key) return;
    const list = htmlEl('ul', game.players.length <= 4 ? 'reveal-lineup short-lineup' : 'reveal-lineup');
    list.id = 'revealLineup';
    list.dataset.key = key;
    list.tabIndex = 0;
    list.setAttribute('aria-label', tr('Players and their final words', '玩家身份与词语'));
    for (const player of game.players) {
      const cell = htmlEl('li', 'reveal-player');
      cell.dataset.role = player.role;
      const words = htmlEl('div', 'reveal-word');
      const [primary, translation] = wordParts(player.word);
      words.append(htmlEl('b', '', primary));
      if (translation) words.append(htmlEl('span', '', translation));
      cell.append(
        words, face(player.avatar),
        htmlEl('b', 'reveal-name', playerName(player, player.seat)),
        htmlEl('span', 'reveal-role', role(player.role))
      );
      list.append(cell);
    }
    if (previous) previous.replaceWith(list);
    else stage.after(list);
  }
  function appendMessage(m) {
    if (['clue', 'chat'].includes(m.kind)) {
      const mine = m.pid === state.me,
        outer = htmlEl('div', 'message' + (mine ? ' mine' : ''));
      const name = playerName(m, m.seat ?? state.room.seats.findIndex((p) => p.pid === m.pid));
      const author = mine ? htmlEl('div', 'message-name', name)
        : button(name, () => showPlayerOptions(m, m.id), 'message-name author-options');
      if (!mine) author.ariaLabel = tr('Message options for ', '消息选项：') + name;
      if (m.kind === 'clue') author.append(htmlEl('small', '', tr('Clue', '线索')));
      if (m.ghost) author.append(htmlEl('small', '', tr('Voted out', '已出局')));
      const body = htmlEl('div');
      body.append(author, htmlEl('p', '', m.text));
      outer.append(face(m.avatar), body);
      return outer;
    }
    return htmlEl(
      'p',
      'system ' + (['elim', 'result'].includes(m.kind) ? m.kind : ''),
      tr(m.en || m.text || '', m.zh || m.text || '')
    );
  }
  function renderFeed(enteringResults) {
    const feed = $('chatFeed'),
      messages = state.messages || [],
      last = messages.at(-1);
    const signature = messages.map(m => m.id + ':' + (m.name || '')).join('|');
    if (!enteringResults && feedLanguage === lang && feedSignature === signature && feed.childElementCount) return;
    const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 48;
    if (feedLanguage !== lang) feed.replaceChildren();
    const byId = new Map([...feed.children].map(el => [el.dataset.messageId, el]));
    const visible = new Set(messages.map(m => String(m.id)));
    for (const [id, element] of byId) if (!visible.has(id)) element.remove();
    if (!messages.length) {
      const empty = htmlEl('p', 'chat-empty');
      empty.append(
        htmlEl('b', '', tr('The room is open.', '聊天室已就绪。')),
        tr('Say hello while your friends join.', '先打个招呼，等朋友们进来吧。')
      );
      feed.replaceChildren(empty);
    } else
      for (const m of messages) {
        const id = String(m.id), existing = byId.get(id);
        if (existing && existing.dataset.name === (m.name || '')) continue;
        const item = appendMessage(m);
        item.dataset.messageId = id;
        item.dataset.name = m.name || '';
        if (existing) existing.replaceWith(item);
        else feed.insertBefore(item, [...feed.children].find(el => Number(el.dataset.messageId) > m.id) || null);
      }
    if (enteringResults || atBottom || !feedSignature || last?.pid === state.me) feed.scrollTop = feed.scrollHeight;
    feedLanguage = lang;
    feedSignature = signature;
  }
  function renderComposer() {
    if (!state) return;
    const allowClue = myTurn();
    const turn = allowClue
      ? [state.game.match, state.game.round, state.game.phase, state.game.speaker].join('/')
      : '';
    if (turn !== previousTurn) {
      previousTurn = turn;
      compose = 'chat';
    }
    $('composeModes').hidden = !allowClue;
    $('composeModes')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(compose === b.dataset.compose)));
    const clue = allowClue && compose === 'clue',
      input = $('chatInput');
    input.maxLength = clue ? 120 : 280;
    input.placeholder = clue
      ? tr('Describe your word without naming it…', '描述你的词，别说出原词…')
      : tr('Message the room…', '发消息给大家…');
    $('chatLabel').textContent = input.placeholder;
    $('sendBtn').textContent = clue ? tr('Send clue', '提交线索') : tr('Send', '发送');
    $('sendBtn').disabled = !connected || !!pending || !input.value.trim();
    feedback('roomStatus', roomFeedback && message(roomFeedback));
  }
  function renderRoom() {
    $('codeBtn').textContent = session.code;
    $('codeBtn').ariaLabel = tr('Copy room code ' + session.code, '复制房间码 ' + session.code);
    $('leaveBtn').disabled = !connected;
    feedback('networkStatus', connected ? '' : tr('Reconnecting to your seat…', '正在重新连接你的座位…'));
    const enteringResults = state.game?.phase === 'over' && !$('revealLineup');
    renderRoster();
    renderStage();
    renderFeed(enteringResults);
    renderComposer();
    if (enteringResults && matchMedia('(max-width:650px)').matches)
      $('stage').parentElement.scrollIntoView({ block: 'nearest' });
  }
  function showRules() {
    showDialog('rules', tr('How to play', '玩法说明'), (body) => {
      const list = htmlEl('ol', 'rules-list');
      const steps = [
        tr(
          'Invite 3–10 players into one room. The host chooses a word pack and deals the words.',
          '邀请 3–10 人在聊天室玩「谁是卧底」。房主选择词库并发词。'
        ),
        tr(
          'Open your private word card. Most players have one word and the undercover has a related word. By default, roles are hidden.',
          '打开自己的词卡。大部分人拿到同一个词，卧底拿到一个相近词。默认身份保密。'
        ),
        tr(
          'Everyone can send chat messages at any time. On your turn, select Turn clue and describe your word without naming it.',
          '任何人都可以随时聊天。轮到你时，选择“回合线索”并描述自己的词，不要直接说出原词。'
        ),
        tr(
          'After the clues, vote for another player. Tied players get to defend themselves. Eliminated players can keep chatting.',
          '全员发言后，投票给你怀疑的其他玩家。平票玩家可再辩解。出局后仍可在房间里聊天。'
        ),
        tr(
          'Civilians win by voting out every undercover and blank. The undercover team wins once it matches the number of remaining civilians.',
          '投出所有卧底和白板，平民获胜；卧底阵营存活人数达到平民人数时，卧底获胜。'
        ),
      ];
      for (const step of steps) list.append(htmlEl('li', '', step));
      body.append(list, htmlEl('p', 'dialog-text', tr('Tap a sender’s name in chat to report a message or block that player. The player list also has safety controls.', '点聊天里的发言人昵称即可举报消息或屏蔽玩家。玩家列表中也有这些选项。')), supportLink());
      if (!state) {
        const link = htmlEl('a', 'local-link', tr('Play offline on one device', '单设备离线游戏'));
        link.href = 'undercover-local.html';
        body.append(link);
      }
    });
  }
  function supportLink() {
    const link = htmlEl('a', 'local-link', tr('Help & community rules', '帮助与社区守则'));
    link.href = 'https://lifegameproject.com/game/undercover-support.html';
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }

  function showPlayerOptions(player, messageId) {
    const name = playerName(player, state.room.seats.findIndex(p => p.pid === player.pid));
    const blocked = state.blocked?.includes(player.pid);
    const target = { target: player.pid, ...(messageId ? { messageId } : {}) };
    showDialog('player', name, (body) => {
      const actions = htmlEl('div', 'safety-actions');
      if (!blocked) {
        const reportLabel = messageId ? tr('Report this message', '举报这条消息') : tr('Report nickname', '举报昵称');
        actions.append(button(reportLabel, () => {
          showDialog('report', reportLabel, (form) => {
            const select = htmlEl('select');
            select.id = 'reportReason';
            const prompt = htmlEl('label', 'field', tr('Reason', '举报原因'));
            prompt.htmlFor = select.id;
            for (const [value, en, zh] of [
              ['abuse', 'Harassment or hate', '骚扰或仇恨'], ['sexual', 'Sexual content', '色情内容'],
              ['threat', 'Threats of harm', '威胁伤害'], ['spam', 'Spam', '垃圾信息'], ['other', 'Other', '其他']
            ]) select.add(new Option(tr(en, zh), value));
            form.append(prompt, select, htmlEl('p', 'dialog-text', tr('Only the selected content and reason will be sent to the developer with private moderation IDs.', '我们仅将所选内容、举报原因及私密管理编号发送给开发者。')),
              button(tr('Send report', '提交举报'), () => { hideDialog(); act('report', { ...target, reason: select.value }); }, 'button primary enter'));
          });
        }));
      }
      actions.append(button(blocked ? tr('Unblock player', '取消屏蔽') : tr('Block player', '屏蔽玩家'), () => {
        if (blocked) { hideDialog(); act('unblock', target); return; }
        ask(tr('Block this player?', '屏蔽这位玩家？'), tr('You will no longer see each other’s chat messages or clues in rooms. Both players can still take their turns.', '你们将看不到彼此的消息和线索，仍然可以轮流完成游戏回合。'),
          tr('Block player', '屏蔽玩家'), () => act('block', target));
      }));
      body.append(actions, supportLink());
    });
  }

  function showAvatars() {
    showDialog('avatars', tr('Choose an avatar', '选择头像'), (body) => {
      const grid = htmlEl('div', 'avatar-grid');
      for (let i = 0; i < 16; i++) {
        const b = button(
          '',
          () => {
            avatar = i;
            store.set('undercover_avatar', String(i));
            renderHome();
            hideDialog();
          },
          ''
        );
        b.ariaLabel = tr('Avatar ' + (i + 1), '头像 ' + (i + 1));
        b.setAttribute('aria-pressed', String(avatar === i));
        b.append(face(i));
        grid.append(b);
      }
      body.append(grid);
    });
  }
  function showSecret() {
    if (!state?.game) return;
    const game = state.game;
    showDialog('secret', tr('Your private word', '你的秘密词'), (body) => {
      const card = htmlEl('div', 'secret'),
        word = game.word,
        mode = state.room.settings.wordLang;
      if (!word)
        card.append(
          htmlEl('b', '', tr('Blank', '白板')),
          htmlEl('span', '', tr('Listen closely and blend in.', '你没有词，听听大家怎么说。'))
        );
      else {
        const first = mode === 'both' ? lang : mode;
        card.append(htmlEl('b', '', word[first]));
        if (mode === 'both') card.append(htmlEl('span', '', word[first === 'zh' ? 'en' : 'zh']));
        if (game.myRole === 'undercover')
          card.append(htmlEl('span', '', tr('You’re the undercover.', '你是卧底。')));
      }
      body.append(card, button(tr('Hide my word', '收起词卡'), hideDialog, 'button enter'));
    });
  }
  function showVote() {
    const g = state?.game;
    if (g?.phase !== 'voting' || g.myVote != null) return;
    showDialog('vote', tr('Cast your vote', '投出你的一票'), (body) => {
      const form = htmlEl('form'),
        choices = htmlEl('div', 'choices');
      for (const p of g.players) {
        if (!p.alive || p.pid === state.me || (g.tieRound && !g.tiedSeats.includes(p.seat))) continue;
        const l = htmlEl('label', 'vote-choice'),
          input = document.createElement('input');
        input.type = 'radio';
        input.name = 'target';
        input.required = true;
        input.value = p.seat;
        l.append(input, face(p.avatar), playerName(p, p.seat));
        choices.append(l);
      }
      const submit = htmlEl('button', 'button primary enter', tr('Confirm vote', '确认投票'));
      submit.type = 'submit';
      form.append(choices, submit);
      form.onsubmit = (e) => {
        e.preventDefault();
        act('vote', { target: Number(form.elements.target.value) });
        hideDialog();
      };
      body.append(form);
    });
  }
  function showResults() {
    const g = state?.game;
    if (g?.phase !== 'over') return;
    const format = (w) => wordParts(w).join(' · ');
    showDialog('results', tr('Final reveal', '底牌揭晓'), (body) => {
      body.append(
        htmlEl('p', '', tr('Civilian word', '平民词') + ' · ' + format(g.civWord)),
        htmlEl('p', '', tr('Undercover word', '卧底词') + ' · ' + format(g.spyWord))
      );
      const list = htmlEl('ul', 'result-list');
      g.players.forEach((p) => list.append(htmlEl('li', '', playerName(p, p.seat) + ' · ' + role(p.role))));
      body.append(list);
      const events = state.messages.filter((m) => !['clue', 'chat'].includes(m.kind));
      if (events.length) {
        const details = htmlEl('details', 'result-events');
        const log = htmlEl('ol');
        for (const m of events) log.append(htmlEl('li', '', tr(m.en || '', m.zh || '')));
        details.append(htmlEl('summary', '', tr('Room events and vote counts', '房间记录与票数')), log);
        body.append(details);
      }
    });
  }
  function showSettings() {
    if (!state) return;
    const settings = state.room.settings,
      editable = hostCanEdit();
    showDialog('settings', tr('Game settings', '对局设置'), (body) => {
      const form = document.createElement('form');
      function choose(key, label, options) {
        const block = htmlEl('div', 'dialog-field'),
          l = htmlEl('label', '', label),
          select = document.createElement('select');
        select.name = key;
        select.id = 'setting-' + key;
        l.htmlFor = select.id;
        select.disabled = !editable;
        options.forEach(([v, en, zh]) =>
          select.add(new Option(tr(en, zh), String(v), false, String(v) === String(settings[key])))
        );
        block.append(l, select);
        form.append(block);
      }
      const bool = [
        [false, 'No', '否'],
        [true, 'Yes', '是'],
      ];
      choose('category', tr('Word pack', '词库主题'), packs);
      choose('difficulty', tr('Difficulty', '难度'), levels);
      choose('wordLang', tr('Word language', '词语语言'), wordLanguages);
      choose('undercoverKnows', tr('Does the undercover know their role?', '卧底知道自己的身份吗？'), bool);
      form.append(
        htmlEl(
          'p',
          'dialog-text',
          tr(
            'Yes tells the undercover on their private card. No keeps their identity hidden from them, too.',
            '选“是”，卧底的私人词卡会告知身份；选“否”，卧底也不知道自己的身份。'
          )
        )
      );
      choose('mrWhite', tr('Add a blank player with 5+ players?', '满 5 人时加入一名白板？'), bool);
      if (editable) {
        const save = htmlEl('button', 'button primary enter', tr('Save settings', '保存设置'));
        save.type = 'submit';
        form.append(save);
        form.onsubmit = (e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(form));
          data.undercoverKnows = data.undercoverKnows === 'true';
          data.mrWhite = data.mrWhite === 'true';
          act('settings', { settings: data });
          hideDialog();
        };
      }
      body.append(form);
      if (host() && state.game && state.game.phase !== 'over')
        body.append(
          button(
            tr('End game and return to lobby', '结束本局并返回大厅'),
            () =>
              ask(
                tr('End this game?', '结束当前对局？'),
                tr('Everyone will return to the lobby.', '所有人将返回大厅。'),
                tr('End game', '结束本局'),
                () => act('lobby')
              ),
            'text-btn'
          )
        );
    });
  }
  function ask(title, description, label, fn) {
    showDialog('confirm', title, (body) => {
      const actions = htmlEl('div', 'action-row');
      actions.append(
        button(tr('Cancel', '取消'), hideDialog),
        button(
          label,
          () => {
            hideDialog();
            fn();
          },
          'button primary'
        )
      );
      body.append(htmlEl('p', 'dialog-text', description), actions);
    });
  }
  async function copy(value, kind) {
    try {
      await navigator.clipboard.writeText(value);
      showDialog(
        'copied',
        kind === 'code' ? tr('Room code copied', '房间码已复制') : tr('Invite link copied', '邀请链接已复制'),
        (body) => {
          body.append(
            htmlEl(
              'p',
              'dialog-text',
              tr('Send it to your friends so they can join.', '把它发给好友，即可加入。')
            ),
            button(tr('Done', '完成'), hideDialog, 'button primary')
          );
        }
      );
    } catch {
      showDialog(
        'copy',
        kind === 'code' ? tr('Room code', '房间码') : tr('Invite link', '邀请链接'),
        (body) => {
          const input = htmlEl('input');
          input.readOnly = true;
          input.value = value;
          input.ariaLabel = tr('Select and copy', '选中并复制');
          body.append(input);
          input.select();
        }
      );
    }
  }
  $('entryForm').onchange = (e) => {
    if (e.target.name === 'mode') {
      entryError = null;
      renderHome();
    }
  };
  $('entryForm').onsubmit = (e) => {
    e.preventDefault();
    if (session) return;
    const joining = joinMode(),
      code = joining ? parseCode($('joinCodeInput').value) : newCode();
    if (!code) {
      entryError = 'bad-code';
      renderHome();
      $('joinCodeInput').focus();
      return;
    }
    enter(joining ? 'join' : 'create', code);
  };
  $('rulesBtn').onclick = showRules;
  $('avatarBtn').onclick = showAvatars;
  $('settingsBtn').onclick = showSettings;
  $('closePanel').onclick = hideDialog;
  $('panel').addEventListener('close', () => {
    dialogType = '';
    $('panelBody').replaceChildren();
  });
  $('langBtn').onclick = () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    store.set('arcade_lang', lang);
    applyLang();
  };
  $('leaveBtn').onclick = () =>
    ask(
      tr('Leave this room?', '离开房间？'),
      tr(
        'You’ll give up your seat. During a game, you can rejoin in the next lobby.',
        '离开后将放弃座位。对局进行中要等到下一次返回大厅才能重新加入。'
      ),
      tr('Leave room', '离开房间'),
      () => act('leave')
    );
  $('codeBtn').onclick = () => copy(session.code, 'code');
  $('inviteBtn').onclick = async () => {
    const url = inviteUrl();
    if (localHost) {
      showDialog('invite-local', tr('Invite from the live game', '在线上版邀请好友'), (body) => {
        body.append(
          htmlEl(
            'p',
            'dialog-text',
            tr(
              'This preview room runs on this computer. Create a room in the live game for friends on other devices.',
              '这个预览房间只在本机运行。请在线上版创建房间，邀请其他设备上的好友。'
            )
          )
        );
        const a = htmlEl('a', 'button primary live-link', tr('Open live game', '打开线上版'));
        a.href = 'https://lifegameproject.com/game/undercover.html';
        body.append(
          a,
          button(tr('Copy local test link', '复制本机测试链接'), () => copy(url, 'link'), 'text-btn')
        );
      });
      return;
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: tr('Undercover, but Introverted · Join my room', '来我的「卧底但社恐」房间'), url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    await copy(url, 'link');
  };
  $('composeModes').onclick = (e) => {
    const b = e.target.closest('[data-compose]');
    if (!b || !myTurn()) return;
    compose = b.dataset.compose;
    renderComposer();
    $('chatInput').focus();
  };
  $('chatInput').oninput = () => {
    roomFeedback = null;
    renderComposer();
  };
  $('chatForm').onsubmit = (e) => {
    e.preventDefault();
    const text = $('chatInput').value;
    if (!text.trim() || pending || !connected) return;
    if (text.length > $('chatInput').maxLength) {
      roomFeedback = 'too-long';
      renderComposer();
      return;
    }
    act(myTurn() && compose === 'clue' ? 'clue' : 'chat', { text });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialogType === 'secret') hideDialog();
    if (
      !document.hidden &&
      session &&
      (!ws || ws.readyState === WebSocket.CLOSED || (connected && Date.now() - lastHeard > 55000))
    )
      connect();
  });
  window.addEventListener('online', () => {
    if (session && !connected) connect();
  });
  $('localNotice').hidden = !localHost;
  $('rosterDetails').open = !matchMedia('(max-width:650px)').matches;
  $('myNameInput').value = store.get('undercover_name') || '';
  const invited = parseCode(pageUrl.searchParams.get('room'));
  if (invited) {
    $('entryForm').elements.mode.value = 'join';
    $('joinCodeInput').value = invited;
  }
  applyLang();
  if (invited && store.get(key(invited))) enter('resume', invited);
})();
