const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');

async function connect(url) {
  return new Promise((resolve, reject) => {
    const endpoint = new URL(url);
    const request = http.request({hostname:endpoint.hostname, port:endpoint.port, path:endpoint.pathname, headers:{Connection:'Upgrade', Upgrade:'websocket', 'Sec-WebSocket-Version':'13', 'Sec-WebSocket-Key':crypto.randomBytes(16).toString('base64')}});
    request.on('error', reject);
    request.on('upgrade', (response, stream) => {
      let buffered = Buffer.alloc(0);
      const client = {close:()=>stream.destroy(), send:text=>{
        const payload = Buffer.from(text);
        const header = Buffer.alloc(payload.length < 126 ? 2 : 4);
        header[0]=0x81;
        if(payload.length<126) header[1]=0x80|payload.length;
        else {header[1]=0x80|126; header.writeUInt16BE(payload.length,2);}
        const mask=crypto.randomBytes(4);
        stream.write(Buffer.concat([header,mask,Buffer.from(payload.map((b,i)=>b^mask[i%4]))]));
      }};
      stream.on('data', chunk => {
        buffered=Buffer.concat([buffered,chunk]);
        while(buffered.length>=2){
          let length=buffered[1]&127, offset=2;
          if(length===126){if(buffered.length<4)return; length=buffered.readUInt16BE(2);offset=4;}
          else if(length===127){if(buffered.length<10)return;length=Number(buffered.readBigUInt64BE(2));offset=10;}
          if(buffered.length<offset+length)return;
          const opcode=buffered[0]&15;
          const payload=buffered.subarray(offset,offset+length);
          buffered=buffered.subarray(offset+length);
          if(opcode===1)client.onmessage?.({data:payload.toString()});
        }
      });
      resolve(client);
    });
    request.end();
  });
}

(async () => {
  const watchdog = setTimeout(() => { console.error('Verification timeout'); process.exit(1); }, 45000);
  console.log('Starting browser verification');
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'expenses-check-'));
  const browser = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      let log = '';
      const timer = setTimeout(() => reject(new Error('Browser startup timeout')), 20000);
      browser.on('error', reject);
      browser.stderr.on('data', data => {
        log += data;
        const match = log.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) { clearTimeout(timer); resolve(match[1]); }
      });
    });
    const origin = new URL(endpoint).origin.replace('ws:', 'http:');
    console.log('Browser ready');
    const targets = await (await fetch(`${origin}/json/list`)).json();
    socket = await connect(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
    console.log('Connected');
    let id = 0;
    const pending = new Map();
    socket.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      console.log('CDP request', method);
      pending.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async expression => {
      const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
      return result.result.value;
    };
    await call('Page.enable');
    console.log('Page enabled');
    await call('Page.navigate', { url: pathToFileURL(path.resolve('index.html')).href });
    const waitReady = async () => {
      for (let n = 0; n < 100; n++) {
        if (await evaluate('document.readyState === "complete" && Boolean(document.querySelector("#date")?.value)')) return;
        await new Promise(r => setTimeout(r, 50));
      }
      throw new Error('Page load timeout');
    };
    await waitReady();
    console.log('App ready');
    const result = await evaluate(`(() => {
      const checks = [];
      const check = (condition, label) => { if (!condition) throw Error(label); checks.push(label); };
      const el = id => document.getElementById(id);
      const today = el('date').value;
      const now = new Date();
      check(today === [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-'), 'Local default date');
      check(el('month-total').textContent === '0 ₸' && !el('empty-state').hidden, 'Empty state and zero total');
      const add = (amount, category='Еда', date=today, comment='') => {
        el('amount').value=amount; el('category').value=category; el('date').value=date; el('comment').value=comment;
        el('expense-form').requestSubmit();
      };
      for (const value of ['', 'abc', '0', '-1', '1.5', '9007199254740992']) {
        add(value);
        check(el('expense-list').children.length === 0 && el('amount-error').textContent.length > 0, 'Reject amount: ' + value);
      }
      add('100', 'Еда', '');
      check(el('expense-list').children.length === 0 && el('date-error').textContent.length > 0, 'Reject missing date');
      add('100', 'Еда', '2026-02-30');
      check(el('expense-list').children.length === 0, 'Reject impossible date');
      add('5 000', 'Еда'); add('2500', 'Транспорт'); add('12000', 'Дом', today, '<b>текст</b>');
      check(el('month-total').textContent === '19 500 ₸', 'Control total 19 500');
      check(el('expense-list').firstChild.querySelector('.expense-category').textContent === 'Дом', 'Newest addition first for equal dates');
      check(el('expense-list').firstChild.querySelector('.expense-comment').textContent === '<b>текст</b>' && !el('expense-list').querySelector('b'), 'Comment is plain text');
      check(!el('amount').value && !el('comment').value, 'Successful form reset');
      const past = new Date(now.getFullYear(), now.getMonth()-1, 1, 12);
      const pastDay = [past.getFullYear(), String(past.getMonth()+1).padStart(2,'0'), '01'].join('-');
      add('700', 'Другое', pastDay, 'Длинный комментарий '.repeat(100));
      add('800', 'Еда', (now.getFullYear()-1) + today.slice(4));
      check(el('month-total').textContent === '19 500 ₸', 'Exclude other month and year');
      const dates = [...document.querySelectorAll('time')].map(t=>t.dateTime);
      check(dates.every((d,i)=>i===0 || dates[i-1]>=d), 'Date descending order');
      check(new Set([...document.querySelectorAll('.expense-category')].map(e=>e.textContent)).size===4, 'All four categories');
      check(!document.body.textContent.includes('NaN'), 'No NaN');
      return {checks, count:el('expense-list').children.length, stored:localStorage.getItem('personal-expenses-v1')};
    })()`);
    assert.equal(result.count, 5);
    await call('Page.reload');
    await waitReady();
    assert.deepEqual(await evaluate('({count:document.querySelectorAll(".expense").length,total:document.getElementById("month-total").textContent})'), { count:5, total:'19 500 ₸' });
    result.checks.push('Persistence after reload');
    await call('Emulation.setDeviceMetricsOverride', { width:375, height:812, deviceScaleFactor:1, mobile:true });
    const layout = await evaluate(`({width:innerWidth, scroll:document.documentElement.scrollWidth, controls:[...document.querySelectorAll('input,select,textarea,button')].map(e=>e.getBoundingClientRect().height)})`);
    assert.equal(layout.width, 375);
    assert.ok(layout.scroll <= 375, JSON.stringify(layout));
    assert.ok(layout.controls.every(height => height >= 44));
    result.checks.push('375px layout, long comment, controls >=44px');
    await call('Emulation.setDeviceMetricsOverride', { width:1280, height:900, deviceScaleFactor:1, mobile:false });
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    result.checks.push('Desktop layout');
    const shot = await call('Page.captureScreenshot', { format:'png' });
    await fs.writeFile(path.join(os.tmpdir(),'expenses-desktop.png'),Buffer.from(shot.data,'base64'));
    await call('Emulation.setDeviceMetricsOverride', { width:375, height:812, deviceScaleFactor:1, mobile:true });
    const mobileShot = await call('Page.captureScreenshot', {format:'png', captureBeyondViewport:true});
    await fs.writeFile(path.join(os.tmpdir(),'expenses-mobile.png'),Buffer.from(mobileShot.data,'base64'));
    console.log(JSON.stringify({passed:result.checks, screenshots:[path.join(os.tmpdir(),'expenses-desktop.png'),path.join(os.tmpdir(),'expenses-mobile.png')]},null,2));
    await call('Browser.close').catch(()=>{});
  } finally {
    clearTimeout(watchdog);
    socket?.close();
    browser.kill();
    // Only the newly created temporary browser profile is removed.
    if (profile.startsWith(path.join(os.tmpdir(), 'expenses-check-'))) {
      await fs.rm(profile, { recursive:true, force:true, maxRetries:10, retryDelay:200 }).catch(()=>{});
    }
  }
})().catch(error => { console.error(error); process.exitCode=1; });
