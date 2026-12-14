// =========================================================
//  Margiela, re-cut — 화이트 아틀리에
//  하나의 동작만: 흰 천이 걷히고(작업물 공개), 다시 덮인다(탈락).
// =========================================================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

gsap.registerPlugin(ScrollTrigger);

// ---------- 0. 자료가 없으면 이미지 자리를 비우고 경로 안내를 보여줌 ----------
$$('img:not(.zoom__img)').forEach((img) => {
  const drop = () => img.remove();
  if (img.complete && !img.naturalWidth) drop();
  else img.addEventListener('error', drop);
});

// ---------- 공통: 천 한 장이 들리는 하나의 동작 ----------
// 지수형 ease-out으로 들리고, 들리는 동안 작업물 위에 드리운 그림자가 커졌다가 흐려진다.
const SHADOW_REST = '0px 0px 0px rgba(0,0,0,0)';
const SHADOW_LIFT = '0px 34px 46px -12px rgba(0,0,0,0.26)';
function liftTimeline(cloth, toY) {
  return gsap.timeline()
    .to(cloth, { yPercent: toY, ease: 'expo.out', duration: 1 }, 0)
    .to(cloth, { boxShadow: SHADOW_LIFT, ease: 'power2.out', duration: 0.35 }, 0)
    .to(cloth, { boxShadow: SHADOW_REST, ease: 'power2.in', duration: 0.65 }, 0.35);
}

// ---------- 1. 첫 화면: 큰 제목이 스크롤에 따라 글자 단위로 흩어짐 ----------
// 글자를 하나씩 감싸고, 정해진 난수로 방향·거리·회전을 줘서 매번 같은 모양으로 흩어지게 한다.
const chars = [];
$$('.hero__line').forEach((line) => {
  const text = line.textContent;
  line.textContent = '';
  [...text].forEach((ch) => {
    const s = document.createElement('span');
    s.className = 'hero__char';
    s.textContent = ch === ' ' ? '\u00a0' : ch;
    line.appendChild(s);
    chars.push(s);
  });
});
let seed = 19;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

if (!reduced) {
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.8 },
  });
  chars.forEach((c, i) => {
    const angle = rand() * Math.PI * 2;
    const dist = 0.7 + rand() * 0.6;                       // 화면 크기 대비 비행 거리
    tl.to(c, {
      x: () => Math.cos(angle) * innerWidth * dist,
      y: () => Math.sin(angle) * innerHeight * dist - innerHeight * 0.25,
      rotation: (rand() - 0.5) * 140,
      scale: 0.6 + rand() * 0.9,
      ease: 'power2.in', duration: 0.8,
    }, rand() * 0.2)
      .to(c, { opacity: 0, ease: 'power1.in', duration: 0.3 }, 0.7);
  });
  tl.to(['.hero__intro', '.hero__year', '.hero__meta'], { opacity: 0, ease: 'none', duration: 0.3 }, 0);
}

// ---------- 2. 작업물 위의 흰 천: 화면에 들어오며 걷힘 ----------
if (!reduced) {
  $$('.veil').forEach((veil) => {
    const tl = liftTimeline($('.cloth', veil), -130);
    ScrollTrigger.create({ trigger: veil, start: 'top 85%', end: 'top 20%', scrub: 0.6, animation: tl });
  });
}

// ---------- 3. 스케치: 가로로 지나간 뒤 한 화면에 모이고, 탈락한 3장은 다시 덮임 ----------
const sketches = $('.sketches');
const track = $('.sketches__track');
const note = $('.js-sketch-note');
const noteText = { before: note.textContent, after: '그중 세 장을 골라 CLO 3D로 지었습니다.' };
const dist = () => Math.max(0, track.scrollWidth - innerWidth);
// 휴대폰에서는 6장을 모으면 너무 작아지므로 마지막 위치를 유지
const narrow = () => innerWidth < 760;
const fitScale = () => (narrow() ? 1 : Math.min(1, (innerWidth * 0.92) / track.scrollWidth));
const fitX = () => (narrow() ? -dist() : (innerWidth - track.scrollWidth * fitScale()) / 2);
const dropped = $$('.sketch:not([data-look]) .sketch__sheet');
gsap.set('.sketch__sheet', { y: 0, yPercent: -130 });

const sketchTl = gsap.timeline({
  scrollTrigger: {
    trigger: sketches, pin: true, start: 'top top',
    end: () => `+=${dist() + innerHeight * 1.6}`,
    scrub: reduced ? true : 0.6, invalidateOnRefresh: true, // 동작 줄이기: 관성 없이 스크롤에만 맞춤
    onUpdate: (self) => {
      const picked = self.progress > 0.74;
      if (picked === sketches.classList.contains('is-picked')) return;
      sketches.classList.toggle('is-picked', picked);
      note.textContent = picked ? noteText.after : noteText.before;
    },
  },
});
sketchTl
  .to(track, { x: () => -dist(), ease: 'none', duration: 1 })
  .to(track, { x: fitX, scale: fitScale, ease: 'power2.inOut', duration: 0.45 })
  .to(dropped, { yPercent: 0, ease: 'expo.out', duration: reduced ? 0.01 : 0.4, stagger: reduced ? 0 : 0.06 })
  .to({}, { duration: 0.25 });

// ---------- 4. 상단 내비: 현재 위치 ----------
const navLinks = $$('[data-nav]');
$$('[data-section]').forEach((sec) => {
  ScrollTrigger.create({
    trigger: sec, start: 'top 50%',
    // 고정 구간은 고정이 풀리는 지점까지를 범위로
    end: sec === sketches ? () => sketchTl.scrollTrigger.end + innerHeight * 0.5 : 'bottom 50%',
    onToggle: ({ isActive }) => {
      if (!isActive) return;
      navLinks.forEach((a) => {
        const on = a.dataset.nav === sec.dataset.section;
        a.classList.toggle('is-active', on);
        on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
      });
    },
  });
});

// ---------- 5. 3D 뷰어 ----------
const tip = $('.drag-tip');
$$('model-viewer').forEach((mv) => {
  const box = mv.closest('.viewer');
  mv.addEventListener('load', () => { box.classList.add('is-loaded'); ScrollTrigger.refresh(); });
});
$$('.viewer').forEach((viewer) => {
  viewer.addEventListener('pointerenter', () => tip.classList.add('is-on'));
  viewer.addEventListener('pointerleave', () => tip.classList.remove('is-on'));
  viewer.addEventListener('pointerdown', () => tip.classList.remove('is-on'));
  viewer.addEventListener('pointermove', (e) => {
    tip.style.transform = `translate(${e.clientX + 18}px, ${e.clientY + 18}px)`;
  });
});

// ---------- 6. 내비 링크: 부드럽게 이동 (CSS smooth는 ScrollTrigger 계산을 깨뜨림) ----------
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
});

// 위에서 아래 순서로 계산되게 정렬 (고정 구간 아래 트리거가 고정 길이를 반영하도록)
ScrollTrigger.sort();
addEventListener('load', () => ScrollTrigger.refresh());
document.fonts?.ready.then(() => ScrollTrigger.refresh());

/* 사진 크게 보기: 룩 사진을 누르면 화면 가득 보여 줍니다 */
(() => {
  const dlg = document.querySelector('.zoom');
  if (!dlg) return;
  const big = dlg.querySelector('.zoom__img');
  const cap = dlg.querySelector('.zoom__cap');
  let opener = null;
  const open = (fig) => {
    const img = fig.querySelector('img');
    if (!img) return;
    big.src = img.src; big.alt = img.alt; cap.textContent = img.alt;
    opener = fig; dlg.showModal();
  };
  dlg.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => { big.removeAttribute('src'); opener && opener.focus(); });
  const ready = (fig) => {
    fig.classList.add('is-zoomable');
    fig.tabIndex = 0; fig.setAttribute('role', 'button');
    fig.setAttribute('aria-label', fig.querySelector('img').alt + ' 크게 보기');
    fig.addEventListener('click', () => open(fig));
    fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(fig); } });
  };
  document.querySelectorAll('.look__views figure').forEach((fig) => {
    const img = fig.querySelector('img');
    if (!img) return;
    if (img.complete && img.naturalWidth) ready(fig);
    else img.addEventListener('load', () => ready(fig), { once: true });
  });
})();
