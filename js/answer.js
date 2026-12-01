/* ===== Answer (答案狼人殺) – IIFE ===== */
(function () {
  'use strict';

  var panel = document.getElementById('panel-answer');
  var groups = [
    { title: '男生角色', names: ['顾星辰', '江叙白', '秋亦帆', '林泽宇'] },
    { title: '女生角色', names: ['苏晚晴', '夏知柚', '许星眠', '温以宁'] }
  ];

  var state = {
    question: '',
    names: groups.map(function (g) { return g.names.slice(); }),
    answers: groups.map(function () { return Array(4).fill(''); })
  };

  try {
    var saved = JSON.parse(localStorage.getItem('ls-answer-data') || 'null');
    if (saved && typeof saved.question === 'string') state.question = saved.question;
    if (saved && saved.names && saved.names.length === 2 && saved.names.every(function (l) { return l.length === 4; })) state.names = saved.names;
    if (saved && saved.answers && saved.answers.length === 2 && saved.answers.every(function (l) { return l.length === 4; })) state.answers = saved.answers;
  } catch (e) {}

  panel.innerHTML = '<div class="answer-app"><div class="screen">' +
    '<section class="sheet"><div class="sheet-content">' +
    '<h1 class="main-title">答案狼人杀</h1>' +
    '<label class="question-card"><span class="question-label">题目</span>' +
    '<input class="question-input" id="answer-question" maxlength="80" placeholder="点击填写题目" value="' + escapeHtml(state.question) + '"></label>' +
    '<div id="answer-tables" style="display:contents"></div>' +
    '</div></section>' +
    '<nav class="actions">' +
    '<button class="action" id="answer-shuffle" type="button">打乱姓名</button>' +
    '<button class="action primary" id="answer-export" type="button">导出完整图片</button>' +
    '<button class="action" id="answer-exportHidden" type="button">隐藏姓名后导出</button>' +
    '<button class="action" id="answer-clear" type="button">清空填写内容</button>' +
    '</nav>' +
    '<div class="toast" id="answer-toast" role="status"></div>' +
    '</div></div>';

  var tables = panel.querySelector('#answer-tables');

  function escapeHtml(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[c];
    });
  }

  function renderTables() {
    tables.innerHTML = groups.map(function (group, gi) {
      return '<section class="group" data-group="' + gi + '">' +
        '<h2 class="group-title">' + group.title + '</h2>' +
        '<div class="table">' +
        '<div class="row"><div class="cell head">姓名</div><div class="cell head">答案</div></div>' +
        state.names[gi].map(function (name, ri) {
          return '<div class="row">' +
            '<div class="cell name"><input class="name-input" data-group="' + gi + '" data-row="' + ri + '" value="' + escapeHtml(name) + '"></div>' +
            '<div class="cell"><textarea class="entry" data-group="' + gi + '" data-row="' + ri + '" maxlength="180" placeholder="点击填写答案">' + escapeHtml(state.answers[gi][ri]) + '</textarea></div>' +
            '</div>';
        }).join('') +
        '</div></section>';
    }).join('');
  }

  function saveState() {
    try { localStorage.setItem('ls-answer-data', JSON.stringify(state)); } catch (e) {}
  }

  panel.querySelector('#answer-question').addEventListener('input', function (e) {
    state.question = e.target.value;
    saveState();
  });

  tables.addEventListener('input', function (e) {
    var t = e.target;
    if (t.classList.contains('entry')) {
      state.answers[+t.dataset.group][+t.dataset.row] = t.value;
      saveState();
    }
    if (t.classList.contains('name-input')) {
      state.names[+t.dataset.group][+t.dataset.row] = t.value;
      saveState();
    }
  });

  panel.querySelector('#answer-shuffle').addEventListener('click', function () {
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

  panel.querySelector('#answer-clear').addEventListener('click', function () {
    if (!confirm('确定要清空题目和全部答案吗？')) return;
    state.question = '';
    state.answers = groups.map(function () { return Array(4).fill(''); });
    panel.querySelector('#answer-question').value = '';
    saveState(); renderTables();
    showToast('填写内容已清空');
  });

  var toastTimer;
  function showToast(msg) {
    var toast = panel.querySelector('#answer-toast');
    toast.textContent = msg; toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
  }

  renderTables();

  var bgImg = new Image();
  bgImg.src = 'img/answer-bg.png';
  var bgReady = new Promise(function (res, rej) { bgImg.onload = res; bgImg.onerror = rej; });

  panel.querySelector('#answer-export').addEventListener('click', function () { doExport(false); });
  panel.querySelector('#answer-exportHidden').addEventListener('click', function () { doExport(true); });

  function doExport(hideNames) {
    var btns = panel.querySelectorAll('.action');
    btns.forEach(function (b) { b.disabled = true; });
    showToast('正在生成图片…');

    Promise.all([bgReady, document.fonts ? document.fonts.ready : Promise.resolve()]).then(function () {
      var canvas = document.createElement('canvas');
      canvas.width = 941; canvas.height = 1670;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(bgImg, 0, 0, 941, 1670);
      drawExport(ctx, hideNames);

      canvas.toBlob(function (blob) {
        if (!blob) { showToast('导出失败'); reset(); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.download = (hideNames ? '答案狼人杀-隐藏姓名' : '答案狼人杀-完整表格') + '-' + new Date().toISOString().slice(0, 10) + '.png';
        a.href = url; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
        showToast(hideNames ? '隐藏姓名图片已导出' : '完整图片已导出');
        reset();
      }, 'image/png', 1);
    }).catch(function () { showToast('导出失败'); reset(); });

    function reset() { btns.forEach(function (b) { b.disabled = false; }); }
  }

  function drawExport(ctx, hideNames) {
    var x = 70, w = 801;
    ctx.save();
    ctx.fillStyle = '#574975';
    ctx.font = '700 54px "Microsoft JhengHei","Microsoft YaHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255,255,255,.92)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    ctx.fillText('答案狼人杀', 470.5, 158);
    ctx.restore();

    // Question
    ctx.save();
    roundedRect(ctx, x, 210, w, 78, 22);
    ctx.fillStyle = 'rgba(255,255,255,.52)'; ctx.fill();
    ctx.strokeStyle = 'rgba(123,105,177,.46)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#65568f';
    ctx.font = '500 25px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('题目', x + 23, 249);
    ctx.strokeStyle = 'rgba(111,93,168,.48)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 90, 270); ctx.lineTo(x + w - 22, 270); ctx.stroke();
    ctx.fillStyle = '#4f4969';
    ctx.font = '400 24px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    var qText = String(state.question || '').replace(/\s*\n\s*/g, ' ');
    if (qText) { ctx.textBaseline = 'top'; ctx.fillText(qText, x + 93, 229); }
    ctx.restore();

    var gh = 600, gap = 30, firstY = 318;
    groups.forEach(function (group, gi) {
      drawGroup(ctx, {
        x: x, y: firstY + gi * (gh + gap), width: w, height: gh,
        title: group.title, names: state.names[gi], answers: state.answers[gi], hideNames: hideNames
      });
    });
  }

  function drawGroup(ctx, o) {
    var x = o.x, y = o.y, w = o.width, h = o.height, title = o.title, names = o.names, answers = o.answers, hideNames = o.hideNames;
    var r = 29, titleH = 72, tableH = h - titleH, headerH = 48;
    var rowH = (tableH - headerH) / 4;
    var nameW = hideNames ? 0 : w * .28;
    var ansW = w - nameW;
    var lineC = 'rgba(123,105,177,.44)';

    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); ctx.clip();

    var grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, 'rgba(231,224,255,.74)'); grad.addColorStop(1, 'rgba(255,247,252,.74)');
    ctx.fillStyle = grad; ctx.fillRect(x, y, w, titleH);

    ctx.fillStyle = '#65568f';
    ctx.font = '500 32px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + w / 2, y + titleH / 2);

    var tableY = y + titleH;
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, tableY, w, headerH);
    if (!hideNames) { ctx.fillStyle = 'rgba(244,240,255,.28)'; ctx.fillRect(x, tableY + headerH, nameW, tableH - headerH); }

    ctx.strokeStyle = lineC; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(x, tableY); ctx.lineTo(x + w, tableY);
    ctx.moveTo(x, tableY + headerH); ctx.lineTo(x + w, tableY + headerH);
    for (var row = 1; row <= 3; row++) { var ry = tableY + headerH + row * rowH; ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); }
    if (!hideNames) { ctx.moveTo(x + nameW, tableY); ctx.lineTo(x + nameW, y + h); }
    ctx.stroke();

    ctx.fillStyle = '#77708f';
    ctx.font = '400 22px "Microsoft JhengHei","Noto Sans SC",sans-serif';
    if (hideNames) { ctx.fillText('答案', x + w / 2, tableY + headerH / 2); }
    else { ctx.fillText('姓名', x + nameW / 2, tableY + headerH / 2); ctx.fillText('答案', x + nameW + ansW / 2, tableY + headerH / 2); }

    for (var row2 = 0; row2 < 4; row2++) {
      var ry2 = tableY + headerH + row2 * rowH;
      if (!hideNames) {
        ctx.fillStyle = '#5e537f';
        ctx.font = '500 25px "Microsoft JhengHei","Noto Sans SC",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(names[row2], x + nameW / 2, ry2 + rowH / 2);
      }
      ctx.fillStyle = '#4f4969';
      ctx.font = '400 23px "Microsoft JhengHei","Noto Sans SC",sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      drawWrappedText(ctx, answers[row2] || '', x + nameW + 16, ry2 + 14, ansW - 32, rowH - 28, 31);
    }
    ctx.restore();
    ctx.save();
    roundedRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = lineC; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }

  function drawWrappedText(ctx, text, x, y, maxW, maxH, lh) {
    if (!String(text).trim()) return;
    var lines = [];
    String(text).split('\n').forEach(function (para) {
      if (!para) { lines.push(''); return; }
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var test = line + para[i];
        if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = para[i]; }
        else { line = test; }
      }
      lines.push(line);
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
