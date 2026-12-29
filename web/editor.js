(function () {
  'use strict';

  const LH = 20;
  const PAD_T = 10;
  const PAD_L = 14;
  const INDENT = '  ';
  const MAX_KEYS = 8;

  const COMMANDS = [
    { name: 'DELAY', group: 'Timing', aliases: ['SLEEP', 'WAIT'], signature: 'DELAY time', doc: 'Waits. Milliseconds by default; 250ms and 1.5s also work.', example: 'DELAY 500' },
    { name: 'DEFAULT_DELAY', group: 'Timing', aliases: ['DEFAULTDELAY'], signature: 'DEFAULT_DELAY time', doc: 'Adds a delay after every command that follows.', example: 'DEFAULT_DELAY 100' },
    { name: 'TYPE_DELAY', group: 'Timing', aliases: ['TYPEDELAY', 'STRING_DELAY'], signature: 'TYPE_DELAY time', doc: 'Delay between typed characters for the STRING lines that follow. Starts at 0.', example: 'TYPE_DELAY 20' },
    { name: 'STRING', group: 'Typing', aliases: ['TYPE', 'TEXT'], signature: 'STRING text', doc: 'Types the rest of the line. Uses the US keyboard layout; spaces at the end of the line are dropped.', example: 'STRING hello world' },
    { name: 'STRINGLN', group: 'Typing', aliases: ['TYPELN', 'TEXTLN'], signature: 'STRINGLN text', doc: 'Types the text, then presses Enter.', example: 'STRINGLN hello world' },
    { name: 'KEY', group: 'Keys', aliases: ['TAP', 'PRESS'], signature: 'KEY combo', doc: 'Presses and releases a combination. Join keys with + or spaces. A line that is only a combo, like CTRL+C or ENTER, does the same.', example: 'KEY ctrl+c' },
    { name: 'HOLD', group: 'Keys', aliases: ['KEYDOWN'], signature: 'HOLD combo', doc: 'Presses keys and keeps them held until RELEASE. Everything is let go when the macro ends or stops.', example: 'HOLD shift' },
    { name: 'RELEASE', group: 'Keys', aliases: ['KEYUP'], signature: 'RELEASE [combo]', doc: 'Releases those keys. With no keys it releases everything.', example: 'RELEASE shift' },
    { name: 'LOOP', group: 'Loops', aliases: ['REPEAT'], signature: 'LOOP [count | forever]', doc: 'Repeats the lines down to the matching END. With no count, or forever, it repeats until B or Stop. Loops nest.', example: 'LOOP 5' },
    { name: 'END', group: 'Loops', aliases: ['ENDLOOP', 'DONE'], signature: 'END', doc: 'Closes the nearest open LOOP.', example: 'END' },
    { name: 'CLICK', group: 'Mouse', aliases: [], signature: 'CLICK [left | right | middle]', doc: 'Clicks a mouse button. Left when none is given.', example: 'CLICK right' },
    { name: 'MOUSE', group: 'Mouse', aliases: ['MOUSE_MOVE', 'MOVE'], signature: 'MOUSE dx dy', doc: 'Moves the pointer from where it is, in pixels. Negative dx is left, negative dy is up.', example: 'MOUSE 40 -10' },
    { name: 'MOUSE_PRESS', group: 'Mouse', aliases: ['MOUSEDOWN'], signature: 'MOUSE_PRESS [left | right | middle]', doc: 'Holds a mouse button down until MOUSE_RELEASE, for dragging.', example: 'MOUSE_PRESS left' },
    { name: 'MOUSE_RELEASE', group: 'Mouse', aliases: ['MOUSEUP'], signature: 'MOUSE_RELEASE [left | right | middle]', doc: 'Lets go of a mouse button held by MOUSE_PRESS.', example: 'MOUSE_RELEASE left' },
    { name: 'SCROLL', group: 'Mouse', aliases: ['WHEEL'], signature: 'SCROLL n', doc: 'Turns the wheel. Positive scrolls up, negative scrolls down.', example: 'SCROLL -3' },
    { name: 'MEDIA', group: 'Media', aliases: ['CONSUMER'], signature: 'MEDIA key', doc: 'Presses a media key such as playpause, next, volup or mute.', example: 'MEDIA playpause' },
    { name: 'REM', group: 'Comments', aliases: [], signature: 'REM note', doc: 'A comment. Lines starting with # or // are comments too.', example: 'REM Log in first' },
  ];
  const CMD_MAP = new Map();
  for (const c of COMMANDS) for (const n of [c.name, ...c.aliases]) CMD_MAP.set(n, c);

  const KEY_LIST = [
    ['ctrl', 'Left Control', 'control lctrl'], ['shift', 'Left Shift', 'lshift'], ['alt', 'Left Alt / Option', 'option lalt'],
    ['gui', 'Windows / Command key', 'win windows cmd command meta super'],
    ['enter', 'Enter', 'return'], ['esc', 'Escape', 'escape'], ['tab', 'Tab'], ['space', 'Space bar'],
    ['backspace', 'Backspace', 'bksp'], ['delete', 'Delete', 'del'], ['insert', 'Insert', 'ins'],
    ['up', 'Arrow up', 'uparrow arrowup'], ['down', 'Arrow down', 'downarrow arrowdown'],
    ['left', 'Arrow left', 'leftarrow arrowleft'], ['right', 'Arrow right', 'rightarrow arrowright'],
    ['home', 'Home'], ['end', 'End'], ['pageup', 'Page Up', 'pgup'], ['pagedown', 'Page Down', 'pgdn'],
  ];
  for (let i = 1; i <= 24; i++) KEY_LIST.push(['f' + i, 'Function key ' + i]);
  KEY_LIST.push(
    ['rctrl', 'Right Control'], ['rshift', 'Right Shift'], ['ralt', 'Right Alt / AltGr', 'altgr'], ['rgui', 'Right Windows / Command'],
    ['capslock', 'Caps Lock', 'caps'], ['numlock', 'Num Lock'], ['scrolllock', 'Scroll Lock'],
    ['printscreen', 'Print Screen', 'prtsc sysrq'], ['pause', 'Pause / Break', 'break'], ['menu', 'Context menu key', 'app application'],
    ['power', 'Power'], ['mute', 'Mute'], ['volumeup', 'Volume up'], ['volumedown', 'Volume down'],
    ['minus', '-'], ['equal', '=', 'equals'], ['lbracket', '['], ['rbracket', ']'], ['backslash', '\\'], ['semicolon', ';'],
    ['quote', "'"], ['grave', '`', 'backtick'], ['comma', ','], ['period', '.', 'dot'], ['slash', '/'],
    ['tilde', '~'], ['exclaim', '!'], ['at', '@'], ['hash', '#'], ['dollar', '$'], ['percent', '%'], ['caret', '^'],
    ['ampersand', '&'], ['asterisk', '*'], ['lparen', '('], ['rparen', ')'], ['underscore', '_'], ['plus', '+'],
    ['lbrace', '{'], ['rbrace', '}'], ['pipe', '|'], ['colon', ':'], ['doublequote', '"'], ['lt', '<'], ['gt', '>'], ['question', '?']
  );
  for (let i = 0; i <= 9; i++) KEY_LIST.push(['kp' + i, 'Keypad ' + i]);
  KEY_LIST.push(['kpenter', 'Keypad Enter'], ['kpplus', 'Keypad +'], ['kpminus', 'Keypad -'], ['kpasterisk', 'Keypad *'], ['kpslash', 'Keypad /'], ['kpdot', 'Keypad .']);
  const KEY_DOC = new Map();
  for (const [name, doc, more] of KEY_LIST) for (const n of [name, ...(more ? more.split(' ') : [])]) KEY_DOC.set(n, doc);
  const KEY_CHARS = /^[a-z0-9\-=[\]\\;'`,./~!@#$%^&*()_+{}|:"<>?]$/i;
  const SHIFTED = /^[~!@#$%^&*()_+{}|:"<>?]$/;
  const SHIFTED_NAMES = new Set(['tilde', 'exclaim', 'at', 'hash', 'dollar', 'percent', 'caret', 'ampersand', 'asterisk', 'lparen',
    'rparen', 'underscore', 'plus', 'lbrace', 'rbrace', 'pipe', 'colon', 'doublequote', 'lt', 'gt', 'question']);
  const SHIFT_KEYS = new Set(['shift', 'lshift', 'rshift']);

  const MEDIA_LIST = [
    ['playpause', 'Play or pause', 'play_pause'], ['play', 'Play'], ['pause', 'Pause'], ['next', 'Next track'], ['prev', 'Previous track', 'previous'],
    ['stop', 'Stop'], ['mute', 'Mute'], ['volup', 'Volume up', 'volumeup'], ['voldown', 'Volume down', 'volumedown'],
    ['brightnessup', 'Screen brighter'], ['brightnessdown', 'Screen dimmer'], ['eject', 'Eject'], ['calculator', 'Open the calculator'],
    ['email', 'Open the mail app'], ['browser', 'Open the browser'], ['home', 'Browser home'], ['back', 'Browser back'],
    ['forward', 'Browser forward'], ['refresh', 'Browser refresh'], ['search', 'Search'], ['sleep', 'Sleep'],
  ];
  const MEDIA_DOC = new Map();
  for (const [name, doc, more] of MEDIA_LIST) for (const n of [name, ...(more ? more.split(' ') : [])]) MEDIA_DOC.set(n, doc);

  const BUTTONS = [['left', 'Left button (default)'], ['right', 'Right button'], ['middle', 'Middle button / wheel']];
  const BUTTON_WORDS = new Map([['left', 0], ['l', 0], ['1', 0], ['right', 1], ['r', 1], ['2', 1], ['middle', 2], ['m', 2], ['3', 2]]);
  const FOREVER = new Set(['forever', 'inf', 'infinite', 'always']);
  const BUTTON_OPS = new Set(['CLICK', 'MOUSE_PRESS', 'MOUSE_RELEASE']);
  const KEY_OPS = new Set(['KEY', 'HOLD', 'RELEASE']);
  const TIME_OPS = new Set(['DELAY', 'DEFAULT_DELAY', 'TYPE_DELAY']);
  const PLAIN_OPS = new Set(['END']);
  const SEV_RANK = { info: 1, warning: 2, error: 3 };

  function isWs(c) { return c === 32 || (c >= 9 && c <= 13); }
  function trimSpan(s) {
    let l = 0, r = s.length;
    while (l < r && isWs(s.charCodeAt(l))) l++;
    while (r > l && isWs(s.charCodeAt(r - 1))) r--;
    return [l, r];
  }
  function trimA(s) { const [l, r] = trimSpan(s); return s.slice(l, r); }
  function upA(s) { return s.replace(/[a-z]+/g, m => m.toUpperCase()); }
  function parseIntA(s) { return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : null; }
  function parseTime(s) {
    const m = /^(\+?(?:\d+\.?\d*|\.\d+))\s*(ms|s)?$/i.exec(s);
    return m ? Math.round(parseFloat(m[1]) * (m[2] && m[2].toLowerCase() === 's' ? 1000 : 1)) : null;
  }
  function isComment(t) { return t[0] === '#' || t.startsWith('//') || /^rem( |$)/i.test(t); }

  function scanCombo(text) {
    const parts = [];
    const re = /[^+ \t,]+/g;
    let m, count = 0, shift = false, error = '';
    while ((m = re.exec(text))) {
      const low = m[0].toLowerCase();
      const known = m[0].length === 1 ? KEY_CHARS.test(low) : KEY_DOC.has(low);
      if (!known && !error) error = 'Unknown key: ' + m[0];
      if (SHIFT_KEYS.has(low)) shift = true;
      else if ((SHIFTED.test(m[0]) || SHIFTED_NAMES.has(low)) && !shift) { shift = true; count++; }
      count++;
      if (count > MAX_KEYS && !error) error = 'Too many keys in one combo (max ' + MAX_KEYS + ')';
      parts.push({ from: m.index, to: m.index + m[0].length, known });
    }
    if (!parts.length) error = 'No key given';
    return { parts, error };
  }

  function analyzeLine(raw) {
    const res = { tokens: [], diags: [], op: null, ok: false, count: 0, opFrom: 0, opTo: 0, from: 0, to: 0 };
    const tok = (from, to, t) => { if (to > from) res.tokens.push({ from, to, t }); };
    const diag = (from, to, severity, message) => res.diags.push({ from, to, severity, message });
    const [L, R] = trimSpan(raw);
    res.from = L; res.to = R;
    if (L === R) return res;
    const line = raw.slice(L, R);
    if (isComment(line)) { tok(L, R, 'com'); return res; }
    const sp = line.search(/[ \t]/);
    const opRaw = sp < 0 ? line : line.slice(0, sp);
    const opFrom = L, opTo = L + opRaw.length;
    const arg = sp < 0 ? '' : line.slice(sp + 1);
    const aOff = sp < 0 ? R : L + sp + 1;
    const [aL, aR] = trimSpan(arg);
    const a = arg.slice(aL, aR);
    const aFrom = aOff + aL, aTo = aOff + aR;
    const argRange = a ? [aFrom, aTo] : [opFrom, opTo];
    const cmd = CMD_MAP.get(upA(opRaw));
    res.op = cmd ? cmd.name : 'COMBO';
    res.opFrom = opFrom; res.opTo = opTo; res.ok = true;
    const err = (range, msg) => { res.ok = false; diag(range[0], range[1], 'error', msg); };

    const combo = (text, off, unknown) => {
      const scan = scanCombo(text);
      let pos = 0;
      for (const p of scan.parts) {
        tok(off + pos, off + p.from, 'op');
        tok(off + p.from, off + p.to, p.known ? 'key' : 'bad');
        pos = p.to;
      }
      tok(off + pos, off + text.length, 'op');
      if (!scan.error) return;
      const bad = scan.parts.find(p => !p.known);
      err(bad ? [off + bad.from, off + bad.to] : argRange, unknown || scan.error);
    };

    if (!cmd) {
      const first = scanCombo(opRaw);
      const isCombo = opRaw.includes('+') || (first.parts.length > 0 && first.parts[0].known);
      const unknown = 'Unknown command: ' + upA(opRaw);
      if (isCombo) combo(line, L, unknown);
      else { tok(opFrom, opTo, 'bad'); tok(aFrom, aTo, 'mut'); err([opFrom, opTo], unknown); }
      return res;
    }

    tok(opFrom, opTo, cmd.group === 'Loops' ? 'ctl' : 'cmd');
    const value = (ok, kind, msg) => {
      tok(aFrom, aTo, ok ? kind : 'bad');
      if (!ok) err(argRange, msg);
    };
    switch (cmd.name) {
      case 'STRING':
      case 'STRINGLN': {
        tok(aOff, R, 'str');
        const odd = arg.search(/[^\t\x20-\x7e]/);
        if (odd >= 0) {
          let end = arg.length;
          while (/[\t\x20-\x7e]/.test(arg[end - 1])) end--;
          diag(aOff + odd, aOff + end, 'warning', 'Only characters on a US keyboard can be typed; these will come out wrong or be skipped');
        }
        if (R < raw.length && sp >= 0) diag(R, raw.length, 'info', 'Spaces at the end of the line are dropped');
        break;
      }
      case 'KEY':
      case 'HOLD':
        combo(a, aFrom);
        break;
      case 'RELEASE':
        if (a) combo(a, aFrom);
        break;
      case 'DELAY':
        value(parseTime(a) !== null, 'num', 'DELAY needs a time like 500, 250ms or 1.5s');
        break;
      case 'DEFAULT_DELAY':
      case 'TYPE_DELAY':
        value(parseTime(a) !== null, 'num', cmd.name + ' needs a time in ms');
        break;
      case 'LOOP': {
        res.count = -1;
        if (!a) break;
        if (FOREVER.has(a.toLowerCase())) { tok(aFrom, aTo, 'ctl'); break; }
        const n = parseIntA(a);
        value(n !== null && n >= 0, 'num', 'LOOP needs a count, or nothing to loop forever');
        if (n !== null) res.count = n;
        if (n === 0) diag(aFrom, aTo, 'info', 'LOOP 0 skips the whole block');
        break;
      }
      case 'END':
        if (a) { tok(aFrom, aTo, 'mut'); diag(aFrom, aTo, 'info', 'Text after END is ignored'); }
        break;
      case 'CLICK':
      case 'MOUSE_PRESS':
      case 'MOUSE_RELEASE':
        if (a) value(BUTTON_WORDS.has(a.toLowerCase()), 'btn', cmd.name + ' needs left, right or middle');
        break;
      case 'MOUSE': {
        const m = /^([^ ,]+)[ ,]\s*([\s\S]*?)[ ,]*$/.exec(a);
        const ok = !!m && parseIntA(m[1]) !== null && parseIntA(m[2]) !== null;
        value(ok, 'num', 'MOUSE needs two numbers: dx dy');
        break;
      }
      case 'SCROLL':
        value(parseIntA(a) !== null, 'num', 'SCROLL needs a number (negative scrolls down)');
        break;
      case 'MEDIA':
        value(MEDIA_DOC.has(a.toLowerCase()), 'btn', 'Unknown media key: ' + a);
        break;
    }
    return res;
  }

  function lintAnalyses(ans) {
    const out = [];
    const push = (i, from, to, severity, message) => out.push({ line: i + 1, from, to, severity, message, source: 'lint' });
    const stack = [];
    let dead = -1, deadReported = false, waits = 0, defaultDelay = false;
    for (let i = 0; i < ans.length; i++) {
      const a = ans[i];
      for (const d of a.diags) push(i, d.from, d.to, d.severity, d.message);
      if (!a.op) continue;
      if (dead >= 0 && !deadReported && a.op !== 'END') {
        deadReported = true;
        push(i, a.from, a.to, 'warning', 'This line never runs: the loop on line ' + (dead + 1) + ' repeats forever');
      }
      if (a.op === 'DELAY') waits++;
      else if (a.op === 'DEFAULT_DELAY') defaultDelay = true;
      else if (a.op === 'LOOP') stack.push({ line: i, waits });
      else if (a.op === 'END') {
        const open = stack.pop();
        if (!open) push(i, a.opFrom, a.opTo, 'error', 'END without a matching LOOP');
        else if (ans[open.line].count === -1 && ans[open.line].ok) {
          const o = ans[open.line];
          if (waits === open.waits && !defaultDelay) push(open.line, o.opFrom, o.opTo, 'warning', 'This loop repeats forever with no DELAY inside, so it runs as fast as the device can');
          if (dead < 0) dead = open.line;
        }
      }
    }
    for (const o of stack) push(o.line, ans[o.line].opFrom, ans[o.line].opTo, 'error', 'LOOP without a matching END');
    out.sort((x, y) => x.line - y.line || x.from - y.from || SEV_RANK[y.severity] - SEV_RANK[x.severity]);
    return out;
  }

  function splitLines(text) { return String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n'); }
  function lint(text) { return lintAnalyses(splitLines(text).map(analyzeLine)); }

  const CSS = `
.med-root{position:relative;width:100%;height:100%;min-height:0;overflow:hidden;background:var(--ed-bg);color:var(--ed-text);font-family:var(--ed-font);font-size:13px;line-height:${LH}px;text-align:left;box-sizing:border-box}
.med-root *,.med-root *::before,.med-root *::after{box-sizing:border-box}
.med-scroller{position:absolute;inset:0;overflow:auto;overscroll-behavior:contain}
.med-inner{display:flex;min-width:100%;width:max-content;min-height:100%}
.med-gutter{position:sticky;left:0;z-index:3;flex:none;background:var(--ed-gutter-bg);border-right:1px solid var(--ed-line);color:var(--ed-muted);padding:${PAD_T}px 0 ${LH * 3}px;user-select:none;-webkit-user-select:none;font-variant-numeric:tabular-nums;cursor:default}
.med-gl{position:relative;height:${LH}px;padding:0 12px 0 22px;text-align:right;white-space:nowrap}
.med-gl.med-live{color:var(--ed-live);font-weight:700;box-shadow:inset 3px 0 0 var(--ed-live)}
.med-live-bg{position:absolute;left:0;right:0;height:${LH}px;background:color-mix(in srgb,var(--ed-live) 16%,transparent)}
.med-gl.med-cur{color:var(--ed-text);background:var(--ed-active-line)}
.med-gi{position:absolute;left:7px;top:6px;width:9px;height:9px;display:none}
.med-gl[data-sev]{cursor:help}.med-gl[data-sev] .med-gi{display:block}
.med-gl[data-sev=error] .med-gi{background:var(--ed-error);border-radius:50%}
.med-gl[data-sev=warning] .med-gi{background:var(--ed-warning);clip-path:polygon(50% 0,100% 100%,0 100%);top:5px;width:10px;height:10px;left:6px}
.med-gl[data-sev=info] .med-gi{border:2px solid var(--ed-info);border-radius:50%}
.med-content{position:relative;flex:1 0 auto;cursor:text}
.med-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.med-active,.med-flash{position:absolute;left:0;right:0;height:${LH}px}
.med-active{background:var(--ed-active-line)}
.med-flash{background:color-mix(in srgb,var(--ed-accent) 30%,transparent);opacity:0}
.med-flash.med-on{animation:med-flash 1.4s ease-out}
@keyframes med-flash{0%,25%{opacity:1}100%{opacity:0}}
.med-layer{position:relative;z-index:1;display:block;width:max-content;min-width:100%;margin:0;padding:${PAD_T}px 40px ${LH * 3}px ${PAD_L}px;white-space:pre;pointer-events:none;font:inherit;font-feature-settings:"liga" 0,"calt" 0;font-variant-ligatures:none;tab-size:4;letter-spacing:0;color:var(--ed-text)}
.med-line{height:${LH}px;white-space:pre;overflow:visible}
.med-root textarea.med-input{all:unset;position:absolute;inset:0;z-index:2;display:block;box-sizing:border-box;width:100%;height:100%;min-width:0;max-width:none;flex:none;margin:0;border:0;border-radius:0;padding:${PAD_T}px 0 0 ${PAD_L}px;overflow:hidden;resize:none;outline:none;box-shadow:none;background:transparent;color:transparent;-webkit-text-fill-color:transparent;caret-color:var(--ed-text);font-family:var(--ed-font);font-size:13px;font-weight:400;font-style:normal;line-height:${LH}px;font-feature-settings:"liga" 0,"calt" 0;font-variant-ligatures:none;letter-spacing:0;word-spacing:0;text-transform:none;text-indent:0;white-space:pre;overflow-wrap:normal;word-break:normal;tab-size:4;cursor:text}
.med-root textarea.med-input::selection{background:var(--ed-selection);color:transparent;-webkit-text-fill-color:transparent}
.med-t-cmd{color:var(--ed-tok-command);font-weight:600}
.med-t-ctl{color:var(--ed-tok-control);font-weight:600}
.med-t-key{color:var(--ed-tok-key)}
.med-t-op{color:var(--ed-muted)}
.med-t-num{color:var(--ed-tok-number)}
.med-t-str{color:var(--ed-tok-string)}
.med-t-com{color:var(--ed-tok-comment);font-style:italic}
.med-t-btn{color:var(--ed-tok-button)}
.med-t-mut{color:var(--ed-muted)}
.med-t-bad{color:var(--ed-error)}
.med-sq-error,.med-sq-warning,.med-sq-info{text-decoration-line:underline;text-decoration-thickness:1px;text-underline-offset:3px;text-decoration-skip-ink:none}
.med-sq-error{text-decoration-style:wavy;text-decoration-color:var(--ed-error)}
.med-sq-warning{text-decoration-style:wavy;text-decoration-color:var(--ed-warning)}
.med-sq-info{text-decoration-style:dotted;text-decoration-thickness:2px;text-decoration-color:var(--ed-info)}
.med-m{background:color-mix(in srgb,var(--ed-accent) 16%,transparent);outline:1px solid color-mix(in srgb,var(--ed-accent) 55%,transparent);border-radius:2px}
.med-popup,.med-tip{position:fixed;z-index:2147483000;background:var(--ed-bg);color:var(--ed-text);border:1px solid var(--ed-line);border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);font-family:var(--ed-font);font-size:12.5px;line-height:1.45}
.med-popup{width:380px;max-width:calc(100vw - 16px);overflow:hidden;display:flex;flex-direction:column}
.med-popup[hidden],.med-tip[hidden]{display:none}
.med-list{max-height:${8 * 26 + 8}px;overflow-y:auto;padding:4px;overscroll-behavior:contain}
.med-opt{display:flex;align-items:center;gap:8px;height:26px;padding:0 8px;border-radius:5px;cursor:pointer;white-space:nowrap}
.med-opt:hover{background:var(--ed-active-line)}
.med-opt[aria-selected=true]{background:color-mix(in srgb,var(--ed-accent) 18%,transparent)}
.med-ol{color:var(--ed-text)}.med-ol-cmd{color:var(--ed-tok-command)}.med-ol-ctl,.med-ol-snip{color:var(--ed-tok-control)}.med-ol-key{color:var(--ed-tok-key)}.med-ol-btn{color:var(--ed-tok-button)}.med-ol-num{color:var(--ed-tok-number)}
.med-ol{flex:none}.med-ol b{font-weight:700;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.med-od{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;color:var(--ed-muted);font-size:11.5px}
.med-doc{border-top:1px solid var(--ed-line);padding:8px 12px 10px;background:var(--ed-gutter-bg)}
.med-doc code,.med-tip code{font-family:var(--ed-font);font-weight:600;color:var(--ed-tok-command)}
.med-doc p,.med-tip p{margin:4px 0 0;font-family:var(--font-ui);font-size:12.5px;color:var(--ed-text)}
.med-hint{padding:4px 12px 6px;color:var(--ed-muted);font-family:var(--font-ui);font-size:11px;border-top:1px solid var(--ed-line)}
.med-tip{max-width:min(460px,calc(100vw - 16px));padding:8px 12px;pointer-events:none}
.med-tip-row{display:flex;gap:8px;align-items:flex-start;font-family:var(--font-ui)}
.med-tip-row+.med-tip-row,.med-tip-row+.med-tip-doc,.med-tip-doc+.med-tip-row{margin-top:6px}
.med-tip-row+.med-tip-doc{border-top:1px solid var(--ed-line);padding-top:6px}
.med-dot{flex:none;width:8px;height:8px;border-radius:50%;margin-top:5px}
.med-dot-error{background:var(--ed-error)}.med-dot-warning{background:var(--ed-warning)}.med-dot-info{background:var(--ed-info)}
.med-src{color:var(--ed-muted);font-size:11px;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.med-flash.med-on{animation:none;opacity:1}.med-root *{scroll-behavior:auto!important}}
`;

  function injectStyles() {
    if (document.getElementById('med-styles')) return;
    const s = document.createElement('style');
    s.id = 'med-styles';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(s) { return s.replace(/[&<>"]/g, c => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&quot;')); }

  const CMD_ITEMS = COMMANDS.map(c => ({ kind: c.group === 'Loops' ? 'ctl' : 'cmd', label: c.name, filter: [c.name, ...c.aliases], detail: c.signature, cmd: c }));
  CMD_ITEMS.splice(8, 0,
    { kind: 'snip', label: 'LOOP n … END', filter: ['LOOP', 'REPEAT'], detail: 'repeat a block n times', snippet: 'count', cmd: { signature: 'LOOP 5\n  …\nEND', doc: 'Inserts a whole block. Type the count, then press Tab to jump inside it.' } },
    { kind: 'snip', label: 'LOOP forever … END', filter: ['LOOP', 'REPEAT', 'FOREVER'], detail: 'repeat until stopped', snippet: 'forever', cmd: { signature: 'LOOP forever\n  …\nEND', doc: 'Inserts a block that repeats until B or Stop. Put a DELAY inside it.' } }
  );
  const KEY_ITEMS = KEY_LIST.map(([n, d, more]) => ({ kind: 'key', label: n, filter: [n, ...(more ? more.split(' ') : [])], detail: d }));
  const BARE_ITEMS = KEY_ITEMS.filter(it => it.label !== 'end').map(it => Object.assign({}, it, { label: it.label.toUpperCase() }));
  const MEDIA_ITEMS = MEDIA_LIST.map(([n, d, more]) => ({ kind: 'btn', label: n, filter: [n, ...(more ? more.split(' ') : [])], detail: d }));
  const BUTTON_ITEMS = BUTTONS.map(([n, d]) => ({ kind: 'btn', label: n, detail: d }));
  const TIME_ITEMS = [['20', '20 milliseconds'], ['100', '100 milliseconds'], ['500', 'Half a second'], ['1s', 'One second'], ['2.5s', 'Two and a half seconds']].map(([n, d]) => ({ kind: 'num', label: n, detail: d }));
  const LOOP_ITEMS = [{ kind: 'ctl', label: 'forever', detail: 'until B or Stop' }].concat(['5', '10', '100'].map(n => ({ kind: 'num', label: n, detail: n + ' times' })));
  const ARG_ITEMS = { key: KEY_ITEMS, button: BUTTON_ITEMS, media: MEDIA_ITEMS, time: TIME_ITEMS, loop: LOOP_ITEMS };
  function argKind(op) {
    return KEY_OPS.has(op) ? 'key' : BUTTON_OPS.has(op) ? 'button' : TIME_OPS.has(op) ? 'time' : op === 'MEDIA' ? 'media' : op === 'LOOP' ? 'loop' : '';
  }

  function tokensHtml(text) {
    let html = '', pos = 0;
    for (const t of analyzeLine(text).tokens) {
      html += esc(text.slice(pos, t.from)) + '<span class="med-t-' + t.t + '">' + esc(text.slice(t.from, t.to)) + '</span>';
      pos = t.to;
    }
    return html + esc(text.slice(pos));
  }
  function highlight(text) { injectStyles(); return splitLines(text).map(tokensHtml).join('\n'); }

  function scoreOf(label, p) {
    if (!p) return { s: 1, hits: [] };
    const L = label.toUpperCase();
    if (L === p) return { s: 4, hits: range0(p.length) };
    if (L.startsWith(p)) return { s: 3, hits: range0(p.length) };
    if (p.length < 2) return { s: 0 };
    const hits = [];
    let j = 0;
    for (let i = 0; i < L.length && j < p.length; i++) if (L[i] === p[j]) { hits.push(i); j++; }
    return j === p.length && hits[0] === 0 ? { s: 2, hits } : { s: 0 };
  }
  function range0(n) { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; }

  function isExact(it, prefix) {
    const p = prefix.toUpperCase();
    return (it.filter || [it.label]).some(n => n.toUpperCase() === p);
  }

  let uidSeq = 0;

  function create(host, opts) {
    opts = opts || {};
    injectStyles();
    const uid = 'med' + (++uidSeq);
    const root = document.createElement('div');
    root.className = 'med-root';
    root.innerHTML =
      '<div class="med-scroller"><div class="med-inner">' +
      '<div class="med-gutter"></div>' +
      '<div class="med-content"><div class="med-bg"><div class="med-active"></div><div class="med-live-bg" hidden></div><div class="med-flash"></div></div>' +
      '<div class="med-layer" aria-hidden="true"></div>' +
      '<textarea class="med-input" aria-label="Macro script" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-autocomplete="list"></textarea>' +
      '</div></div></div>' +
      '<div class="med-popup" hidden><div class="med-list" role="listbox" aria-label="Suggestions"></div><div class="med-doc" hidden></div><div class="med-hint">Enter or Tab inserts, Esc closes</div></div>' +
      '<div class="med-tip" role="tooltip" hidden></div>';
    host.appendChild(root);

    const scroller = root.querySelector('.med-scroller');
    const gutter = root.querySelector('.med-gutter');
    const layer = root.querySelector('.med-layer');
    const ta = root.querySelector('.med-input');
    const activeEl = root.querySelector('.med-active');
    const liveEl = root.querySelector('.med-live-bg');
    const flashEl = root.querySelector('.med-flash');
    const popEl = root.querySelector('.med-popup');
    const listEl = root.querySelector('.med-list');
    const docEl = root.querySelector('.med-doc');
    const tipEl = root.querySelector('.med-tip');
    listEl.id = uid + '-list';
    tipEl.id = uid + '-tip';

    let lines = [];
    const gutterEls = [];
    let liveLine = 0;
    let merged = [];
    let lintTimer = 0;
    let programmatic = 0;
    let docId = null;
    const states = new Map();
    let matched = [];
    let curLine = -1;
    let snippet = null;
    let escArmed = false;
    let destroyed = false;
    const EMPTY = [];

    function makeLine(text) {
      const el = document.createElement('div');
      el.className = 'med-line';
      const L = { text, an: analyzeLine(text), el, key: '', diags: EMPTY, dev: null, match: false };
      paint(L);
      return L;
    }

    function lineHtml(L) {
      const text = L.text;
      const toks = L.an.tokens;
      const diags = L.diags;
      const n = text.length;
      const pts = new Set([0, n]);
      for (const t of toks) { pts.add(t.from); pts.add(t.to); }
      let eolSev = 0;
      for (const d of diags) {
        const f = Math.min(d.from, n), t = Math.min(d.to, n);
        if (t > f) { pts.add(f); pts.add(t); } else eolSev = Math.max(eolSev, SEV_RANK[d.severity]);
      }
      const m = L.match ? [L.an.opFrom, L.an.opTo] : null;
      if (m) { pts.add(m[0]); pts.add(m[1]); }
      const arr = Array.from(pts).sort((a, b) => a - b);
      let html = '';
      let ti = 0;
      for (let k = 0; k < arr.length - 1; k++) {
        const s = arr[k], e = arr[k + 1];
        if (e <= s) continue;
        while (ti < toks.length && toks[ti].to <= s) ti++;
        const t = ti < toks.length && toks[ti].from <= s ? toks[ti] : null;
        let sev = 0;
        for (const d of diags) if (d.from <= s && Math.min(d.to, n) >= e) sev = Math.max(sev, SEV_RANK[d.severity]);
        let cls = t ? 'med-t-' + t.t : '';
        if (sev) cls += ' med-sq-' + SEV_NAME[sev];
        if (m && s >= m[0] && e <= m[1]) cls += ' med-m';
        const chunk = esc(text.slice(s, e));
        html += cls ? '<span class="' + cls.trim() + '">' + chunk + '</span>' : chunk;
      }
      if (eolSev) html += '<span class="med-sq-' + SEV_NAME[eolSev] + '"> </span>';
      return html;
    }

    function paint(L) {
      let key = L.match ? 'm' : '';
      for (const d of L.diags) key += d.from + ',' + d.to + d.severity[0] + ';';
      if (L.painted && key === L.key) return;
      L.painted = true;
      L.key = key;
      L.el.innerHTML = lineHtml(L);
    }

    function lineSev(L) {
      let r = 0;
      for (const d of L.diags) r = Math.max(r, SEV_RANK[d.severity]);
      return r ? SEV_NAME[r] : '';
    }

    function syncGutter(from, to) {
      const n = lines.length;
      if (gutterEls.length !== n) {
        const frag = document.createDocumentFragment();
        while (gutterEls.length < n) {
          const g = document.createElement('div');
          g.className = 'med-gl';
          g._i = gutterEls.length;
          g.innerHTML = '<span class="med-gi"></span>';
          g.appendChild(document.createTextNode(String(gutterEls.length + 1)));
          gutterEls.push(g);
          frag.appendChild(g);
        }
        gutter.appendChild(frag);
        while (gutterEls.length > n) gutterEls.pop().remove();
        const digits = Math.max(2, String(n).length);
        gutter.style.width = 'calc(' + digits + 'ch + 34px)';
        scroller.style.scrollPaddingLeft = gutter.style.width;
        to = n;
      }
      for (let i = from; i < Math.min(to, n); i++) {
        const sev = lineSev(lines[i]);
        const g = gutterEls[i];
        if ((g.getAttribute('data-sev') || '') !== sev) {
          if (sev) g.setAttribute('data-sev', sev); else g.removeAttribute('data-sev');
        }
      }
    }

    function syncLines() {
      const nl = ta.value.split('\n');
      const old = lines;
      const max = Math.min(old.length, nl.length);
      let p = 0;
      while (p < max && old[p].text === nl[p]) p++;
      let s = 0;
      while (s < old.length - p && s < nl.length - p && old[old.length - 1 - s].text === nl[nl.length - 1 - s]) s++;
      const removed = old.slice(p, old.length - s);
      const added = nl.slice(p, nl.length - s).map(makeLine);
      if (!removed.length && !added.length) return false;
      for (const L of removed) L.el.remove();
      const ref = s ? old[old.length - s].el : null;
      const frag = document.createDocumentFragment();
      for (const L of added) frag.appendChild(L.el);
      layer.insertBefore(frag, ref);
      lines = old.slice(0, p).concat(added, old.slice(old.length - s));
      const countChanged = removed.length !== added.length;
      syncGutter(p, countChanged ? lines.length : p + added.length);
      if (countChanged && curLine >= 0 && gutterEls[curLine]) gutterEls[curLine].classList.remove('med-cur');
      if (countChanged) curLine = -1;
      return true;
    }

    function runLint() {
      clearTimeout(lintTimer);
      lintTimer = 0;
      const res = lintAnalyses(lines.map(L => L.an));
      const all = res;
      for (let i = 0; i < lines.length; i++) {
        const dev = lines[i].dev;
        if (!dev) continue;
        for (const message of dev) {
          const k = all.findIndex(d => d.line === i + 1 && d.source === 'lint' && d.severity === 'error' && d.message === message);
          let from, to;
          if (k >= 0) { from = all[k].from; to = all[k].to; all.splice(k, 1); }
          else { const an = lines[i].an; from = an.from; to = an.to; if (to <= from) { from = 0; to = lines[i].text.length; } }
          all.push({ line: i + 1, from, to, severity: 'error', message, source: 'device' });
        }
      }
      all.sort((x, y) => x.line - y.line || x.from - y.from || SEV_RANK[y.severity] - SEV_RANK[x.severity]);
      merged = all;
      const per = new Map();
      for (const d of all) {
        let a = per.get(d.line - 1);
        if (!a) per.set(d.line - 1, a = []);
        a.push(d);
      }
      for (let i = 0; i < lines.length; i++) {
        const L = lines[i];
        L.diags = per.get(i) || EMPTY;
        paint(L);
      }
      syncGutter(0, lines.length);
      updateMatch(true);
      if (opts.onDiagnostics) {
        try { opts.onDiagnostics(merged.map(d => Object.assign({}, d))); } catch (e) { console.error(e); }
      }
    }

    function scheduleLint() {
      clearTimeout(lintTimer);
      lintTimer = setTimeout(runLint, 150);
    }

    function lineStart(idx) {
      let o = 0;
      for (let i = 0; i < idx; i++) o += lines[i].text.length + 1;
      return o;
    }
    function posOf(off) {
      let o = 0;
      for (let i = 0; i < lines.length; i++) {
        const len = lines[i].text.length;
        if (off <= o + len) return { line: i, col: off - o, start: o };
        o += len + 1;
      }
      const last = lines.length - 1;
      return { line: last, col: lines[last].text.length, start: o - lines[last].text.length - 1 };
    }

    function locate(el, col) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n, acc = 0, last = null;
      while ((n = w.nextNode())) {
        if (acc + n.length >= col) return [n, col - acc];
        acc += n.length;
        last = n;
      }
      return last ? [last, last.length] : [el, 0];
    }
    function colRects(idx, from, to) {
      const el = lines[idx].el;
      const r = document.createRange();
      const a = locate(el, from), b = locate(el, to);
      r.setStart(a[0], a[1]);
      r.setEnd(b[0], b[1]);
      return Array.from(r.getClientRects());
    }
    function colX(idx, col) {
      if (col <= 0 || !lines[idx].text) return 0;
      const rects = colRects(idx, 0, Math.min(col, lines[idx].text.length));
      if (!rects.length) return 0;
      return rects[rects.length - 1].right - lines[idx].el.getBoundingClientRect().left;
    }

    function ensureVisible() {
      if (destroyed) return;
      const off = ta.selectionDirection === 'backward' ? ta.selectionStart : ta.selectionEnd;
      const p = posOf(off);
      const top = PAD_T + p.line * LH;
      if (top - PAD_T < scroller.scrollTop) scroller.scrollTop = p.line === 0 ? 0 : top - 4;
      else if (top + LH + 4 > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = top + LH + 4 - scroller.clientHeight;
      const x = PAD_L + colX(p.line, p.col);
      const gw = gutter.offsetWidth;
      const view = scroller.clientWidth - gw;
      if (x - 16 < scroller.scrollLeft) scroller.scrollLeft = Math.max(0, x - 48);
      else if (x + 16 > scroller.scrollLeft + view) scroller.scrollLeft = x + 48 - view;
    }
    let revealQueued = false;
    function queueReveal() {
      if (revealQueued) return;
      revealQueued = true;
      requestAnimationFrame(() => { revealQueued = false; ensureVisible(); if (pop.open) positionPopup(); });
    }

    function findPartner(idx) {
      const step = lines[idx].an.op === 'LOOP' ? 1 : -1;
      let depth = 0;
      for (let j = idx; j >= 0 && j < lines.length; j += step) {
        const op = lines[j].an.op;
        if (op === 'LOOP') depth++;
        else if (op === 'END') depth--;
        if (depth === 0) return j;
      }
      return -1;
    }

    function updateMatch(force) {
      const p = posOf(ta.selectionStart);
      const idx = p.line;
      if (opts.onCursor) opts.onCursor(p.line + 1, p.col + 1);
      if (idx !== curLine || force) {
        if (curLine >= 0 && gutterEls[curLine]) gutterEls[curLine].classList.remove('med-cur');
        curLine = idx;
        if (gutterEls[idx]) gutterEls[idx].classList.add('med-cur');
        activeEl.style.top = (PAD_T + idx * LH) + 'px';
      }
      activeEl.style.display = ta.selectionStart === ta.selectionEnd ? '' : 'none';
      const want = [];
      const a = lines[idx] && lines[idx].an;
      if (a && (a.op === 'LOOP' || a.op === 'END')) {
        const j = findPartner(idx);
        if (j >= 0) want.push(lines[idx], lines[j]);
      }
      for (const L of matched) if (want.indexOf(L) < 0) { L.match = false; paint(L); }
      for (const L of want) if (!L.match) { L.match = true; paint(L); }
      matched = want;
    }
    let matchQueued = false;
    function queueMatch() {
      if (matchQueued) return;
      matchQueued = true;
      requestAnimationFrame(() => { matchQueued = false; if (!destroyed) updateMatch(false); });
    }

    function edit(text, start, end, selStart, selEnd) {
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(start, end);
      programmatic++;
      let ok = false;
      try {
        ok = text === '' ? (start === end ? true : document.execCommand('delete', false)) : document.execCommand('insertText', false, text);
      } catch (e) { ok = false; }
      if (!ok) {
        ta.setRangeText(text, start, end, 'end');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      }
      programmatic--;
      if (selStart != null) ta.setSelectionRange(selStart, selEnd == null ? selStart : selEnd);
      queueReveal();
      queueMatch();
    }

    function touchedLines() {
      const s = ta.selectionStart, e = ta.selectionEnd;
      const a = posOf(s), b = posOf(e);
      let last = b.line;
      if (e > s && b.col === 0 && b.line > a.line) last--;
      return { first: a.line, last, s, e };
    }

    function rewriteLines(first, last, fn, keepStartAtLineStart) {
      const s = ta.selectionStart, e = ta.selectionEnd;
      const base = lineStart(first);
      const changes = [];
      const out = [];
      for (let i = first; i <= last; i++) {
        const t = lines[i].text;
        const ch = fn(t, i);
        if (ch) { out.push(t.slice(0, ch.at) + ch.ins + t.slice(ch.at + ch.del)); changes.push(ch); }
        else { out.push(t); changes.push(null); }
      }
      const oldBlock = lines.slice(first, last + 1).map(L => L.text).join('\n');
      const newBlock = out.join('\n');
      if (oldBlock === newBlock) return;
      const map = (off, isStart) => {
        const p = posOf(off);
        if (p.line < first) return off;
        let shift = 0;
        for (let i = first; i < Math.min(p.line, last + 1); i++) { const c = changes[i - first]; if (c) shift += c.ins.length - c.del; }
        if (p.line > last) return off + shift;
        const c = changes[p.line - first];
        let col = p.col;
        const keep = c && (col < c.at || (col === c.at && isStart && keepStartAtLineStart && c.del === 0 && s !== e));
        if (c && !keep) col = col >= c.at + c.del ? col + c.ins.length - c.del : c.at;
        return lineStart(p.line) + shift + col;
      };
      const ns = map(s, true), ne = map(e, false);
      edit(newBlock, base, base + oldBlock.length, ns, ne);
    }

    function indent() {
      const s = ta.selectionStart, e = ta.selectionEnd;
      if (s === e) {
        const p = posOf(s);
        const n = INDENT.length - (p.col % INDENT.length);
        edit(' '.repeat(n), s, e);
        return;
      }
      const t = touchedLines();
      rewriteLines(t.first, t.last, txt => (txt.length ? { at: 0, del: 0, ins: INDENT } : null), true);
    }

    function outdent() {
      const t = touchedLines();
      rewriteLines(t.first, t.last, txt => {
        if (txt[0] === '\t') return { at: 0, del: 1, ins: '' };
        let n = 0;
        while (n < INDENT.length && txt[n] === ' ') n++;
        return n ? { at: 0, del: n, ins: '' } : null;
      });
    }

    function toggleComment() {
      const t = touchedLines();
      const idxs = [];
      for (let i = t.first; i <= t.last; i++) if (trimA(lines[i].text)) idxs.push(i);
      if (!idxs.length) {
        const p = posOf(ta.selectionStart);
        const txt = lines[p.line].text;
        const ind = txt.length - txt.replace(/^[ \t]*/, '').length;
        rewriteLines(p.line, p.line, () => ({ at: ind, del: 0, ins: '# ' }));
        return;
      }
      const all = idxs.every(i => /^\s*(#|\/\/)/.test(lines[i].text));
      if (all) {
        rewriteLines(t.first, t.last, txt => {
          const m = /^(\s*)((?:#|\/\/) ?)/.exec(txt);
          return m ? { at: m[1].length, del: m[2].length, ins: '' } : null;
        });
      } else {
        let min = Infinity;
        for (const i of idxs) min = Math.min(min, lines[i].text.length - lines[i].text.replace(/^[ \t]*/, '').length);
        rewriteLines(t.first, t.last, txt => (trimA(txt) ? { at: min, del: 0, ins: '# ' } : null));
      }
    }

    function newline() {
      const s = ta.selectionStart, e = ta.selectionEnd;
      const p = posOf(s);
      const txt = lines[p.line].text;
      let ind = (txt.match(/^[ \t]*/) || [''])[0];
      if (ind.length > p.col) ind = ind.slice(0, p.col);
      const a = lines[p.line].an;
      if (a.op === 'LOOP' && p.col >= a.opTo) ind += INDENT;
      edit('\n' + ind, s, e);
    }

    function smartBackspace() {
      const s = ta.selectionStart;
      if (s !== ta.selectionEnd) return false;
      const p = posOf(s);
      if (p.col === 0) return false;
      const before = lines[p.line].text.slice(0, p.col);
      if (!/^ +$/.test(before)) return false;
      const n = p.col % INDENT.length || INDENT.length;
      edit('', s - n, s);
      return true;
    }

    function endDedent() {
      const s = ta.selectionStart;
      if (s !== ta.selectionEnd) return;
      const p = posOf(s);
      const L = lines[p.line];
      if (upA(trimA(L.text)) !== 'END') return;
      if (p.col !== trimSpan(L.text)[1]) return;
      let depth = 0, target = null;
      for (let j = p.line - 1; j >= 0; j--) {
        const b = lines[j].an;
        if (b.op === 'END') depth++;
        else if (b.op === 'LOOP') { if (!depth) { target = (lines[j].text.match(/^[ \t]*/) || [''])[0]; break; } depth--; }
      }
      if (target == null) return;
      const cur = (L.text.match(/^[ \t]*/) || [''])[0];
      if (cur === target) return;
      const st = p.start;
      edit(target, st, st + cur.length, st + target.length + 3);
    }

    const pop = { open: false, items: [], active: -1, ctx: null, navigated: false };

    function getContext() {
      const s = ta.selectionStart;
      if (s !== ta.selectionEnd) return null;
      const p = posOf(s);
      const text = lines[p.line].text;
      const before = text.slice(0, p.col);
      const lead = trimSpan(before + '.')[0];
      const t = before.slice(lead);
      if (isComment(t)) return null;
      const sp = t.search(/[ \t]/);
      const context = (kind, prefix, chars) => {
        let end = p.col;
        while (end < text.length && chars.test(text[end])) end++;
        return { kind, prefix, from: s - prefix.length, to: p.start + end, line: p.line, argEmpty: !prefix };
      };
      if (sp < 0 && /^[A-Za-z_0-9]*$/.test(t)) {
        const ctx = context('command', t, /[A-Za-z_0-9]/);
        ctx.indent = text.slice(0, lead);
        return ctx;
      }
      const cmd = sp < 0 ? null : CMD_MAP.get(upA(t.slice(0, sp)));
      const kind = cmd ? argKind(cmd.name) : 'key';
      if (!kind) return null;
      const arg = cmd ? t.slice(sp + 1) : t;
      if (kind === 'key') return context('key', /[A-Za-z0-9]*$/.exec(arg)[0], /[A-Za-z0-9]/);
      const prefix = arg.slice(trimSpan(arg + '.')[0]);
      if (!/^[A-Za-z0-9_.]*$/.test(prefix)) return null;
      return context(kind, prefix, /[A-Za-z0-9_.]/);
    }

    function itemsFor(ctx) {
      const src = ctx.kind !== 'command' ? ARG_ITEMS[ctx.kind] : ctx.prefix ? CMD_ITEMS.concat(BARE_ITEMS) : CMD_ITEMS;
      const P = ctx.prefix.toUpperCase();
      const out = [];
      src.forEach((it, i) => {
        let sc;
        if (it.filter) {
          sc = { s: 0 };
          for (const f of it.filter) { const r = scoreOf(f, P); if (r.s > sc.s) sc = r; }
          const own = scoreOf(it.label, P);
          sc = own.s >= sc.s ? own : { s: Math.min(sc.s, 3) - 0.5, hits: [] };
        } else sc = scoreOf(it.label, P);
        if (sc.s > 0) out.push({ it, s: sc.s, hits: sc.hits, i });
      });
      out.sort((a, b) => b.s - a.s || a.i - b.i);
      return out;
    }

    function openPopup(manual) {
      const ctx = getContext();
      if (!ctx || (!manual && ctx.kind === 'command' && !ctx.prefix)) { closePopup(); return false; }
      const items = itemsFor(ctx);
      if (!items.length || (!manual && items.length === 1 && isExact(items[0].it, ctx.prefix))) { closePopup(); return false; }
      const keepLabel = pop.open && pop.navigated && pop.items[pop.active] ? pop.items[pop.active].it.label : null;
      pop.ctx = ctx;
      pop.items = items;
      pop.navigated = false;
      pop.active = !manual && (ctx.kind === 'time' || ctx.kind === 'loop' || (ctx.kind === 'key' && ctx.prefix.length < 2) || (ctx.kind !== 'command' && !ctx.prefix)) ? -1 : 0;
      if (keepLabel) {
        const k = items.findIndex(x => x.it.label === keepLabel);
        if (k >= 0) { pop.active = k; pop.navigated = true; }
      }
      pop.open = true;
      renderPopup();
      popEl.hidden = false;
      ta.setAttribute('aria-controls', listEl.id);
      positionPopup();
      hideTip();
      return true;
    }

    function closePopup() {
      if (!pop.open) return;
      pop.open = false;
      pop.items = [];
      popEl.hidden = true;
      ta.removeAttribute('aria-activedescendant');
      ta.removeAttribute('aria-controls');
    }

    function renderPopup() {
      let html = '';
      pop.items.forEach((x, i) => {
        const it = x.it;
        let label = '';
        for (let k = 0; k < it.label.length; k++) {
          const c = esc(it.label[k]);
          label += x.hits && x.hits.indexOf(k) >= 0 ? '<b>' + c + '</b>' : c;
        }
        html += '<div class="med-opt" role="option" id="' + uid + '-o' + i + '" data-i="' + i + '" aria-selected="' + (i === pop.active) + '">' +
          '<span class="med-ol med-ol-' + it.kind + '">' + label + '</span><span class="med-od">' + esc(it.detail || '') + '</span></div>';
      });
      listEl.innerHTML = html;
      syncActive();
    }

    function syncActive() {
      const opts2 = listEl.children;
      for (let i = 0; i < opts2.length; i++) opts2[i].setAttribute('aria-selected', String(i === pop.active));
      const cur = pop.items[pop.active];
      if (cur) {
        ta.setAttribute('aria-activedescendant', uid + '-o' + pop.active);
        const el = opts2[pop.active];
        if (el.offsetTop < listEl.scrollTop + 4) listEl.scrollTop = el.offsetTop - 4;
        else if (el.offsetTop + el.offsetHeight > listEl.scrollTop + listEl.clientHeight - 4) listEl.scrollTop = el.offsetTop + el.offsetHeight - listEl.clientHeight + 4;
      } else ta.removeAttribute('aria-activedescendant');
      const docItem = cur || pop.items[0];
      if (docItem && docItem.it.cmd) {
        docEl.hidden = false;
        docEl.innerHTML = '<code>' + esc(docItem.it.cmd.signature).replace(/\n/g, '<br>').replace(/ {2}/g, '&nbsp;&nbsp;') + '</code><p>' + esc(docItem.it.cmd.doc) + '</p>';
      } else docEl.hidden = true;
    }

    function positionPopup() {
      if (!pop.open || !pop.ctx) return;
      const p = posOf(pop.ctx.from);
      const L = lines[p.line];
      if (!L) return;
      const lr = L.el.getBoundingClientRect();
      const sr = scroller.getBoundingClientRect();
      if (lr.bottom < sr.top || lr.top > sr.bottom) { closePopup(); return; }
      const x = lr.left + colX(p.line, p.col) - 13;
      const ph = popEl.offsetHeight, pw = popEl.offsetWidth;
      let top = lr.bottom + 2;
      if (top + ph > window.innerHeight - 4 && lr.top - ph - 2 > 4) top = lr.top - ph - 2;
      const left = Math.max(4, Math.min(x, window.innerWidth - pw - 4));
      popEl.style.top = top + 'px';
      popEl.style.left = left + 'px';
    }

    function moveActive(d) {
      const n = pop.items.length;
      if (!n) return;
      if (pop.active < 0) pop.active = d > 0 ? 0 : n - 1;
      else pop.active = Math.max(0, Math.min(n - 1, pop.active + d));
      pop.navigated = true;
      syncActive();
    }

    function accept(i) {
      const x = pop.items[i];
      const ctx = pop.ctx;
      closePopup();
      if (!x || !ctx) return;
      const it = x.it;
      if (it.snippet) {
        const ind = ctx.indent || '';
        const head = it.snippet === 'count' ? 'LOOP 5' : 'LOOP forever';
        const text = head + '\n' + ind + INDENT + '\n' + ind + 'END';
        const body = ctx.from + head.length + 1 + ind.length + INDENT.length;
        if (it.snippet === 'count') {
          edit(text, ctx.from, ctx.to, ctx.from + 5, ctx.from + 6);
          snippet = { distFromEnd: ta.value.length - body };
        } else edit(text, ctx.from, ctx.to, body);
        return;
      }
      if (it.cmd) {
        const plain = PLAIN_OPS.has(it.label);
        const space = !plain && ta.value[ctx.to] !== ' ';
        edit(it.label + (space ? ' ' : ''), ctx.from, ctx.to, ctx.from + it.label.length + (plain ? 0 : 1));
        if (plain) endDedent();
        else if (argKind(it.label)) openPopup(false);
        return;
      }
      edit(it.label, ctx.from, ctx.to, ctx.from + it.label.length);
    }

    function tipHtmlForDiags(ds) {
      return ds.map(d => '<div class="med-tip-row"><span class="med-dot med-dot-' + d.severity + '" aria-hidden="true"></span><span>' +
        esc(d.message) + (d.source === 'device' ? ' <span class="med-src">(device)</span>' : '') + '</span></div>').join('');
    }

    let tipKey = '', tipTimer = 0, hoverRaf = 0, hoverPt = null;
    function hideTip() {
      clearTimeout(tipTimer);
      tipKey = '';
      if (!tipEl.hidden) tipEl.hidden = true;
      ta.removeAttribute('aria-describedby');
    }
    function showTip(key, html, rect, delay) {
      if (key === tipKey) return;
      hideTip();
      tipKey = key;
      tipTimer = setTimeout(() => {
        if (tipKey !== key || pop.open) return;
        tipEl.innerHTML = html;
        tipEl.hidden = false;
        const h = tipEl.offsetHeight, w = tipEl.offsetWidth;
        let top = rect.bottom + 4;
        if (top + h > window.innerHeight - 4) top = Math.max(4, rect.top - h - 4);
        tipEl.style.top = top + 'px';
        tipEl.style.left = Math.max(4, Math.min(rect.left, window.innerWidth - w - 4)) + 'px';
        ta.setAttribute('aria-describedby', tipEl.id);
      }, delay);
    }

    function inRects(rects, x, y, top, bottom) {
      for (const r of rects) if (x >= r.left - 1 && x <= r.right + 1 && y >= top && y <= bottom) return r;
      return null;
    }

    function hoverAt(x, y) {
      const lr = layer.getBoundingClientRect();
      const idx = Math.floor((y - lr.top - PAD_T) / LH);
      const L = lines[idx];
      if (!L) { hideTip(); return; }
      const er = L.el.getBoundingClientRect();
      const hits = [];
      let anchor = null;
      for (const d of L.diags) {
        let rects;
        if (d.to > d.from) rects = colRects(idx, d.from, Math.min(d.to, L.text.length));
        else { const ex = er.left + colX(idx, L.text.length); rects = [{ left: ex, right: ex + 8, top: er.top, bottom: er.bottom }]; }
        const r = inRects(rects, x, y, er.top, er.bottom);
        if (r) { hits.push(d); anchor = anchor || r; }
      }
      let doc = '', docKey = '';
      const a = L.an;
      if (a.op && CMD_MAP.has(a.op)) {
        const r = inRects(colRects(idx, a.opFrom, a.opTo), x, y, er.top, er.bottom);
        if (r) {
          const c = CMD_MAP.get(a.op);
          doc = '<div class="med-tip-doc"><code>' + esc(c.signature) + '</code><p>' + esc(c.doc) + '</p></div>';
          docKey = 'c' + a.opFrom;
          anchor = anchor || r;
        }
      }
      if (!doc) {
        for (const t of a.tokens) {
          if (t.t !== 'key' && t.t !== 'btn') continue;
          const r = inRects(colRects(idx, t.from, t.to), x, y, er.top, er.bottom);
          if (!r) continue;
          const name = L.text.slice(t.from, t.to).toLowerCase();
          let desc = t.t === 'key' ? KEY_DOC.get(name) : a.op === 'MEDIA' ? MEDIA_DOC.get(name) : BUTTONS[BUTTON_WORDS.get(name)][1];
          if (!desc) desc = 'The ' + name + ' key' + (SHIFTED.test(name) ? ', with Shift pressed for you' : '');
          else if (SHIFTED_NAMES.has(name)) desc += '  with Shift pressed for you';
          if (desc) { doc = '<div class="med-tip-doc"><code>' + esc(name) + '</code><p>' + esc(desc) + '</p></div>'; docKey = 'k' + t.from; anchor = anchor || r; }
          break;
        }
      }
      if (!hits.length && !doc) { hideTip(); return; }
      const key = idx + ':' + hits.map(d => d.from + d.message).join('|') + docKey + L.key;
      showTip(key, tipHtmlForDiags(hits) + doc, { left: anchor.left, top: er.top, bottom: er.bottom }, 350);
    }

    ta.addEventListener('mousemove', e => {
      if (e.buttons || pop.open) { hideTip(); return; }
      hoverPt = [e.clientX, e.clientY];
      if (hoverRaf) return;
      hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (hoverPt) hoverAt(hoverPt[0], hoverPt[1]); });
    });
    ta.addEventListener('mouseleave', () => { hoverPt = null; hideTip(); });

    gutter.addEventListener('mousemove', e => {
      const g = e.target.closest && e.target.closest('.med-gl');
      const L = g && lines[g._i];
      if (!L || !L.diags.length) { if (tipKey.startsWith('g')) hideTip(); return; }
      const r = g.firstChild.getBoundingClientRect();
      showTip('g' + g._i + L.key, tipHtmlForDiags(L.diags), { left: r.left, top: r.top, bottom: r.bottom }, 120);
    });
    gutter.addEventListener('mouseleave', hideTip);
    gutter.addEventListener('mousedown', e => {
      const g = e.target.closest && e.target.closest('.med-gl');
      if (!g || !lines[g._i] || e.button !== 0) return;
      e.preventDefault();
      const st = lineStart(g._i);
      const en = g._i + 1 < lines.length ? st + lines[g._i].text.length + 1 : st + lines[g._i].text.length;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(st, en);
      closePopup();
      queueMatch();
    });

    listEl.addEventListener('mousedown', e => e.preventDefault());
    listEl.addEventListener('click', e => {
      const o = e.target.closest('.med-opt');
      if (o) accept(Number(o.getAttribute('data-i')));
    });

    ta.addEventListener('input', e => {
      if (destroyed) return;
      const changed = syncLines();
      if (changed) {
        for (const L of matched) if (lines.indexOf(L) < 0) L.match = false;
        scheduleLint();
      }
      queueMatch();
      queueReveal();
      hideTip();
      if (opts.onChange) { try { opts.onChange(ta.value); } catch (err) { console.error(err); } }
      if (programmatic) return;
      if (snippet && ta.value.length - snippet.distFromEnd < 0) snippet = null;
      const type = e.inputType || '';
      if (e.isComposing || type === 'insertCompositionText') return;
      if (type === 'insertText' && e.data) {
        const ch = e.data[e.data.length - 1];
        if (/[dD]/.test(ch)) endDedent();
        if (pop.open) {
          if (!openPopup(false)) closePopup();
          return;
        }
        const ctx = getContext();
        if (!ctx) return;
        const typed = /[A-Za-z0-9_]/.test(ch);
        if (ctx.kind === 'command' ? /[A-Za-z]/.test(ch) : ctx.kind === 'time' ? ch === ' ' : typed || ch === ' ' || (ctx.kind === 'key' && ch === '+')) openPopup(false);
      } else if (type.startsWith('delete') && pop.open) {
        const ctx = getContext();
        if (!ctx || (ctx.kind === 'command' && !ctx.prefix)) closePopup();
        else openPopup(pop.ctx && pop.ctx.kind !== 'command');
      } else closePopup();
    });

    ta.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      const mod = e.ctrlKey || e.metaKey;
      hideTip();
      if (pop.open) {
        const k = e.key;
        if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); moveActive(k === 'ArrowDown' ? 1 : -1); return; }
        if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); moveActive(k === 'PageDown' ? 7 : -7); return; }
        if (k === 'Escape') { e.preventDefault(); closePopup(); return; }
        if (k === 'Tab' && !e.shiftKey && !mod && !e.altKey) { e.preventDefault(); accept(pop.active < 0 ? 0 : pop.active); return; }
        if (k === 'Enter' && !mod && !e.altKey && !e.shiftKey) {
          const cur = pop.items[pop.active];
          if (cur && (pop.navigated || !isExact(cur.it, pop.ctx.prefix))) { e.preventDefault(); accept(pop.active); return; }
          closePopup();
        }
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') closePopup();
      }
      if (mod && !e.altKey && !e.shiftKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (opts.onSave) { try { opts.onSave(); } catch (err) { console.error(err); } }
        return;
      }
      if (mod && !e.altKey && (e.key === '/' || e.code === 'Slash')) { e.preventDefault(); toggleComment(); return; }
      if (mod && !e.altKey && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); openPopup(true); return; }
      if (e.key === 'Escape') { snippet = null; escArmed = true; return; }
      if (e.key === 'Tab' && !mod && !e.altKey) {
        if (escArmed) { escArmed = false; return; }
        e.preventDefault();
        if (!e.shiftKey && snippet) {
          const pos = ta.value.length - snippet.distFromEnd;
          snippet = null;
          if (pos >= ta.selectionEnd) { ta.setSelectionRange(pos, pos); queueMatch(); queueReveal(); return; }
        }
        if (e.shiftKey) outdent(); else indent();
        return;
      }
      escArmed = false;
      if (e.key === 'Enter' && !mod && !e.altKey) { e.preventDefault(); snippet = null; newline(); return; }
      if (e.key === 'Backspace' && !mod && !e.altKey && smartBackspace()) { e.preventDefault(); return; }
      queueReveal();
    });

    ta.addEventListener('mousedown', () => { closePopup(); snippet = null; escArmed = false; hideTip(); });
    ta.addEventListener('blur', () => { closePopup(); hideTip(); });
    ta.addEventListener('scroll', () => { if (ta.scrollTop || ta.scrollLeft) { ta.scrollTop = 0; ta.scrollLeft = 0; } });
    ta.addEventListener('select', queueMatch);
    scroller.addEventListener('scroll', () => { hideTip(); if (pop.open) positionPopup(); });
    const onSel = () => { if (document.activeElement === ta) queueMatch(); };
    document.addEventListener('selectionchange', onSel);
    const onWinScroll = e => { if (pop.open && !popEl.contains(e.target)) positionPopup(); };
    window.addEventListener('scroll', onWinScroll, true);
    window.addEventListener('resize', onWinScroll);

    lines = [makeLine('')];
    layer.appendChild(lines[0].el);
    syncGutter(0, 1);
    updateMatch(true);

    function setValue(text, id) {
      if (docId != null) {
        states.set(docId, { st: scroller.scrollTop, sl: scroller.scrollLeft, s: ta.selectionStart, e: ta.selectionEnd, d: ta.selectionDirection });
      }
      docId = id == null ? null : id;
      closePopup();
      hideTip();
      snippet = null;
      text = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
      programmatic++;
      ta.value = text;
      programmatic--;
      for (const L of lines) L.dev = null;
      syncLines();
      for (const L of lines) L.match = false;
      matched = [];
      curLine = -1;
      const st = docId != null ? states.get(docId) : null;
      const len = ta.value.length;
      if (st) ta.setSelectionRange(Math.min(st.s, len), Math.min(st.e, len), st.d);
      else ta.setSelectionRange(0, 0);
      runLint();
      scroller.scrollTop = st ? st.st : 0;
      scroller.scrollLeft = st ? st.sl : 0;
    }

    function setLiveLine(n) {
      const idx = n > 0 && n <= lines.length ? n : 0;
      if (idx === liveLine) return;
      if (gutterEls[liveLine - 1]) gutterEls[liveLine - 1].classList.remove('med-live');
      liveLine = idx;
      liveEl.hidden = !idx;
      if (!idx) return;
      gutterEls[idx - 1].classList.add('med-live');
      liveEl.style.top = (PAD_T + (idx - 1) * LH) + 'px';
    }

    function insertLine(text) {
      const p = posOf(ta.selectionStart);
      const cur = lines[p.line].text;
      const end = p.start + cur.length;
      const ind = (cur.match(/^[ \t]*/) || [''])[0];
      if (trimA(cur)) edit('\n' + ind + text, end, end);
      else edit(ind + text, p.start, end);
    }

    function setDeviceErrors(list) {
      for (const L of lines) L.dev = null;
      for (const d of list || []) {
        const i = Number(d && d.line) - 1;
        if (!(i >= 0 && i < lines.length) || !d.message) continue;
        (lines[i].dev || (lines[i].dev = [])).push(String(d.message));
      }
      runLint();
    }

    function revealLine(n) {
      const idx = Math.max(0, Math.min(lines.length - 1, (Number(n) || 1) - 1));
      const st = lineStart(idx);
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(st, st);
      closePopup();
      const top = PAD_T + idx * LH;
      if (top < scroller.scrollTop || top + LH > scroller.scrollTop + scroller.clientHeight) {
        scroller.scrollTop = Math.max(0, top - Math.round(scroller.clientHeight / 3));
      }
      scroller.scrollLeft = 0;
      updateMatch(true);
      flashEl.style.top = top + 'px';
      flashEl.classList.remove('med-on');
      void flashEl.offsetWidth;
      flashEl.classList.add('med-on');
      clearTimeout(flashEl._t);
      flashEl._t = setTimeout(() => flashEl.classList.remove('med-on'), 1400);
    }

    return {
      getValue: () => ta.value,
      setValue,
      focus: () => ta.focus({ preventScroll: true }),
      setLiveLine,
      insert: text => edit(text, ta.selectionStart, ta.selectionEnd),
      insertLine,
      setDeviceErrors,
      getDiagnostics: () => { if (lintTimer) runLint(); return merged.map(d => Object.assign({}, d)); },
      revealLine,
      textarea: ta,
      destroy: () => {
        destroyed = true;
        clearTimeout(lintTimer);
        document.removeEventListener('selectionchange', onSel);
        window.removeEventListener('scroll', onWinScroll, true);
        window.removeEventListener('resize', onWinScroll);
        root.remove();
      },
    };
  }

  const SEV_NAME = ['', 'info', 'warning', 'error'];

  window.MacroEditor = {
    create,
    lint,
    highlight,
    comboError: text => scanCombo(text).error,
    COMMANDS,
    KEYS: KEY_LIST.map(([name, doc]) => ({ name, doc })),
    MEDIA: MEDIA_LIST.map(([name, doc]) => ({ name, doc })),
  };
})();
