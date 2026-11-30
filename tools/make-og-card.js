#!/usr/bin/env node
/*
  홈 링크를 카톡·문자로 보낼 때 뜨는 카드 그림을 만든다.
  결과물 → assets/media/og-card.jpg (1200×630)

      node tools/make-og-card.js

  컬럼 카드(tools/make-column-cards.js)와 달리 자동으로 돌지 않는다.
  홈 카드는 거의 바뀌지 않아서 손으로 돌리고 결과를 커밋한다.

  ── 왜 다시 만들었나 ─────────────────────────────────────────
  전에는 두 원장 사진을 원내 사진 위에 합성한 그림이었다. 세 가지가 문제였다.
    · 벽의 로고가 오른쪽 원장 머리에 가려 「해아림한의」까지만 보였다
    · 정사각으로 잘리면(검색·목록 썸네일) 로고가 통째로 사라졌다
    · 머리 위 여백이 없고 두 얼굴이 정면으로 가까워 압박감이 있었다
  글자로 이름을 적고 얼굴은 동그라미로 작게 넣어 셋 다 없앴다.

  ── 바꿀 값은 아래 CARD 한 곳에 있다 ─────────────────────────
  문구는 홈 히어로(layouts/index.html 의 h1·p)에서 가져왔다.
  홈 문구를 고치면 여기도 고치고 이 스크립트를 다시 돌린다 — 안 그러면
  링크를 보냈을 때와 사이트에 들어왔을 때 다른 말이 나온다.
*/
const CARD = {
  tag:   '잠실새내역 도보 3분',
  // layouts/index.html 의 <h1> — 줄바꿈 자리를 <br> 로 적는다
  title: '몸과 마음의<br>편안함을 위해',
  // layouts/index.html 의 히어로 <p>
  sub:   '증상 너머, 몸과 마음이<br>보내는 신호에 귀 기울입니다',
  // 글자 덩어리와 사진 사이. 더 좁히면 둘이 붙어 보이고,
  // 더 벌리면 양끝으로 갈라져 보인다(52·95·140·양끝을 그려 놓고 골랐다)
  gap:   82,
  face:  195,          // 동그란 사진 지름
  // 글자 크기. 56·64·72·80 을 그려 놓고 72 를 골랐다 — 작은 카드에서
  // 제목이 확실히 읽히면서 사진도 얼굴이 살아 있는 선이다.
  // 더 키우면 사진이 180px 아래로 내려가 얼굴이 약해진다.
  title_px: 72,
  sub_px:   31,
  tag_px:   24,
  logo_px:  44,
  row_gap:  26,        // 태그·제목·부제·로고 사이
  // 왼쪽부터 차례대로. assets/media/authors/card-<slug>.jpg 를 쓴다 —
  // 동그란 칸에 맞춰 미리 정사각으로 잘라 둔 사본이다
  faces: ['card-ryu-seokgyun.jpg', 'card-seok-seonhui.jpg'],
};

const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, 'assets/media/og-card.jpg');
const PORT = 47913;

const html = () => `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Noto+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
 *{margin:0;padding:0;box-sizing:border-box}
 body{font-family:'Plus Jakarta Sans','Noto Sans KR',sans-serif}
 .c{width:1200px;height:630px;overflow:hidden;padding:52px 64px;
    background-image:linear-gradient(150deg,#DCF4F4 0%,#ECF9F9 62%,#FFFFFF 100%);
    display:flex;align-items:center;justify-content:center}
 .in{display:flex;align-items:center;gap:${CARD.gap}px}
 .L{display:flex;flex-direction:column;gap:${CARD.row_gap}px;align-items:flex-start}
 .tag{font-size:${CARD.tag_px}px;font-weight:600;color:#0F7A7E;background:#fff;
      border:1px solid #C0FAE6;border-radius:9999px;letter-spacing:-.5px;
      padding:${Math.round(CARD.tag_px*0.38)}px ${Math.round(CARD.tag_px*0.95)}px}
 h1{font-size:${CARD.title_px}px;line-height:1.24;letter-spacing:-2px;color:#001E2B;font-weight:500;word-break:keep-all}
 .sub{font-size:${CARD.sub_px}px;line-height:1.6;color:#39392F;letter-spacing:-.6px;word-break:keep-all}
 .logo{height:${CARD.logo_px}px;opacity:.9}
 .R{display:flex;gap:18px}
 .face{width:${CARD.face}px;height:${CARD.face}px;border-radius:9999px;object-fit:cover;
       border:5px solid #fff;box-shadow:0 3px 16px rgba(0,30,43,.18);flex:0 0 auto}
</style></head><body><div class="c"><div class="in">
 <div class="L">
   <span class="tag">${CARD.tag}</span>
   <h1>${CARD.title}</h1>
   <div class="sub">${CARD.sub}</div>
   <img class="logo" src="http://127.0.0.1:${PORT}/logo.png" alt="">
 </div>
 <div class="R">${CARD.faces
   .map((f) => `<img class="face" src="http://127.0.0.1:${PORT}/${f}" alt="">`)
   .join('')}</div>
</div></div></body></html>`;

(async () => {
  /* 브라우저가 가져갈 그림을 한 곳에 모아 작은 서버로 넘긴다 */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ogcard-'));
  fs.copyFileSync(path.join(ROOT, 'assets/design-v3/logo.png'), path.join(dir, 'logo.png'));
  for (const f of CARD.faces)
    fs.copyFileSync(path.join(ROOT, 'assets/media/authors', f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, 'card.html'), html());

  const srv = require('http').createServer((req, res) => {
    const p = path.join(dir, decodeURIComponent(req.url.slice(1)));
    if (!p.startsWith(dir) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    const type = p.endsWith('.html') ? 'text/html; charset=utf-8'
               : p.endsWith('.png') ? 'image/png' : 'image/jpeg';
    res.writeHead(200, { 'Content-Type': type });
    res.end(fs.readFileSync(p));
  }).listen(PORT, '127.0.0.1');

  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });
  await page.goto(`http://127.0.0.1:${PORT}/card.html`, { waitUntil: 'networkidle' });

  /* 글꼴을 못 받으면 대체 글꼴로 그려져 글자 폭이 달라진다.
     check() 는 load() 를 먼저 하지 않으면 늘 false 다 — 한 번 당했다. */
  /* 크기는 인자로 넘긴다 — evaluate 안은 브라우저라 CARD 를 볼 수 없다 */
  await page.evaluate(async (px) => {
    await Promise.all([
      document.fonts.load(`500 ${px.title}px "Noto Sans KR"`),
      document.fonts.load(`600 ${px.tag}px "Noto Sans KR"`),
      document.fonts.load(`400 ${px.sub}px "Noto Sans KR"`),
    ]);
    await document.fonts.ready;
  }, { title: CARD.title_px, tag: CARD.tag_px, sub: CARD.sub_px });
  if (!await page.evaluate((px) => document.fonts.check(`500 ${px}px "Noto Sans KR"`), CARD.title_px)) {
    await browser.close(); srv.close();
    throw new Error('Noto Sans KR 을 받지 못했습니다 — 대체 글꼴로 그려지므로 저장하지 않습니다');
  }

  /* 1200×630 그대로 저장한다. baseof.html 이 크기를 바꾸지 않고
     형식만 webp 로 바꾸며, og:image:width·height 가 1200·630 으로 적혀 있다. */
  const el = await page.$('.c');
  const box = await el.boundingBox();
  if (Math.round(box.width) !== 1200 || Math.round(box.height) !== 630) {
    await browser.close(); srv.close();
    throw new Error(`크기가 ${Math.round(box.width)}×${Math.round(box.height)} 입니다 — 1200×630 이어야 합니다`);
  }
  await el.screenshot({ path: DEST, type: 'jpeg', quality: 92 });

  await browser.close();
  srv.close();
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`만들었습니다: ${path.relative(ROOT, DEST)} (1200×630, ${Math.round(fs.statSync(DEST).size / 1024)}KB)`);
})();
