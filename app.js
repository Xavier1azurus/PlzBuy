/* Overflow - demo prototype.
   No real payments. State lives in this browser (localStorage) only. */
(() => {
  'use strict';

  const FEE_RATE = 0.10;
  const MIN_GIFT = 100;
  const MAX_GIFT = 10000000000;
  const MAX_DOTS = 240;
  const KEY = 'overflow-demo-v1';

  const $ = (sel, root = document) => root.querySelector(sel);
  const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (n) => (n >= 10000 ? usd0.format(n) : usd2.format(n));
  const cents = (n) => usd2.format(n);
  const round2 = (n) => Math.round(n * 100) / 100;
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The split: 10% fee, the rest divided equally (rounded down to the cent). */
  function split(amount, members) {
    const fee = round2(amount * FEE_RATE);
    const shared = round2(amount - fee);
    const per = members > 0 ? Math.floor((shared * 100) / members) / 100 : 0;
    return { fee, shared, per };
  }

  /* State */
  function seed() {
    const now = Date.now();
    const H = 3600000;
    const rows = [
      [52, 250000, 1218],
      [31, 40000, 1226],
      [19, 1000000, 1231],
      [8, 75000, 1237],
      [2, 120000, 1240]
    ];
    return {
      members: 1240,
      me: null,
      gifts: rows.map(([hours, amount, members], i) => ({
        id: 's' + i,
        ts: now - hours * H,
        giver: 'Anonymous',
        amount,
        members,
        ...split(amount, members)
      }))
    };
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.gifts) && typeof s.members === 'number') return s;
    } catch (e) { /* storage blocked or bad data */ }
    return seed();
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  let state = load();
  let amount = 100000;

  /* Elements */
  const amountInput = $('#amount');
  const giveOpen = $('#give-open');
  const dialog = $('#give-dialog');
  const toastEl = $('#toast');

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function setText(sel, text) { $(sel).textContent = text; }

  /* Calculator */
  function renderCalc() {
    const ok = amount >= MIN_GIFT;
    const { fee, shared, per } = split(amount, state.members);
    setText('#r-fee', ok ? money(fee) : '-');
    setText('#r-shared', ok ? money(shared) : '-');
    setText('#r-members', state.members.toLocaleString('en-US'));
    setText('#r-per', ok ? cents(per) : '-');
    const denom = amount ? usd0.format(amount) : '$0';
    setText('#denom-tl', denom);
    setText('#denom-br', denom);
    setText('#amount-hint', amount > 0 && !ok ? 'The minimum gift is $100.' : '');
    giveOpen.disabled = !ok;
  }

  /* Stats */
  function renderStats() {
    const given = state.gifts.reduce((t, g) => t + g.amount, 0);
    const shared = state.gifts.reduce((t, g) => t + g.shared, 0);
    const fee = state.gifts.reduce((t, g) => t + g.fee, 0);
    setText('#s-members', state.members.toLocaleString('en-US'));
    setText('#s-given', usd0.format(given));
    setText('#s-shared', usd0.format(shared));
    setText('#s-fee', usd0.format(fee));
  }

  /* Fee examples */
  function renderFeeTable() {
    const body = $('#fee-rows');
    body.replaceChildren();
    [10000, 100000, 1000000].forEach((a) => {
      const { fee, shared, per } = split(a, state.members);
      const tr = document.createElement('tr');
      [usd0.format(a), usd0.format(fee), usd0.format(shared), cents(per)].forEach((t) => tr.append(el('td', t)));
      body.append(tr);
    });
  }

  /* Ledger */
  function timeAgo(ts) {
    const mins = Math.floor((Date.now() - ts) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + ' min ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + ' h ago';
    return Math.floor(hrs / 24) + ' d ago';
  }

  function renderLedger() {
    const body = $('#ledger-rows');
    body.replaceChildren();
    const rows = state.gifts.slice().reverse().slice(0, 12);
    if (!rows.length) {
      const tr = document.createElement('tr');
      const td = el('td', 'No gifts yet. Give the first one above.', 'empty');
      td.colSpan = 5;
      tr.append(td);
      body.append(tr);
      return;
    }
    rows.forEach((g) => {
      const tr = document.createElement('tr');
      [timeAgo(g.ts), g.giver, usd0.format(g.amount), money(g.fee), cents(g.per)].forEach((t, i) => {
        const td = el('td', t);
        if (i === 0) td.style.fontFamily = 'var(--sans)';
        if (i === 0) td.style.fontWeight = '400';
        tr.append(td);
      });
      body.append(tr);
    });
  }

  /* Member */
  function renderMember() {
    $('#join-form').hidden = !!state.me;
    $('#member-card').hidden = !state.me;
    if (state.me) {
      setText('#member-name', state.me.name);
      setText('#member-balance', cents(state.me.balance));
    }
  }

  /* Dots */
  function renderDots() {
    const grid = $('#dots');
    const n = Math.max(1, Math.min(MAX_DOTS, state.members));
    grid.replaceChildren();
    for (let i = 0; i < n; i++) {
      grid.append(el('span', undefined, 'dot' + (i === 0 && state.me ? ' you' : '')));
    }
    const each = state.members / n;
    let caption = each > 1.05
      ? 'Each dot stands for about ' + each.toFixed(1) + ' members.'
      : 'Each dot is one member.';
    if (state.me) caption += ' The blue dot is you.';
    setText('#dots-caption', caption);
  }

  function pour() {
    const dots = Array.from($('#dots').children);
    const quick = reduceMotion();
    dots.forEach((d, i) => {
      setTimeout(() => {
        d.classList.add('lit');
        setTimeout(() => d.classList.remove('lit'), quick ? 700 : 1400);
      }, quick ? 0 : i * 5);
    });
  }

  function renderAll() {
    renderCalc();
    renderStats();
    renderFeeTable();
    renderLedger();
    renderMember();
    renderDots();
  }

  /* Toast */
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 5000);
  }

  /* Amount input */
  function setAmount(n) {
    amount = Math.min(n, MAX_GIFT);
    amountInput.value = amount ? amount.toLocaleString('en-US') : '';
    renderCalc();
  }

  amountInput.addEventListener('input', () => {
    const digits = amountInput.value.replace(/\D/g, '').slice(0, 11);
    setAmount(digits ? Number(digits) : 0);
  });

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => setAmount(Number(chip.dataset.amt)));
  });

  /* Give flow */
  giveOpen.addEventListener('click', () => {
    if (amount < MIN_GIFT) return;
    const { fee, shared, per } = split(amount, state.members);
    const rows = $('#give-rows');
    rows.replaceChildren();
    [
      ['Your gift', money(amount)],
      ['Overflow keeps (10%)', money(fee)],
      ['Shared with ' + state.members.toLocaleString('en-US') + ' members', money(shared)],
      ['Each member receives', cents(per)]
    ].forEach(([label, value]) => {
      const row = document.createElement('div');
      row.append(el('dt', label), el('dd', value));
      rows.append(row);
    });
    $('#give-confirm').textContent = 'Give ' + money(amount);
    dialog.showModal();
  });

  $('#give-cancel').addEventListener('click', () => dialog.close());

  $('#give-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (amount < MIN_GIFT) return;
    const giver = $('#giver-name').value.trim() || 'Anonymous';
    const { fee, shared, per } = split(amount, state.members);
    state.gifts.push({
      id: 'g' + Date.now(),
      ts: Date.now(),
      giver,
      amount,
      members: state.members,
      fee,
      shared,
      per
    });
    if (state.me) state.me.balance = round2(state.me.balance + per);
    save();
    dialog.close();
    renderAll();
    $('#circle').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    pour();
    toast('Gift received. ' + money(shared) + ' shared with ' + state.members.toLocaleString('en-US') + ' members.');
  });

  /* Join / leave */
  $('#join-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#join-name').value.trim();
    const email = $('#join-email').value.trim();
    const err = $('#join-error');
    if (!name) { err.textContent = 'Enter your name.'; $('#join-name').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Enter a valid email address.'; $('#join-email').focus(); return; }
    err.textContent = '';
    state.me = { name, email, balance: 0 };
    state.members += 1;
    save();
    renderAll();
    toast('You are in the circle. Your share of the next gift lands on your balance.');
  });

  $('#leave-btn').addEventListener('click', () => {
    state.me = null;
    state.members = Math.max(1, state.members - 1);
    save();
    renderAll();
  });

  /* Reset */
  $('#reset-btn').addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    state = seed();
    renderAll();
    toast('Demo data reset.');
  });

  renderAll();
})();
