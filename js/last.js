/* ===== Last (我們約會吧) – IIFE ===== */
(function () {
  'use strict';

  var panel = document.getElementById('panel-last');
  var groups = [
    { title: '男生角色', names: ['顾星辰', '江叙白', '秋亦帆', '林泽宇'] },
    { title: '女生角色', names: ['苏晚晴', '夏知柚', '许星眠', '温以宁'] }
  ];
  var rounds = ['第一次', '第二次', '第三次'];

  var state = {
    names: groups.map(function (g) { return g.names.slice(); }),
    choices: groups.map(function () { return Array.from({ length: 4 }, function () { return ['', '', '']; }); })
  };

  try {
    var saved = JSON.parse(localStorage.getItem('ls-last-data') || 'null');
    if (saved && saved.names && saved.names.length === 2 && saved.names.every(function (l) { return l.length === 4; })) state.names = saved.names;
    if (saved && saved.choices && saved.choices.length === 2 && saved.choices.every(function (l) { return l.length === 4; })) state.choices = saved.choices;
  } catch (e) {}

  panel.innerHTML = '<div class="last-app"><div class="screen">' +
    '<section class="sheet" id="last-sheet"><div class="sheet-content">' +
    '<header class="title-wrap"><h1 class="main-title">我们约会吧</h1>' +
    '<div class="subtitle">心动选择记录</div></header>' +
    '<section class="group" aria-labelledby="last-boys-title">' +
    '<h2 class="group-title" id="last-boys-title">男生角色</h2>' +
    '<div class="table" id="last-table-0"></div></section>' +
    '<section class="group" aria-labelledby="last-girls-title">' +
    '<h2 class="group-title" id="last-girls-title">女生角色</h2>' +
    '<div class="table" id="last-table-1"></div></section>' +
    '</div></section>' +
    '<nav class="actions">' +
    '<button class="action primary" id="last-export" type="button">导出完整图片</button>' +
    '<button class="action" id="last-clear" type="button">清空内容</button>' +
    '</nav>' +
    '<div class="toast" id="last-toast" role="status"></div>' +
    '</div></div>';

  function escapeHtml(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c];
    });
  }

  function buildTables() {
    groups.forEach(function (group, gi) {
      var table = panel.querySelector('#last-table-' + gi);
      table.innerHTML = '';

      // Header row
      var headerDiv = document.createElement('div');
      headerDiv.className = 'row';
      ['姓名'].concat(rounds).forEach(function (label) {
        var cell = document.createElement('div');
        cell.className = 'cell head';
        cell.textContent = label;
        headerDiv.appendChild(cell);
      });
      table.appendChild(headerDiv);

      // Data rows
      state.names[gi].forEach(function (name, ri) {
        var rowDiv = document.createElement('div');
        rowDiv.className = 'row';

        var nameCell = document.createElement('div');
        nameCell.className = 'cell name';
        var nameInput = document.createElement('input');
        nameInput.className = 'name-input';
        nameInput.dataset.group = gi;
        nameInput.dataset.row = ri;
        nameInput.value = name;
        nameInput.setAttribute('aria-label', '姓名');
        nameCell.appendChild(nameInput);
        rowDiv.appendChild(nameCell);

        rounds.forEach(function (_, roundIdx) {
          var cell = document.createElement('div');
          cell.className = 'cell';
          var input = document.createElement('textarea');
          input.className = 'entry';
          input.dataset.group = gi;
          input.dataset.row = ri;
          input.dataset.round = roundIdx;
          input.maxLength = 50;
          input.placeholder = '点击填写';
          input.setAttribute('aria-label', name + rounds[roundIdx] + '的选择');
          input.value = state.choices[gi][ri][roundIdx] || '';
          cell.appendChild(input);
          rowDiv.appendChild(cell);
        });

        table.appendChild(rowDiv);
      });
    });
  }

  function saveState() {
    try { localStorage.setItem('ls-last-data', JSON.stringify(state)); } catch (e) {}
  }

  // Event delegation for inputs
  panel.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('entry')) {
      var gi = +t.dataset.group, ri = +t.dataset.row, round = +t.dataset.round;
      state.choices[gi][ri][round] = t.value;
      saveState();
    }
    if (t.classList.contains('name-input')) {
      var gi2 = +t.dataset.group, ri2 = +t.dataset.row;
      state.names[gi2][ri2] = t.value;
      saveState();
    }
  });

  panel.querySelector('#last-clear').addEventListener('click', function () {
    if (!confirm('确定要清空所有填写内容吗？')) return;
    state.choices = groups.map(function () { return Array.from({ length: 4 }, function () { return ['', '', '']; }); });
    saveState();
    buildTables();
    showToast('内容已清空');
  });

  var toastTimer;
  function showToast(msg) {
    var toast = panel.querySelector('#last-toast');
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  buildTables();

  var bgImg = new Image();
  bgImg.src = 'img/last-bg.png';

  panel.querySelector('#last-export').addEventListener('click', exportPoster);

  function exportPoster() {
    var btn = panel.querySelector('#last-export');
    btn.disabled = true; btn.textContent = '正在导出…';

    var doExport = function () {
      try {
        var canvas = document.createElement('canvas');
        canvas.width = 941; canvas.height = 1670;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(bgImg, 0, 0, 941, 1670);

        // Title
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(170,82,121,.22)'; ctx.shadowBlur = 13; ctx.shadowOffsetY = 4;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.78)';
        ctx.font = '700 67px "Microsoft YaHei","SimHei","Noto Sans SC",sans-serif';
        ctx.strokeText('我们约会吧', 470.5, 145);
        ctx.fillStyle = '#82445f';
        ctx.fillText('我们约会吧', 470.5, 145);
        ctx.shadowColor = 'transparent';
        ctx.font = '400 20px "Microsoft YaHei","Noto Sans SC",sans-serif';
        ctx.fillStyle = 'rgba(126,65,91,.82)';
        ctx.fillText('——  心 动 选 择 记 录  ——', 470.5, 195);
        ctx.restore();

        drawGroup(ctx, groups[0], 0, 230);
        drawGroup(ctx, groups[1], 1, 865);

        canvas.toBlob(function (blob) {
          if (!blob) { showToast('导出失败'); reset(); return; }
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = '我们约会吧.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
          showToast('图片已导出');
          reset();
        }, 'image/png');
      } catch (err) { console.error(err); showToast('导出失败，请稍后重试'); reset(); }
    };

    if (bgImg.complete && bgImg.naturalWidth > 0) {
      doExport();
    } else {
      bgImg.onload = doExport;
      bgImg.onerror = function () { showToast('导出失败'); reset(); };
    }

    function reset() { btn.disabled = false; btn.textContent = '导出完整图片'; }
  }

  function drawGroup(ctx, group, gi, top) {
    var x = 62, w = 817, h = 610;
    var titleH = 62, headerH = 45;
    var rowH = (h - titleH - headerH) / 4;
    var nameW = w * .23;
    var ansW = (w - nameW) / 3;

    ctx.save();
    ctx.shadowColor = 'rgba(153, 66, 105, .15)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    roundedRect(ctx, x, top, w, h, 24);
    ctx.fillStyle = 'rgba(255,249,252,.72)'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(187,93,136,.62)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.clip();

    var tGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    tGrad.addColorStop(0, 'rgba(255,214,232,.84)'); tGrad.addColorStop(.5, 'rgba(255,247,251,.9)'); tGrad.addColorStop(1, 'rgba(255,214,232,.84)');
    ctx.fillStyle = tGrad; ctx.fillRect(x, top, w, titleH);
    ctx.fillStyle = 'rgba(255,231,241,.68)'; ctx.fillRect(x, top + titleH, w, headerH);
    ctx.fillStyle = 'rgba(255,239,245,.54)'; ctx.fillRect(x, top + titleH + headerH, nameW, h - titleH - headerH);

    ctx.strokeStyle = 'rgba(187,93,136,.58)'; ctx.lineWidth = 1.5;
    var hLines = [top + titleH, top + titleH + headerH];
    for (var i = 1; i <= 3; i++) hLines.push(top + titleH + headerH + rowH * i);
    hLines.forEach(function (y) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke(); });
    [x + nameW, x + nameW + ansW, x + nameW + ansW * 2].forEach(function (lx) {
      ctx.beginPath(); ctx.moveTo(lx, top + titleH); ctx.lineTo(lx, top + h); ctx.stroke();
    });

    drawCenteredText(ctx, group.title, x, top, w, titleH, { size: 29, weight: 500, color: '#974f70', lineHeight: 34, maxLines: 1 });
    ['姓名'].concat(rounds).forEach(function (label, idx) {
      var cellX = idx === 0 ? x : x + nameW + ansW * (idx - 1);
      var cellW = idx === 0 ? nameW : ansW;
      drawCenteredText(ctx, label, cellX, top + titleH, cellW, headerH, { size: 20, weight: 500, color: '#96617a', lineHeight: 24, maxLines: 1 });
    });

    state.names[gi].forEach(function (name, ri) {
      var rowY = top + titleH + headerH + rowH * ri;
      drawCenteredText(ctx, name, x, rowY, nameW, rowH, { size: 23, weight: 500, color: '#854e67', lineHeight: 29, maxLines: 2 });
      rounds.forEach(function (_, roundIdx) {
        drawCenteredText(ctx, state.choices[gi][ri][roundIdx] || '', x + nameW + ansW * roundIdx, rowY, ansW, rowH, { size: 21, weight: 400, color: '#72485c', lineHeight: 27, maxLines: 4 });
      });
    });
    ctx.restore();
  }

  function drawCenteredText(ctx, text, x, y, w, h, opts) {
    var size = opts.size || 24, weight = opts.weight || 400, color = opts.color || '#72485c';
    var lh = opts.lineHeight || Math.round(size * 1.35), maxLines = opts.maxLines || 4;
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px "Microsoft YaHei","Noto Sans SC","PingFang SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var normalized = String(text || '').replace(/\r/g, '');
    if (!normalized) { ctx.restore(); return; }
    var lines = [];
    normalized.split('\n').forEach(function (para) {
      if (!para) { lines.push(''); return; }
      var current = '';
      for (var i = 0; i < para.length; i++) {
        var test = current + para[i];
        if (ctx.measureText(test).width <= w - 18 || !current) current = test;
        else { lines.push(current); current = para[i]; }
      }
      if (current) lines.push(current);
    });
    if (lines.length > maxLines) {
      lines.length = maxLines;
      var last = lines[maxLines - 1];
      while (ctx.measureText(last + '…').width > w - 18 && last) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    var totalH = (lines.length - 1) * lh;
    lines.forEach(function (line, idx) { ctx.fillText(line, x + w / 2, y + h / 2 - totalH / 2 + idx * lh); });
    ctx.restore();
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
