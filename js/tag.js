/* ===== Tag (詞條摘錄) – IIFE ===== */
(function () {
  'use strict';

  var panel = document.getElementById('panel-tag');
  var groups = [
    { key: 'boys', title: '男生詞條摘錄', names: ['顧星辰', '江敘白', '秋亦帆', '林澤宇'] },
    { key: 'girls', title: '女生詞條摘錄', names: ['蘇晚晴', '夏知柚', '許星眠', '溫以寧'] }
  ];

  var state = {
    names: groups.map(function (g) { return g.names.slice(); }),
    entries: groups.map(function () { return Array.from({ length: 4 }, function () { return { personal: '', ideal: '' }; }); })
  };

  // Load saved state
  try {
    var saved = JSON.parse(localStorage.getItem('ls-tag-data') || 'null');
    if (saved && saved.entries && saved.entries.length === 2) state.entries = saved.entries;
    if (saved && saved.names && saved.names.length === 2) state.names = saved.names;
  } catch (e) { console.warn('Tag load error', e); }

  // Render app shell
  panel.innerHTML = '<div class="tag-app"><div class="screen">' +
    '<section class="sheet" id="tag-sheet"><div class="sheet-content" id="tag-sheetContent"></div></section>' +
    '<nav class="actions">' +
    '<button class="action" id="tag-shuffle" type="button">打乱姓名</button>' +
    '<button class="action primary" id="tag-export" type="button">导出完整表格</button>' +
    '<button class="action" id="tag-exportPersonal" type="button">导出个人标签表格</button>' +
    '<button class="action" id="tag-exportIdeal" type="button">导出理想型表格</button>' +
    '</nav>' +
    '<div class="toast" id="tag-toast" role="status"></div>' +
    '</div></div>';

  var sheetContent = panel.querySelector('#tag-sheetContent');

  function escapeHtml(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c];
    });
  }

  function renderTables() {
    sheetContent.innerHTML = groups.map(function (group, gi) {
      return '<section class="group" data-group="' + gi + '">' +
        '<h2 class="group-title">' + group.title + '</h2>' +
        '<div class="table">' +
        '<div class="row"><div class="cell head">姓名</div><div class="cell head">个人标签</div><div class="cell head">理想型标签</div></div>' +
        state.names[gi].map(function (name, ri) {
          return '<div class="row">' +
            '<div class="cell name"><input class="name-input" data-group="' + gi + '" data-row="' + ri + '" value="' + escapeHtml(name) + '" aria-label="姓名"></div>' +
            '<div class="cell"><textarea class="entry" data-group="' + gi + '" data-row="' + ri + '" data-field="personal" maxlength="140" placeholder="点击填写">' + escapeHtml(state.entries[gi][ri].personal) + '</textarea></div>' +
            '<div class="cell"><textarea class="entry" data-group="' + gi + '" data-row="' + ri + '" data-field="ideal" maxlength="140" placeholder="点击填写">' + escapeHtml(state.entries[gi][ri].ideal) + '</textarea></div>' +
            '</div>';
        }).join('') +
        '</div></section>';
    }).join('');
  }

  function saveState() {
    try { localStorage.setItem('ls-tag-data', JSON.stringify(state)); } catch (e) {}
  }

  // Handle entry input
  sheetContent.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('entry')) {
      var gi = +t.dataset.group, ri = +t.dataset.row;
      state.entries[gi][ri][t.dataset.field] = t.value;
      saveState();
    }
    if (t.classList.contains('name-input')) {
      var gi2 = +t.dataset.group, ri2 = +t.dataset.row;
      state.names[gi2][ri2] = t.value;
      saveState();
    }
  });

  // Shuffle
  panel.querySelector('#tag-shuffle').addEventListener('click', function () {
    panel.querySelectorAll('.name').forEach(function (n) { n.classList.add('shuffling'); });
    setTimeout(function () {
      state.names = state.names.map(function (names) { return shuffleToNewOrder(names); });
      saveState();
      renderTables();
      showToast('姓名顺序已打乱');
    }, 140);
  });

  function shuffleToNewOrder(names) {
    var original = names.join('|');
    var next = names.slice();
    for (var a = 0; a < 8 && next.join('|') === original; a++) {
      for (var i = next.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = next[i]; next[i] = next[j]; next[j] = tmp;
      }
    }
    if (next.join('|') === original) { var t = next[0]; next[0] = next[1]; next[1] = t; }
    return next;
  }

  var toastTimer;
  function showToast(msg) {
    var toast = panel.querySelector('#tag-toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  renderTables();

  // Background image for export
  var bgImg = new Image();
  bgImg.src = 'img/tag-bg.png';
  var bgReady = new Promise(function (res, rej) { bgImg.onload = res; bgImg.onerror = rej; });

  panel.querySelector('#tag-export').addEventListener('click', function () { exportSheet('all'); });
  panel.querySelector('#tag-exportPersonal').addEventListener('click', function () { exportSheet('personal'); });
  panel.querySelector('#tag-exportIdeal').addEventListener('click', function () { exportSheet('ideal'); });

  function exportSheet(mode) {
    var btns = panel.querySelectorAll('.action');
    btns.forEach(function (b) { b.disabled = true; });
    showToast('正在生成图片…');

    Promise.all([bgReady, document.fonts ? document.fonts.ready : Promise.resolve()]).then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = 941; canvas.height = 1671;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(bgImg, 0, 0, 941, 1671);
      drawExportContent(ctx, mode);

      canvas.toBlob(function (blob) {
        if (!blob) { showToast('导出失败'); resetBtns(); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        var titles = { all: '完整词条摘录', personal: '个人标签表格', ideal: '理想型表格' };
        a.download = titles[mode] + '-' + new Date().toISOString().slice(0, 10) + '.png';
        a.href = url;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        showToast(titles[mode] + '已导出');
        resetBtns();
      }, 'image/png', 1);
    }).catch(function () { showToast('导出失败'); resetBtns(); });

    function resetBtns() { btns.forEach(function (b) { b.disabled = false; }); }
  }

  function drawExportContent(ctx, mode) {
    var x = 70, y = 197, w = 801, th = 1330, gap = 35;
    var gh = (th - gap) / 2;
    groups.forEach(function (group, gi) {
      drawGroup(ctx, {
        x: x, y: y + gi * (gh + gap), width: w, height: gh,
        title: mode === 'all' ? group.title : (gi === 0 ? '男生' : '女生') + (mode === 'personal' ? '个人标签' : '理想型标签'),
        names: state.names[gi], entries: state.entries[gi], mode: mode
      });
    });
  }

  function drawGroup(ctx, o) {
    var x = o.x, y = o.y, w = o.width, h = o.height, title = o.title, names = o.names, entries = o.entries, mode = o.mode;
    var r = 31, titleH = 84, tableH = h - titleH;
    var headerH = tableH * .52 / 4.52;
    var rowH = (tableH - headerH) / 4;
    var cols = mode === 'all' ? [w * .20, w * .40, w * .40] : [w];
    var line = 'rgba(123, 105, 177, .42)';

    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,.48)';
    ctx.fill();
    ctx.clip();

    var grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, 'rgba(231,224,255,.72)');
    grad.addColorStop(1, 'rgba(255,247,252,.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, titleH);

    ctx.fillStyle = '#65568f';
    ctx.font = '500 37px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + w / 2, y + titleH / 2 + 1);

    var tableY = y + titleH;
    ctx.fillStyle = 'rgba(255,255,255,.24)';
    ctx.fillRect(x, tableY, w, headerH);
    if (mode === 'all') {
      ctx.fillStyle = 'rgba(244,240,255,.26)';
      ctx.fillRect(x, tableY + headerH, cols[0], tableH - headerH);
    }

    ctx.strokeStyle = line; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, tableY); ctx.lineTo(x + w, tableY);
    ctx.moveTo(x, tableY + headerH); ctx.lineTo(x + w, tableY + headerH);
    for (var row = 1; row <= 3; row++) { var ry = tableY + headerH + row * rowH; ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); }
    var cx = x;
    for (var c = 0; c < cols.length - 1; c++) { cx += cols[c]; ctx.moveTo(cx, tableY); ctx.lineTo(cx, y + h); }
    ctx.stroke();

    var centers = cols.map(function (col, i) { return x + cols.slice(0, i).reduce(function (s, v) { return s + v; }, 0) + col / 2; });
    ctx.fillStyle = '#7a7395';
    ctx.font = '400 23px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    var headers = mode === 'all' ? ['姓名', '个人标签', '理想型标签'] : [mode === 'personal' ? '个人标签' : '理想型标签'];
    headers.forEach(function (label, i) { ctx.fillText(label, centers[i], tableY + headerH / 2); });

    for (var row2 = 0; row2 < 4; row2++) {
      var ry2 = tableY + headerH + row2 * rowH;
      if (mode === 'all') {
        ctx.fillStyle = '#5e537f';
        ctx.font = '500 25px "Microsoft JhengHei","Noto Sans SC",sans-serif';
        ctx.fillText(names[row2], centers[0], ry2 + rowH / 2);
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#4f4969';
      ctx.font = '400 22px "Microsoft JhengHei","Noto Sans SC",sans-serif';
      if (mode === 'all') {
        drawWrappedText(ctx, entries[row2] ? entries[row2].personal || '' : '', x + cols[0] + 14, ry2 + 12, cols[1] - 28, rowH - 24, 31);
        drawWrappedText(ctx, entries[row2] ? entries[row2].ideal || '' : '', x + cols[0] + cols[1] + 14, ry2 + 12, cols[2] - 28, rowH - 24, 31);
      } else {
        drawWrappedText(ctx, entries[row2] ? entries[row2][mode] || '' : '', x + 16, ry2 + 12, w - 32, rowH - 24, 31);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    }
    ctx.restore();
    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = line; ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawWrappedText(ctx, text, x, y, maxW, maxH, lh) {
    if (!text || !text.trim()) return;
    var lines = [];
    String(text).split('\n').forEach(function (para, pi, arr) {
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var test = line + para[i];
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = para[i]; }
        else { line = test; }
      }
      lines.push(line);
      if (pi < arr.length - 1 && para === '') lines.push('');
    });
    var maxLines = Math.max(1, Math.floor(maxH / lh));
    var visible = lines.slice(0, maxLines);
    if (lines.length > maxLines) {
      var last = visible[maxLines - 1];
      while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      visible[maxLines - 1] = last + '…';
    }
    visible.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
  }

  function roundedRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
})();
