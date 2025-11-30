// script.js — unified site script for all pages
document.addEventListener('DOMContentLoaded', () => {

  /* ===== HAMBURGER MENU (for multiple pages) ===== */
  const menus = [
    {btn: 'hambtn', nav: 'mainNav'},
    {btn: 'hambtn2', nav: 'mainNavPlayers'},
    {btn: 'hambtn3', nav: 'mainNavSchedule'},
    {btn: 'hambtn4', nav: 'mainNavGallery'}
  ];
  menus.forEach(menu => {
    const button = document.getElementById(menu.btn);
    const nav = document.getElementById(menu.nav);
    if(button && nav) {
      button.addEventListener('click', () => {
        nav.classList.toggle('active-nav');
      });
    }
  });

  // small utility: safe query
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ===== DARK / LIGHT THEME ===== */
  const themeBtn = $('#themeToggle');
  if(themeBtn){
    // restore pref if previously saved
    const saved = localStorage.getItem('csk_theme');
    if(saved === 'dark') document.body.classList.add('dark');
    themeBtn.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';

    themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('dark');
      const isDark = document.body.classList.contains('dark');
      themeBtn.textContent = isDark ? '☀️' : '🌙';
      localStorage.setItem('csk_theme', isDark ? 'dark' : 'light');
    });
  }

  /* ===== ANIMATED COUNTERS =====
     Animates all elements with .counter and data-target
  */
  const counters = $$('.counter');
  counters.forEach(counter => {
    // simple visibility-aware trigger
    const run = () => {
      const target = +counter.dataset.target || 0;
      const duration = 1200; // total ms
      const frameRate = 30;
      const totalFrames = Math.round(duration / (1000 / frameRate));
      let frame = 0;
      const start = +counter.innerText || 0;
      const diff = target - start;
      const rAFstep = () => {
        frame++;
        const progress = frame / totalFrames;
        const value = Math.round(start + diff * progress);
        counter.innerText = value;
        if(frame < totalFrames) {
          requestAnimationFrame(rAFstep);
        } else {
          counter.innerText = target;
        }
      };
      requestAnimationFrame(rAFstep);
    };

    // If IntersectionObserver available, animate when visible
    if('IntersectionObserver' in window){
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach(en => {
          if(en.isIntersecting){
            run();
            obs.unobserve(en.target);
          }
        });
      }, {threshold: 0.3});
      io.observe(counter);
    } else {
      run(); // fallback
    }
  });

  /* ===== FAN POLL (localStorage) ===== */
  const pollButtons = $$('.poll-btn');
  const pollResult = $('#pollResult');

  let votes = {};
  try {
    votes = JSON.parse(localStorage.getItem('cskVotes')) || {};
  } catch (e) {
    votes = {};
  }

  function updatePollDisplay(){
    if(!pollResult) return;
    const totalVotes = Object.values(votes).reduce((a,b)=>a+b,0);
    // build display; show players in poll buttons order if possible
    const playersSeen = new Set();
    let displayParts = [];

    pollButtons.forEach(btn => {
      const p = btn.dataset.player;
      if(p && !playersSeen.has(p)){
        playersSeen.add(p);
        const count = votes[p] || 0;
        displayParts.push(`${p}: ${count}`);
      }
    });

    // also include any players stored but not in buttons (fallback)
    for(const p in votes){
      if(!playersSeen.has(p)) displayParts.push(`${p}: ${votes[p]}`);
    }

    pollResult.textContent = `Votes: ${displayParts.join(' | ')}  —  Total: ${totalVotes}`;
  }

  if(pollButtons.length > 0 && pollResult){
    pollButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const player = btn.dataset.player;
        if(!player) return;
        votes[player] = (votes[player] || 0) + 1;
        try {
          localStorage.setItem('cskVotes', JSON.stringify(votes));
        } catch (e) { /* ignore storage errors */ }
        updatePollDisplay();
        // little feedback animation
        btn.animate([{transform:'scale(1)'},{transform:'scale(1.06)'},{transform:'scale(1)'}], {duration:180});
      });
    });
    updatePollDisplay();
  }

  /* ===== CAROUSEL (home) ===== */
  const slides = $$('.carousel .slide');
  const nextBtn = $('#next');
  const prevBtn = $('#prev');
  if(slides.length > 0){
    let current = 0;
    const showSlide = (index) => {
      slides.forEach((s,i)=> s.style.display = (i===index ? 'block' : 'none'));
    };
    showSlide(current);

    if(nextBtn) nextBtn.addEventListener('click', ()=> {
      current = (current + 1) % slides.length;
      showSlide(current);
    });
    if(prevBtn) prevBtn.addEventListener('click', ()=> {
      current = (current - 1 + slides.length) % slides.length;
      showSlide(current);
    });

    // autoplay
    let autoplay = setInterval(()=> {
      current = (current + 1) % slides.length;
      showSlide(current);
    }, 5000);

    // pause autoplay on hover for better UX
    const carouselEl = $('#carousel');
    if(carouselEl){
      carouselEl.addEventListener('mouseenter', ()=> clearInterval(autoplay));
      carouselEl.addEventListener('mouseleave', ()=> {
        autoplay = setInterval(()=> {
          current = (current + 1) % slides.length;
          showSlide(current);
        }, 5000);
      });
    }
  }

  /* ===== COUNTDOWN (home) ===== */
  const countdownEl = $('#countdown');
  if(countdownEl){
    // Change this matchDate to your next match datetime (IST)
    const matchDate = new Date('Nov 28, 2025 19:30:00').getTime();

    const x = setInterval(()=> {
      const now = Date.now();
      const distance = matchDate - now;
      if(distance < 0){
        countdownEl.innerText = 'MATCH ON!';
        clearInterval(x);
        return;
      }
      const d = Math.floor(distance / (1000*60*60*24));
      const h = Math.floor((distance % (1000*60*60*24)) / (1000*60*60));
      const m = Math.floor((distance % (1000*60*60)) / (1000*60));
      const s = Math.floor((distance % (1000*60)) / 1000);
      countdownEl.innerText = `${d}d ${h}h ${m}m ${s}s`;
    }, 1000);
  }

  /* ===== PLAYER MODAL (players page) ===== */
  const playerModal = $('#playerModal');
  if(playerModal){
    const modalName = $('#modalName', playerModal);
    const modalRole = $('#modalRole', playerModal);
    const modalBio = $('#modalBio', playerModal);
    const modalAge = $('#modalAge', playerModal);
    const modalMatches = $('#modalMatches', playerModal);
    const modalNotable = $('#modalNotable', playerModal);
    const modalImg = $('#modalImg', playerModal);
    const closeModal = $('#closeModal', playerModal) || $('.modal-close', playerModal);

    const playerBtns = $$('.player-btn');
    playerBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        try {
          const data = JSON.parse(btn.dataset.player);
          if(modalName) modalName.textContent = data.name || '';
          if(modalRole) modalRole.textContent = data.role || '';
          if(modalBio) modalBio.textContent = data.bio || '';
          if(modalAge) modalAge.textContent = data.age || '';
          if(modalMatches) modalMatches.textContent = data.matches || '';
          if(modalNotable) modalNotable.textContent = data.notable || '';
          const img = btn.parentElement.querySelector('img');
          if(modalImg && img) modalImg.src = img.src;
          playerModal.style.display = 'flex';
        } catch(e){
          console.error('Invalid player data JSON', e);
        }
      });
    });

    if(closeModal){
      closeModal.addEventListener('click', ()=> playerModal.style.display = 'none');
    }
    window.addEventListener('click', e => { if(e.target === playerModal) playerModal.style.display = 'none'; });
  }

  /* ===== PLAYER SEARCH (if you add search input with id=playerSearch) ===== */
  const searchInput = $('#playerSearch');
  if(searchInput){
    searchInput.addEventListener('input', () => {
      const filter = searchInput.value.trim().toLowerCase();
      $$('.player-card').forEach(card => {
        const nameEl = card.querySelector('h3');
        const name = nameEl ? nameEl.textContent.toLowerCase() : '';
        card.style.display = name.includes(filter) ? '' : 'none';
      });
    });
  }

  /* ===== GALLERY LIGHTBOX & Hover (gallery page) ===== */
  const galleryImgs = $$('.gimg');
  const lightbox = $('#lightbox');
  const lbImage = $('#lbImage');
  const lbClose = $('#lbClose');

  if(galleryImgs.length > 0){
    galleryImgs.forEach(img => {
      // ensure lazy loading attribute (nice to have)
      if(!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');

      img.style.transition = 'transform 0.25s ease';
      img.addEventListener('mouseover', ()=> img.style.transform = 'scale(1.05)');
      img.addEventListener('mouseout', ()=> img.style.transform = 'scale(1)');

      img.addEventListener('click', () => {
        if(!lightbox || !lbImage) return;
        lbImage.src = img.src;
        lightbox.style.display = 'flex';
        lightbox.setAttribute('aria-hidden', 'false');
      });
    });
    if(lbClose){
      lbClose.addEventListener('click', ()=> {
        if(!lightbox || !lbImage) return;
        lightbox.style.display = 'none';
        lbImage.src = '';
        lightbox.setAttribute('aria-hidden', 'true');
      });
    }
    if(lightbox){
      lightbox.addEventListener('click', e => {
        if(e.target === lightbox){
          lightbox.style.display = 'none';
          if(lbImage) lbImage.src = '';
          lightbox.setAttribute('aria-hidden', 'true');
        }
      });
    }
  }

  /* ===== PAST MATCHES ARCHIVE (index) ===== */
  const matchGrid = $('.match-grid');
  if(matchGrid){
    // sample data — you can edit/add matches or fetch from file later
    const pastMatches = [
      {date:'2025-11-20', opponent: 'RCB', venue: 'Chepauk', result: 'Win', topScorer: 'MS Dhoni', bestBowler: 'Deepak Chahar'},
      {date:'2025-11-15', opponent: 'MI', venue: 'Wankhede', result: 'Loss', topScorer: 'Ruturaj Gaikwad', bestBowler: 'Ravindra Jadeja'},
      {date:'2025-11-10', opponent: 'KKR', venue: 'Chepauk', result: 'Win', topScorer: 'MS Dhoni', bestBowler: 'Shivam Dube'}
    ];

    pastMatches.forEach(match => {
      const card = document.createElement('div');
      card.className = 'past-match-card';
      card.innerHTML = `
        <h4>${match.opponent} — ${match.venue}</h4>
        <p><strong>Date:</strong> ${match.date}</p>
        <p><strong>Result:</strong> ${match.result}</p>
        <p><strong>Top Scorer:</strong> ${match.topScorer}</p>
        <p><strong>Best Bowler:</strong> ${match.bestBowler}</p>
      `;
      matchGrid.appendChild(card);
    });
  }

  /* ===== MOBILE NAV (fallback toggle for pages where nav is styled differently) ===== */
  function toggleMobileNav(id){
    const nav = document.querySelector(id);
    if(!nav) return;
    nav.style.display = nav.style.display === 'flex' ? '' : 'flex';
  }
  menus.forEach(menu => {
    const btn = document.getElementById(menu.btn);
    if(btn) btn.addEventListener('click', ()=> toggleMobileNav(`#${menu.nav}`));
  });

  /* ===== Accessibility small helpers ===== */
  // close modals with Esc
  window.addEventListener('keydown', (e) => {
    if(e.key === 'Escape'){
      // close player modal if open
      const pm = $('#playerModal');
      if(pm && pm.style.display === 'flex') pm.style.display = 'none';
      // close lightbox
      const lb = $('#lightbox');
      if(lb && lb.style.display === 'flex'){
        lb.style.display = 'none';
        const img = $('#lbImage');
        if(img) img.src = '';
      }
    }
  });

}); // DOMContentLoaded end
