/* ===== Travel (一起旅行吧) – IIFE ===== */
(function () {
  'use strict';

  var panel = document.getElementById('panel-travel');
  var groups = [
    { role: '男生角色', names: ['顾星辰', '江叙白', '秋亦帆', '林泽宇'] },
    { role: '女生角色', names: ['苏晚晴', '夏知柚', '许星眠', '温以宁'] }
  ];

  var state = {
    names: groups.map(function (g) { return g.names.slice(); }),
    plans: groups.map(function () { return Array(4).fill(''); })
  };

  try {
    var saved = JSON.parse(localStorage.getItem('ls-travel-data') || 'null');
    if (saved && saved.names && saved.names.length === 2 && saved.names.every(function (l) { return l.length === 4; })) state.names = saved.names;
    if (saved && saved.plans && saved.plans.length === 2 && saved.plans.every(function (l) { return l.length === 4; })) state.plans = saved.plans;
  } catch (e) {}

  panel.innerHTML = '<div class="travel-app"><div class="screen">' +
    '<section class="sheet"><div class="sheet-content">' +
    '<h1 class="main-title">一起旅行吧</h1>' +
    '<div id="travel-tables" style="display:contents"></div>' +
    '</div></section>' +
    '<nav class="actions">' +
    '<button class="action" id="travel-shuffle" type="button">打乱姓名</button>' +
    '<button class="action primary" id="travel-export" type="button">导出完整图片</button>' +
    '<button class="action" id="travel-exportHidden" type="button">隐藏姓名后导出</button>' +
    '<button class="action" id="travel-clear" type="button">清空填写内容</button>' +
    '</nav>' +
    '<div class="toast" id="travel-toast" role="status"></div>' +
    '</div></div>';

  var tables = panel.querySelector('#travel-tables');

  function escapeHtml(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c];
    });
  }

  function renderTables() {
    tables.innerHTML = groups.map(function (group, gi) {
      return '<section class="group" data-group="' + gi + '">' +
        '<header class="group-heading"><span class="role-tag">' + group.role + '</span>' +
        '<h2 class="group-title">旅行计划</h2></header>' +
        '<div class="table">' +
        '<div class="row"><div class="cell head">姓名</div><div class="cell head">填写内容</div></div>' +
        state.names[gi].map(function (name, ri) {
          return '<div class="row">' +
            '<div class="cell name"><input class="name-input" data-group="' + gi + '" data-row="' + ri + '" value="' + escapeHtml(name) + '"></div>' +
            '<div class="cell"><textarea class="entry" data-group="' + gi + '" data-row="' + ri + '" maxlength="120" placeholder="点击填写旅行计划">' + escapeHtml(state.plans[gi][ri]) + '</textarea></div>' +
            '</div>';
        }).join('') +
        '</div></section>';
    }).join('');
  }

  function saveState() {
    try { localStorage.setItem('ls-travel-data', JSON.stringify(state)); } catch (e) {}
  }

  tables.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('entry')) {
      state.plans[+t.dataset.group][+t.dataset.row] = t.value;
      saveState();
    }
    if (t.classList.contains('name-input')) {
      state.names[+t.dataset.group][+t.dataset.row] = t.value;
      saveState();
    }
  });

  panel.querySelector('#travel-shuffle').addEventListener('click', function () {
    panel.querySelectorAll('.name').forEach(function (n) { n.classList.add('shuffling'); });
    setTimeout(function () {
      state.names = state.names.map(function (names) { return shuffleToNewOrder(names); });
      saveState(); renderTables();
      showToast('姓名顺序已打乱');
    }, 140);
  });

  function shuffleToNewOrder(names) {
    var next = names.slice(), original = names.join('|');
    for (var a = 0; a < 8 && next.join('|') === original; a++) {
      for (var i = next.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = next[i]; next[i] = next[j]; next[j] = t;
      }
    }
    if (next.join('|') === original) { var t2 = next[0]; next[0] = next[1]; next[1] = t2; }
    return next;
  }

  panel.querySelector('#travel-clear').addEventListener('click', function () {
    if (!confirm('确定要清空全部旅行计划吗？')) return;
    state.plans = groups.map(function () { return Array(4).fill(''); });
    saveState(); renderTables();
    showToast('填写内容已清空');
  });

  var toastTimer;
  function showToast(msg) {
    var toast = panel.querySelector('#travel-toast');
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  renderTables();

  var bgImg = new Image();
  bgImg.src = 'img/travel-bg.png';
  var bgReady = new Promise(function (res, rej) { bgImg.onload = res; bgImg.onerror = rej; });

  panel.querySelector('#travel-export').addEventListener('click', function () { doExport(false); });
  panel.querySelector('#travel-exportHidden').addEventListener('click', function () { doExport(true); });

  function doExport(hideNames) {
    var btns = panel.querySelectorAll('.action');
    btns.forEach(function (b) { b.disabled = true; });
    showToast('正在生成图片…');

    Promise.all([bgReady, document.fonts ? document.fonts.ready : Promise.resolve()]).then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = 941; canvas.height = 1672;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(bgImg, 0, 0, 941, 1672);
      drawExport(ctx, hideNames);

      canvas.toBlob(function (blob) {
        if (!blob) { showToast('导出失败'); reset(); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.download = '一起旅行吧-' + (hideNames ? '隐藏姓名' : '完整表格') + '-' + new Date().toISOString().slice(0, 10) + '.png';
        a.href = url; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        showToast(hideNames ? '隐藏姓名图片已导出' : '完整图片已导出');
        reset();
      }, 'image/png', 1);
    }).catch(function () { showToast('导出失败'); reset(); });

    function reset() { btns.forEach(function (b) { b.disabled = false; }); }
  }

  function drawExport(ctx, hideNames) {
    var x = 69, w = 803;
    ctx.save();
    ctx.fillStyle = '#53466f';
    ctx.font = '700 60px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255,255,255,.94)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillText('一起旅行吧', 470.5, 158);
    ctx.restore();

    var gh = 645, gap = 22, firstY = 228;
    groups.forEach(function (group, gi) {
      drawGroup(ctx, {
        x: x, y: firstY + gi * (gh + gap), width: w, height: gh,
        role: group.role, names: state.names[gi], plans: state.plans[gi], hideNames: hideNames
      });
    });
  }

  function drawGroup(ctx, o) {
    var x = o.x, y = o.y, w = o.width, h = o.height, role = o.role, names = o.names, plans = o.plans, hideNames = o.hideNames;
    var r = 30, titleH = 76, headerH = 49;
    var tableY = y + titleH;
    var rowH = (h - titleH - headerH) / 4;
    var nameW = hideNames ? 0 : w * .29;
    var planW = w - nameW;
    var lineC = 'rgba(119,101,176,.46)';

    ctx.save();
    ctx.shadowColor = 'rgba(91,75,143,.14)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    roundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,.52)'; ctx.fill();
    ctx.restore();

    ctx.save();
    roundedRect(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.44)'; ctx.fillRect(x, y, w, h);

    var grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, 'rgba(231,224,255,.76)'); grad.addColorStop(1, 'rgba(255,247,252,.74)');
    ctx.fillStyle = grad; ctx.fillRect(x, y, w, titleH);

    drawRoleTag(ctx, role, x + 27, y + titleH / 2);

    ctx.fillStyle = '#65558f';
    ctx.font = '500 32px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('旅行计划', x + w / 2, y + titleH / 2);

    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, tableY, w, headerH);
    if (!hideNames) { ctx.fillStyle = 'rgba(244,240,255,.28)'; ctx.fillRect(x, tableY + headerH, nameW, h - titleH - headerH); }

    ctx.strokeStyle = lineC; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, tableY); ctx.lineTo(x + w, tableY);
    ctx.moveTo(x, tableY + headerH); ctx.lineTo(x + w, tableY + headerH);
    for (var row = 1; row <= 3; row++) { var ly = tableY + headerH + row * rowH; ctx.moveTo(x, ly); ctx.lineTo(x + w, ly); }
    if (!hideNames) { ctx.moveTo(x + nameW, tableY); ctx.lineTo(x + nameW, y + h); }
    ctx.stroke();

    ctx.fillStyle = '#756d8f';
    ctx.font = '400 22px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (hideNames) { ctx.fillText('填写内容', x + w / 2, tableY + headerH / 2); }
    else { ctx.fillText('姓名', x + nameW / 2, tableY + headerH / 2); ctx.fillText('填写内容', x + nameW + planW / 2, tableY + headerH / 2); }

    for (var row2 = 0; row2 < 4; row2++) {
      var ry = tableY + headerH + row2 * rowH;
      if (!hideNames) {
        ctx.fillStyle = '#5d527e';
        ctx.font = '500 25px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(names[row2], x + nameW / 2, ry + rowH / 2);
      }
      drawPlanText(ctx, plans[row2] || '', x + nameW + 16, ry + 13, planW - 32, rowH - 26);
    }
    ctx.restore();
    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = lineC; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }

  function drawRoleTag(ctx, role, x, centerY) {
    ctx.save();
    ctx.font = '400 18px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    var tw = Math.ceil(ctx.measureText(role).width) + 26;
    var th = 32;
    roundedRect(ctx, x, centerY - th / 2, tw, th, 16);
    ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.fill();
    ctx.strokeStyle = 'rgba(119,101,176,.32)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#786ba0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(role, x + tw / 2, centerY + .5);
    ctx.restore();
  }

  function drawPlanText(ctx, text, x, y, maxW, maxH) {
    if (!String(text).trim()) return;
    var sizes = [23, 21, 19, 17];
    var selected;
    for (var s = 0; s < sizes.length; s++) {
      ctx.font = '400 ' + sizes[s] + 'px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
      var lh = Math.round(sizes[s] * 1.36);
      var lines = wrapText(ctx, text, maxW);
      var cap = Math.max(1, Math.floor(maxH / lh));
      selected = { fontSize: sizes[s], lineHeight: lh, lines: lines, capacity: cap };
      if (lines.length <= cap) break;
    }
    var visible = selected.lines.slice(0, selected.capacity);
    if (selected.lines.length > selected.capacity) {
      var last = visible[visible.length - 1] || '';
      while (last && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      visible[visible.length - 1] = last + '…';
    }
    ctx.save();
    ctx.fillStyle = '#4e4868';
    ctx.font = '400 ' + selected.fontSize + 'px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    visible.forEach(function (l, i) { ctx.fillText(l, x, y + i * selected.lineHeight); });
    ctx.restore();
  }

  function wrapText(ctx, text, maxW) {
    var lines = [];
    String(text).split('\n').forEach(function (para) {
      if (!para) { lines.push(''); return; }
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var cand = line + para[i];
        if (line && ctx.measureText(cand).width > maxW) { lines.push(line); line = para[i]; }
        else { line = cand; }
      }
      if (line || !lines.length) lines.push(line);
    });
    return lines;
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
