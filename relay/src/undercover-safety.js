// This namespace has no public Worker route. Only room objects call it.
// Operators review reports in the Cloudflare dashboard's access-controlled Data Studio.
import { DurableObject } from 'cloudflare:workers';

const DAY = 86400000;
const ENGLISH = /\b(?:n[i1]gg(?:er|a)s?|f[a4]gg?ots?|chinks?|fuck(?:ing|er|ers|ed)?|cunts?|k[i1]ll\s+(?:yourself|urself)|send\s+nudes|rape\s+you|heil\s+hitler)\b/i;
const CHINESE = /(?:傻[逼屄]|[操艹草肏][你妳尼泥][妈媽馬马]|你[妈媽]死了|去[死自]杀|去自殺|去死吧|支那[猪豬]|发裸照|發裸照|强奸你|強姦你)/;
export function objectionable(text) {
  const normalized = text.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/gu, '').toLowerCase();
  return ENGLISH.test(normalized) || CHINESE.test(normalized.replace(/[\s\p{P}]/gu, ''));
}

export class UndercoverSafety extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY, room TEXT NOT NULL, message_id INTEGER NOT NULL, reporter TEXT NOT NULL,
      subject TEXT NOT NULL, reason TEXT NOT NULL, evidence TEXT NOT NULL, created INTEGER NOT NULL,
      decision TEXT NOT NULL DEFAULT 'pending' CHECK(decision IN ('pending','dismiss','remove','suspend')),
      UNIQUE(room, message_id, subject, reporter))`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS reports_by_room ON reports(room, decision)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS reports_by_subject ON reports(subject, decision)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS blocks (owner TEXT NOT NULL, subject TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(owner, subject))');
    this.sql.exec('CREATE INDEX IF NOT EXISTS blocks_by_subject ON blocks(subject)');
  }

  async schedule() {
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + DAY);
  }

  async report(room, messageId, reporter, subject, reason, evidence) {
    const prior = this.sql.exec('SELECT id FROM reports WHERE room=? AND message_id=? AND subject=? AND reporter=?', room, messageId, subject, reporter).toArray()[0];
    if (prior) return prior.id;
    const now = Date.now();
    const recent = this.sql.exec('SELECT count(*) AS n FROM reports WHERE reporter=? AND created>?', reporter, now - DAY).one().n;
    if (recent >= 20) return null;
    const id = crypto.randomUUID();
    this.sql.exec('INSERT INTO reports(id, room, message_id, reporter, subject, reason, evidence, created) VALUES (?,?,?,?,?,?,?,?)',
      id, room, messageId, reporter, subject, reason, evidence, now);
    await this.schedule();
    return id;
  }

  async block(owner, subject, enabled) {
    if (!enabled) {
      this.sql.exec('DELETE FROM blocks WHERE owner=? AND subject=?', owner, subject);
      return;
    }
    this.sql.exec('INSERT OR REPLACE INTO blocks(owner,subject,created) VALUES(?,?,?)', owner, subject, Date.now());
    await this.schedule();
  }

  policy(room, actorIds) {
    const now = Date.now();
    const rows = this.sql.exec("SELECT message_id,subject FROM reports WHERE room=? AND decision IN ('remove','suspend') AND created>?", room, now - 30 * DAY).toArray();
    const blocks = [], suspended = [];
    // Each lookup uses an index. Chunking keeps each SQL query below its parameter limit.
    for (let i = 0; i < actorIds.length; i += 40) {
      const group = actorIds.slice(i, i + 40);
      const marks = group.map(() => '?').join(',');
      blocks.push(...this.sql.exec('SELECT owner,subject FROM blocks WHERE owner IN (' + marks + ') AND created>?', ...group, now - 365 * DAY).toArray().filter(r => actorIds.includes(r.subject)));
      suspended.push(...this.sql.exec("SELECT DISTINCT subject FROM reports WHERE subject IN (" + marks + ") AND decision='suspend' AND created>?", ...group, now - 30 * DAY).toArray().map(r => r.subject));
    }
    return { blocks, suspended, removed: rows };
  }

  async alarm() {
    const now = Date.now();
    this.sql.exec('DELETE FROM reports WHERE created<=?', now - 30 * DAY);
    this.sql.exec('DELETE FROM blocks WHERE created<=?', now - 365 * DAY);
    if (this.sql.exec('SELECT EXISTS(SELECT 1 FROM reports) OR EXISTS(SELECT 1 FROM blocks) AS active').one().active) {
      await this.ctx.storage.setAlarm(now + DAY);
    }
  }
}
