// Tutor sheet UI: choose a mode, write a question, see exactly what will be sent, then hand off or copy.
import { MODES, buildRequest, ADAPTERS } from '../tutor.js';
import { esc, toast } from './util.js';

const NOTICE = 'When you use the AI tutor, the problem text, your question and any photo or file you choose to share are sent to the external AI service you open (for example Claude) and processed there under that service’s terms. K-Lab itself does not store or send anything else.';

export function openTutor(ctx) {
  if (localStorage.getItem('klab.aiNotice') !== '1') return showNotice(() => openTutor(ctx));
  let mode = 'socratic';
  const snapshot = ctx.context(); // frozen at open: what is previewed is exactly what is sent
  const o = document.createElement('div'); o.className = 'overlay'; o.style.cursor = 'default';
  o.innerHTML = `<div class="box" role="dialog" aria-label="AI tutor">
    <div class="row" style="justify-content:space-between"><div><div class="code">AI TUTOR · ${esc(ctx.course || '')}</div><div style="font:500 20px var(--sans)">Ask about ${esc(ctx.topic)}</div></div><button class="btn g sm" data-x>Close</button></div>
    <div class="row" style="margin:14px 0" id="modes">${Object.entries(MODES).map(([k, m]) => `<button class="btn ${k === mode ? '' : 'g'} sm" data-m="${k}">${m.label}</button>`).join('')}</div>
    <div class="small muted" id="rule"></div><div class="code" style="margin-top:6px">Simulation values captured at ${new Date().toLocaleTimeString('en-GB')}</div>
    <textarea id="q" rows="3" placeholder="Your question (optional), e.g. Why does the planet speed up near the Sun?" style="width:100%;margin-top:12px;background:var(--s2);border:0;border-radius:10px;padding:12px;font:16px var(--sans);color:var(--tx);resize:vertical"></textarea>
    <details class="fold" style="margin-top:10px;background:var(--s2)"><summary>SEE EXACTLY WHAT WILL BE SENT</summary><div class="body"><pre id="pv" style="white-space:pre-wrap;font:12.5px/1.5 var(--mono);margin:0"></pre></div></details>
    <div class="row" style="margin-top:14px"><button class="btn" data-a="claude">Open in Claude</button><button class="btn g" data-a="copy">Copy prompt</button></div>
    <div id="fb" style="display:none;margin-top:12px"><div class="small" style="color:var(--amber)">This browser blocked copying. Select all the text below and copy it manually:</div>
      <textarea id="fbt" rows="6" readonly style="width:100%;margin-top:6px;background:var(--s2);border:0;border-radius:10px;padding:10px;font:12.5px var(--mono);color:var(--tx)"></textarea></div>
    <div class="code" style="margin-top:12px">Free: uses your own Claude account, or paste into any AI service.</div></div>`;
  document.body.appendChild(o);
  const $ = s => o.querySelector(s), text = () => buildRequest({ mode, course: ctx.course, topic: ctx.topic, context: snapshot, question: $('#q').value });
  const refresh = () => { $('#rule').textContent = MODES[mode].rule; $('#pv').textContent = text(); o.querySelectorAll('[data-m]').forEach(b => b.className = 'btn sm ' + (b.dataset.m === mode ? '' : 'g')); };
  o.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; refresh(); });
  $('#q').oninput = refresh; $('[data-x]').onclick = () => o.remove();
  o.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const t = text(), r = await ADAPTERS[b.dataset.a].send(t);
    if (r.copied) toast(b.dataset.a === 'claude' ? 'Copied, and Claude is opening. If the message box is empty, paste.' : 'Copied. Paste it into Claude or any AI service.', 4000);
    else { $('#fb').style.display = 'block'; const f = $('#fbt'); f.value = t; f.focus(); f.select(); f.setSelectionRange(0, t.length); }
  });
  refresh();
}
function showNotice(next) {
  const o = document.createElement('div'); o.className = 'overlay'; o.style.cursor = 'default';
  o.innerHTML = `<div class="box" style="max-width:560px"><div class="code">BEFORE YOU USE THE AI TUTOR</div><p style="font-size:15.5px;line-height:1.6">${NOTICE}</p><div class="row"><button class="btn" data-ok>I understand</button><button class="btn g" data-no>Not now</button></div></div>`;
  document.body.appendChild(o);
  o.querySelector('[data-ok]').onclick = () => { localStorage.setItem('klab.aiNotice', '1'); o.remove(); next(); };
  o.querySelector('[data-no]').onclick = () => o.remove();
}
