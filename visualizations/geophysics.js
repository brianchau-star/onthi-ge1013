(function () {
  'use strict';

  VIZ.css('geophysics', `
    .viz-geophysics { display: grid; gap: 10px; padding-block: 4px; }
    .viz-geophysics p { margin: 0; }
    .viz-geophysics .geo-controls, .viz-geophysics .geo-key {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px;
    }
    .viz-geophysics .geo-controls[hidden] { display: none; }
    .viz-geophysics button { min-height: 36px; text-align: left; }
    .viz-geophysics button:focus-visible, .viz-geophysics input:focus-visible {
      outline: 2px solid var(--v-a); outline-offset: 2px;
    }
    .viz-geophysics button[aria-pressed="true"], .viz-geophysics button[data-result] {
      border-color: var(--v-a); background: color-mix(in srgb, var(--v-a) 12%, var(--v-bg));
    }
    .viz-geophysics button[data-result="correct"] { border-color: var(--v-ok); }
    .viz-geophysics button[data-result="incorrect"] { border-color: var(--v-bad); }
    .viz-geophysics button[aria-disabled="true"] { cursor: default; }
    .viz-geophysics .geo-frame {
      border: 1px solid var(--v-line); border-radius: 12px;
      background: color-mix(in srgb, var(--v-a) 5%, var(--v-bg));
    }
    .viz-geophysics .geo-frame svg { width: 100%; max-height: 240px; }
    .viz-geophysics svg text {
      fill: var(--v-ink); font: 600 19px system-ui, sans-serif;
      paint-order: stroke; stroke: var(--v-bg); stroke-width: 2px; stroke-linejoin: round;
    }
    .viz-geophysics svg .geo-marker { fill: var(--v-bg); stroke: var(--v-ink); stroke-width: 1.5; }
    .viz-geophysics svg .geo-guide { stroke: var(--v-mute); stroke-width: 1.5; stroke-dasharray: 5 5; }
    .viz-geophysics .geo-key { font-size: 13px; }
    .viz-geophysics .geo-key span { display: inline-flex; gap: 6px; align-items: center; }
    .viz-geophysics .geo-key i { width: 10px; height: 10px; border-radius: 3px; flex: none; }
    .viz-geophysics .geo-range {
      display: grid; grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 8px; align-items: center;
    }
    .viz-geophysics input[type="range"] { width: 100%; min-width: 0; accent-color: var(--v-a); }
    .viz-geophysics .geo-caption { color: var(--v-mute); font-size: 12px; }
    .viz-geophysics .geo-facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .viz-geophysics .geo-facts p {
      border: 1px solid var(--v-line); border-radius: 8px; padding: 8px; overflow-wrap: anywhere;
    }
    .viz-geophysics .geo-feedback:empty { display: none; }
    .viz-geophysics .geo-feedback { display: grid; gap: 8px; }
    .viz-geophysics .geo-recall-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    @media (max-width: 450px) {
      .viz-geophysics .geo-recall-options { grid-template-columns: 1fr; }
    }
  `);

  const ink = 'var(--v-ink)';
  const blue = 'var(--v-a)';
  const orange = 'var(--v-b)';
  const crust = 'var(--v-crust)';
  const mantle = 'var(--v-mantle)';
  const core = 'var(--v-core)';
  const magma = 'var(--v-magma)';
  const rock = 'var(--v-rock)';
  const water = 'var(--v-water)';
  const surface = 'var(--v-bg)';

  const diagram = (height, label, art) => `<div class="geo-frame"><svg viewBox="0 0 480 ${height}" role="img" aria-label="${label}">${art}</svg></div>`;
  const text = (x, y, value, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const path = (d, fill, outline = 'none', width = 1) => `<path d="${d}" fill="${fill}" stroke="${outline}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const point = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const guide = (x1, y1, x2, y2) => `<line class="geo-guide" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const badge = (x, y, value) => `<circle class="geo-marker" cx="${x}" cy="${y}" r="13"/>${text(x, y + 6, value)}`;
  const arrow = (x1, y1, x2, y2, color = ink) => {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const dx = 9 * Math.cos(angle);
    const dy = 9 * Math.sin(angle);
    return path(`M${x1} ${y1}L${x2} ${y2}m${-dx + dy * 0.55} ${-dy - dx * 0.55}L${x2} ${y2}l${-dx - dy * 0.55} ${-dy + dx * 0.55}`, 'none', color, 2.5);
  };

  function buttons(items, current) {
    return items.map(([key, label]) => `<button type="button" data-choice="${key}" aria-pressed="${key === current}">${label}</button>`).join('');
  }

  function select(button, container) {
    container.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
  }

  const key = (entries) => `<div class="geo-key">${entries.map(([color, label]) => `<span><i style="background:${color}"></i>${label}</span>`).join('')}</div>`;
  const caption = (label) => `<p class="geo-caption">${label}</p>`;

  function register(definition, study, recall) {
    const { id, conceptIds } = definition;
    VIZ.register({
      topic: 'geophysics', supportsRecall: true, leaksAnswers: true, ...definition,
      mount(el, ctx) {
        const root = document.createElement('div');
        root.className = 'viz-geophysics';
        el.appendChild(root);
        const listeners = new AbortController();
        const listen = (element, event, handler) => element.addEventListener(event, handler, { signal: listeners.signal });
        if (ctx.mode === 'recall') {
          const card = recall(ctx);
          root.innerHTML = `${card.figure || ''}<p><strong>${card.prompt}</strong></p>
            <div class="geo-recall-options">${card.choices.map((choice, index) => `<button type="button" data-index="${index}">${choice}</button>`).join('')}</div>
            <div class="geo-feedback" aria-live="polite"></div>`;
          let responded = false;
          listen(root, 'click', (event) => {
            const button = event.target.closest('button[data-index]');
            if (!button || responded) return;
            responded = true;
            const correct = Number(button.dataset.index) === card.answer;
            ctx.onRecall({ vizId: id, correct, conceptIds: card.conceptIds || conceptIds, detail: button.textContent });
            root.querySelectorAll('button[data-index]').forEach((item) => {
              item.setAttribute('aria-disabled', 'true');
              if (Number(item.dataset.index) === card.answer) item.dataset.result = 'correct';
            });
            if (!correct) button.dataset.result = 'incorrect';
            root.querySelector('.geo-feedback').innerHTML = `<p><strong>${correct ? 'Đúng.' : 'Đáp án: ' + card.choices[card.answer] + '.'}</strong> ${card.explain}</p>${card.reveal || ''}`;
          });
        } else {
          study(root, listen);
        }
        return { destroy() { listeners.abort(); root.remove(); } };
      }
    });
  }

  const waveTypes = {
    p: ['P-wave', 'Body wave · longitudinal', 'Hạt nén–giãn song song với hướng truyền. P đi qua chất rắn, chất lỏng và chất khí. Trong cùng đá, P đến trước S.'],
    s: ['S-wave', 'Body wave · transverse', 'Hạt dịch vuông góc với hướng truyền. Chất lỏng và khí không duy trì ứng suất cắt, nên S không truyền qua.'],
    love: ['Love wave', 'Surface wave · top view', 'Sóng lan dọc bề mặt nền rắn. Nhìn từ trên xuống, hạt lắc ngang vuông góc với hướng truyền.'],
    rayleigh: ['Rayleigh wave', 'Surface wave · side view', 'Sóng lan dọc bề mặt nền rắn. Nhìn từ bên, hạt vẽ một elip trong mặt phẳng thẳng đứng chứa hướng truyền.']
  };
  const waveMedia = [['solid', 'Solid'], ['liquid', 'Liquid'], ['gas', 'Gas']];

  function waveFigure(wave, medium, step) {
    const body = wave === 'p' || wave === 's';
    const canPass = wave === 'p' || medium === 'solid';
    const center = 42 + step * 3.85;
    const boundary = 250;
    const stopped = body && !canPass && center >= boundary;
    const fill = { solid: rock, liquid: water, gas: blue }[medium];
    let art = body
      ? `<rect x="12" y="61" width="238" height="94" fill="${rock}" opacity=".18"/><rect x="250" y="61" width="218" height="94" fill="${fill}" opacity=".18"/>${guide(boundary, 61, boundary, 155)}${text(108, 145, 'Solid source')}${text(357, 145, waveMedia.find(([type]) => type === medium)[1])}`
      : `${guide(20, 107, 460, 107)}${text(240, 148, wave === 'love' ? 'Mặt bằng · ground surface' : 'Mặt cắt đứng · ground surface')}`;
    art += arrow(33, 35, 447, 35, blue) + text(240, 24, 'Hướng truyền');
    for (let index = 0; index < 19; index += 1) {
      const x = 33 + 23 * index;
      const distance = x - center;
      const envelope = Math.exp(-Math.pow(distance / 76, 2));
      const amplitude = body && !canPass && x >= boundary ? 0 : 15 * envelope;
      const phase = distance / 19;
      const dx = wave === 'p' ? amplitude * Math.sin(phase) : wave === 'rayleigh' ? amplitude * Math.cos(phase) * 0.68 : 0;
      const dy = wave === 'p' ? 0 : amplitude * Math.sin(phase);
      const focused = index === 7;
      if (focused && wave === 'rayleigh') art += `<ellipse cx="${x}" cy="104" rx="10" ry="15" fill="none" stroke="${orange}" stroke-dasharray="3 3"/>`;
      art += point(x + dx, 104 + dy, focused ? 6 : 4, focused ? orange : ink);
    }
    return diagram(167, `${waveTypes[wave][0]}. Hướng truyền sang phải.${stopped ? ' Sóng dừng truyền tại biên vật liệu.' : ''}`, art);
  }

  const fluidQuestions = ['6f97c3310df3', '05021286bb73', '3624e5cc1dd7', '25dc7ceec516'];
  const bodyMotionQuestions = ['a0cd79a9c15b', '6663d039dd92', '4e27c8092068', '00308e7cc8b3', '5a49beb40926', 'be3e86dd8793', '34649a7742d0', '7698b5274018', 'c86b62bd4b9d', '15e922f1f853', '3da23ace4701', 'bdd920203d84', '5574d5c9c569', '999fb5ce9cac', '78ced209073f', '3a4e31f2a3d3'];
  const surfaceWaveQuestions = ['190c70b37e93', 'b552dc3f7f75', '0531acef6c72', 'd8051d4bfdb4', '9f7a681f4616', '0e4182740edb', 'c5bece0b6194', 'ed22ce5d4a1e', 'c6b5f8e0af49', '59263eca4507'];
  register({
    id: 'seismic-wave-lab', title: 'Seismic waves', titleVi: 'Sóng địa chấn', type: 'model',
    conceptIds: ['geo.body-wave-motion', 'geo.fluid-wave-transmission', 'geo.surface-wave-motion'],
    questionIds: [...fluidQuestions, ...bodyMotionQuestions, ...surfaceWaveQuestions], estimatedStudySeconds: 45
  }, (root, listen) => {
    let wave = 'p';
    let medium = 'liquid';
    root.innerHTML = `<div class="geo-controls" role="group" aria-label="Loại sóng">${buttons(Object.entries(waveTypes).map(([id, row]) => [id, row[0]]), wave)}</div>
      <div class="geo-controls" role="group" aria-label="Vật liệu bên phải">${buttons(waveMedia, medium)}</div>
      <div data-diagram></div>
      <label class="geo-range">Tiến trình <input type="range" min="0" max="100" step="1" value="56"><output>56%</output></label>
      <div class="geo-controls" role="group" aria-label="Điều khiển tiến trình"><button type="button" data-step="-10">Bước trước</button><button type="button" data-step="10">Bước tiếp</button><button type="button" data-step="reset">Reset</button></div>
      <p data-explain></p>${caption('Mô hình định tính. Chấm cam đánh dấu một hạt, mũi tên xanh chỉ hướng truyền. Bỏ qua phản xạ và khúc xạ.')}`;
    const groups = root.querySelectorAll('[role="group"]');
    const range = root.querySelector('input');
    const output = root.querySelector('output');
    const stage = root.querySelector('[data-diagram]');
    const explanation = root.querySelector('[data-explain]');
    function render() {
      const [label, category, movement] = waveTypes[wave];
      groups[1].hidden = wave === 'love' || wave === 'rayleigh';
      output.value = range.value + '%';
      stage.innerHTML = waveFigure(wave, medium, Number(range.value));
      explanation.innerHTML = `<strong>${label} · ${category}</strong> ${movement}`;
    }
    listen(root, 'click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      if (groups[0].contains(button)) {
        wave = button.dataset.choice;
        select(button, groups[0]);
      } else if (groups[1].contains(button)) {
        medium = button.dataset.choice;
        select(button, groups[1]);
      } else {
        const step = button.dataset.step;
        range.value = step === 'reset' ? 0 : Math.min(100, Math.max(0, Number(range.value) + Number(step)));
      }
      render();
    });
    listen(range, 'input', render);
    render();
  }, (ctx) => surfaceWaveQuestions.includes(ctx.questionId) ? {
    prompt: 'Sóng nào làm hạt lắc ngang trong mặt phẳng bề mặt, vuông góc với hướng truyền?',
    choices: ['Rayleigh wave', 'Love wave', 'P-wave', 'Cả P và Rayleigh'],
    answer: 1, conceptIds: ['geo.surface-wave-motion'],
    explain: 'Love lắc ngang dọc bề mặt. Rayleigh tạo quỹ đạo elip trong mặt phẳng đứng.',
    reveal: waveFigure('love', 'solid', 44)
  } : bodyMotionQuestions.includes(ctx.questionId) ? {
    prompt: 'P-wave truyền sang phải. Một hạt đá dao động theo hướng nào?',
    choices: ['Lên–xuống vuông góc hướng truyền', 'Trái–phải dọc hướng truyền', 'Chỉ sang phải', 'Theo quỹ đạo elip'],
    answer: 1, conceptIds: ['geo.body-wave-motion'],
    explain: 'Longitudinal nghĩa là hạt dao động qua lại song song với hướng truyền. Với S-wave, dao động vuông góc hướng truyền.',
    reveal: waveFigure('p', 'solid', 44)
  } : {
    prompt: 'Cùng đi từ đá đến outer core lỏng. Body wave nào có thể truyền tiếp trong lớp lỏng?',
    choices: ['Chỉ S-wave', 'Cả P-wave và S-wave', 'Chỉ P-wave', 'Cả hai đều dừng'],
    answer: 2, conceptIds: ['geo.fluid-wave-transmission'],
    explain: 'P truyền nén qua chất lỏng. S cần độ cứng chống cắt, nên S không qua outer core lỏng.',
    reveal: waveFigure('p', 'liquid', 78)
  });

  function planetFigure(revealed) {
    const bands = [[96, crust], [90, mantle], [55, core], [21, magma]];
    const colors = ['#9298a0', '#777e89', '#5a616d', '#343b45'];
    let art = bands.map(([radius, color], index) => point(157, 106, radius, revealed ? color : colors[index])).join('');
    art += path('M46 49L67 79', 'none', ink, 1.5) + point(67, 79, 2.5, ink) + badge(46, 49, 'A');
    const locations = [[100, 143], [198, 96], [158, 106]];
    locations.forEach(([x, y], index) => { art += badge(x, y, 'BCD'[index]); });
    if (revealed) {
      art += text(281, 54, 'A · Crust', 'start') + text(281, 85, 'B · Mantle', 'start')
        + text(281, 116, 'C · Outer core', 'start') + text(281, 147, 'D · Inner core', 'start');
    }
    return diagram(211, revealed ? 'Mặt cắt bốn lớp từ vỏ đến nhân trong.' : 'Mặt cắt với bốn vùng đánh dấu từ A đến D.', art);
  }

  function lithosphereFigure() {
    const art = path('M15 63H260L300 52L345 37L377 46L406 26L464 43V171H15Z', mantle)
      + path('M15 63H260L300 52L345 37L377 46L406 26L464 43V105L384 112L320 103L264 83L15 77Z', crust)
      + path('M15 44H300L260 63H15Z', water)
      + path('M15 132Q220 130 464 151V195H15Z', magma)
      + path('M15 132Q220 130 464 151', 'none', ink, 2)
      + path('M15 77L264 83L320 103L384 112L464 105', 'none', ink, 1.5)
      + path('M247 65h9m-5 0v67m-4 0h9', 'none', ink, 2)
      + text(105, 35, 'Oceanic crust') + text(362, 23, 'Continental crust')
      + text(335, 129, 'Rigid uppermost mantle') + text(240, 178, 'Asthenosphere')
      + text(231, 117, 'Lithosphere', 'end');
    return diagram(204, 'Oceanic crust mỏng hơn continental crust. Dấu ngoặc ôm vỏ và phần cứng trên cùng của mantle. Bên dưới là asthenosphere.', art);
  }

  const lithosphereQuestions = ['3dd01f9e193b', '0dbfd8f37821', '522a00687005', '431f85900415', 'de3b8e80f413', 'ce9404a15d0f', 'bfc0057a09cc', '282458f5ffaf', 'b55d7375f8b7', '0f612a6824df', '2083253b8207', '6cc38ef00fbf', '9506a2f755d1', '0e9fe6042c8c', '8c1c02fa8fcf', '69da5db3d9a7', '4ef8e4131aae', 'd2464b02bec5', '45a131ea2af9', 'a0345facc6b8', 'd46e3fc40c25', '38ac3a3a442d', '1546335f9ced', 'e90ea4adaee3', '66e6cb305126'];
  register({
    id: 'earth-interior-cross-section', title: 'Earth structure', titleVi: 'Cấu trúc bên trong Trái Đất', type: 'comparison',
    conceptIds: ['geo.earth-compositional-layers', 'geo.lithosphere-asthenosphere', 'geo.oceanic-continental-crust'],
    questionIds: [...lithosphereQuestions, 'ffe468b6d71c', '7a365f48e49f', '5442915ae5ea', 'a340e9a66498', '6bc876a3805b', '1a737e5df322', '5db445cd27e1', 'f35d00a763dd', '666db74e91c1', '242d9618c416', 'f44e1fcd1da0', 'a2943e48373f', 'edbc02531059', 'acd460472418'],
    estimatedStudySeconds: 35
  }, (root, listen) => {
    const tabs = [['planet', 'Whole Earth'], ['surface', 'Near-surface zoom']];
    root.innerHTML = `<div class="geo-controls" role="group" aria-label="Chọn mặt cắt">${buttons(tabs, 'planet')}</div><div class="viz-geophysics" data-panel></div>`;
    const controls = root.firstElementChild;
    const panel = root.querySelector('[data-panel]');
    const panels = {
      planet: () => `${planetFigure(true)}
        <p><strong>Crust → mantle → core</strong> là cách chia theo thành phần. Mantle chủ yếu rắn. Outer core lỏng, còn inner core rắn do áp suất lớn. Phân tích đường truyền sóng địa chấn giúp suy ra cấu trúc này.</p>`,
      surface: () => `${lithosphereFigure()}<p><strong>Lithosphere = crust + phần cứng trên cùng của mantle.</strong> Một tectonic plate là một mảnh lithosphere. Asthenosphere bên dưới vẫn rắn nhưng biến dạng dẻo theo thời gian địa chất.</p>
        <div class="geo-facts"><p><strong>Oceanic crust</strong><br>Mỏng (~5–10 km), đặc hơn, thành phần basalt/gabbro.</p><p><strong>Continental crust</strong><br>Dày hơn, nhẹ hơn, thành phần kiểu granite ở phần trên.</p></div>`
    };
    function render(option) { panel.innerHTML = panels[option]() + caption('Mô hình định tính. Bề dày các lớp được phóng đại để dễ phân biệt.'); }
    listen(controls, 'click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      select(button, controls);
      render(button.dataset.choice);
    });
    render('planet');
  }, (ctx) => lithosphereQuestions.includes(ctx.questionId) ? {
    prompt: 'Ranh giới dưới của lithosphere nằm ở đâu?',
    choices: ['Ngay đáy crust', 'Ngay trên outer core', 'Giữa asthenosphere và lower mantle', 'Giữa phần cứng của upper mantle và asthenosphere'],
    answer: 3, conceptIds: ['geo.lithosphere-asthenosphere'],
    explain: 'Phần cứng trên cùng của mantle thuộc lithosphere cùng với crust.',
    reveal: lithosphereFigure()
  } : {
    prompt: 'Gắn nhãn cho vùng C trong mặt cắt.',
    figure: planetFigure(false), choices: ['Mantle', 'Outer core', 'Inner core', 'Crust'],
    answer: 1, conceptIds: ['geo.earth-compositional-layers'],
    explain: 'Outer core lỏng bao quanh inner core rắn. Mantle nằm phía ngoài outer core.',
    reveal: planetFigure(true)
  });

  const boundaries = [
    ['ridge', 'Oceanic spreading'], ['rift', 'Continental rift'], ['ocean-ocean', 'Ocean–ocean'],
    ['ocean-continent', 'Ocean–continent'], ['collision', 'Continent–continent'], ['transform', 'Transform']
  ];
  const boundaryNotes = {
    ridge: ['Divergent · Mid-ocean ridge', 'Hai mảng tách ra → mantle trồi lên và nóng chảy do giảm áp → basalt tạo vỏ mới. Đá gần sống núi trẻ nhất; càng xa càng cổ. Harry Hess đề xuất sea-floor spreading.'],
    rift: ['Divergent · Rift valley', 'Kéo giãn làm vỏ lục địa mỏng đi. Normal faults làm khối ở giữa hạ xuống, tạo rift valley, như East African Rift.'],
    'ocean-ocean': ['Convergent · Ocean–ocean', 'Một mảng đại dương chìm xuống → trench ở chỗ mảng uốn. Nước từ mảng chìm làm mantle phía trên dễ nóng chảy → volcanic island arc trên mảng phủ. Ví dụ Mariana.'],
    'ocean-continent': ['Convergent · Ocean–continent', 'Mảng đại dương chìm dưới rìa lục địa → trench ngoài khơi và dãy núi lửa trên đất liền, như Andes.'],
    collision: ['Convergent · Continent–continent', 'Hai khối lục địa va chạm → vỏ co ngắn, dày lên và nâng cao. Va chạm India–Eurasia tiếp tục nâng Himalayas.'],
    transform: ['Transform · Strike-slip fault', 'Hai mảng trượt ngang qua nhau. Vỏ không được tạo mới hay tiêu hủy dọc ranh giới này. Động đất thường có chấn tiêu nông, như dọc San Andreas Fault.']
  };

  function boundaryFigure(kind, revealed = true) {
    const land = {
      ridge: 'M12 103L137 97L183 84L219 68L236 78L251 69L291 86L344 98L468 103',
      rift: 'M12 62H147L183 72L204 106H270L295 77L327 62H468',
      collision: 'M12 87H135L168 69L192 41L211 56L238 25L267 55L285 47L320 74L351 86H468'
    };
    const band = (ground, lower, bottom = 174) => path(`${ground}V${bottom}H12Z`, mantle) + path(`${ground}${lower}Z`, crust, ink, 1.5);
    let art;
    let description;
    if (kind === 'ridge') {
      art = `<rect x="12" y="57" width="456" height="68" fill="${water}" opacity=".45"/>`
        + band(land.ridge, 'V124L342 118L291 108L252 91L236 100L219 91L181 108L136 119L12 124')
        + path('M204 160L228 110L238 80L248 110L272 160Z', magma)
        + arrow(208, 42, 132, 42, blue) + arrow(269, 42, 345, 42, blue)
        + arrow(239, 145, 239, 112, ink);
      if (revealed) art += text(237, 24, 'Mid-ocean ridge') + text(122, 149, 'Older crust') + text(359, 149, 'Older crust') + text(240, 198, 'Vỏ mới ở giữa');
      description = 'Hai mũi tên hướng ra xa nhau. Đá trồi lên ở giữa đáy biển.';
    } else if (kind === 'rift') {
      art = band(land.rift, 'V118H325L278 146H194L148 118H12')
        + path('M169 64L207 149M304 70L263 148', 'none', ink, 2)
        + arrow(195, 48, 120, 48, blue) + arrow(281, 48, 356, 48, blue);
      if (revealed) art += text(236, 90, 'Rift valley') + text(237, 197, 'Khối giữa hạ dọc normal faults');
      description = 'Mũi tên hướng ra hai phía. Khối đất ở giữa thấp hơn hai vai.';
    } else if (kind === 'collision') {
      art = band(land.collision, 'V117H350L310 133L273 161L207 163L160 138L122 115H12')
        + path('M211 81Q237 94 231 109Q226 127 257 154M260 82Q240 99 251 115L266 129', 'none', rock, 2.5)
        + arrow(64, 57, 139, 57, blue) + arrow(412, 57, 337, 57, blue);
      if (revealed) art += text(86, 33, 'Continent') + text(395, 33, 'Continent') + text(238, 194, 'Vỏ dày lên dưới dãy núi');
      description = 'Hai mũi tên hướng vào nhau. Vỏ dày bên dưới dãy núi ở giữa.';
    } else if (kind === 'transform') {
      art = `<rect x="16" y="30" width="448" height="135" rx="5" fill="${crust}" opacity=".45"/>`
        + path('M240 30V165', 'none', ink, 3)
        + path('M25 84H239M241 125H455', 'none', rock, 7)
        + arrow(209, 131, 209, 57, blue) + arrow(271, 64, 271, 140, blue)
        + point(240, 75, 5, core) + point(240, 105, 5, core) + point(240, 136, 5, core);
      if (revealed) art += text(240, 194, 'Nhìn từ trên · strike-slip fault');
      description = 'Nhìn từ trên. Hai mũi tên ngược hướng chạy dọc hai bên đường gãy. Một dải đá bị lệch ngang.';
    } else {
      const ocean = kind === 'ocean-ocean';
      const ground = ocean
        ? 'M12 91H140L191 112L215 97L260 88L310 88L343 54L361 72L389 87L468 89'
        : 'M12 91H140L191 112L215 96L266 83L304 62L342 33L357 61L390 66L422 61L468 68';
      art = `<rect x="12" y="68" width="${ocean ? 456 : 255}" height="47" fill="${water}" opacity=".45"/>`
        + band(ground, ocean ? 'V104L366 108L312 104L258 105L217 115L194 124L142 106H12'
          : 'V123L402 123L344 134L283 123L236 113L194 124L142 106H12')
        + path('M12 91H140L192 111L225 138Q254 158 289 176L278 190Q236 170 208 149L180 123L139 108H12Z', rock, ink, 1.5)
        + path('M13 94H140L191 114L222 140Q250 161 285 178', 'none', crust, 4)
        + path(ocean ? 'M297 152Q315 140 320 121L345 78L352 91L338 135L326 153Z'
          : 'M297 152Q315 140 321 102L344 56L356 77L339 133L324 153Z', magma)
        + arrow(80, 49, 142, 49, blue) + arrow(428, 49, 374, 49, blue)
        + arrow(216, 143, 269, 179, surface);
      if (revealed) {
        art += guide(190, 108, 190, 77) + text(190, 68, 'Trench')
          + text(ocean ? 348 : 365, ocean ? 25 : 22, ocean ? 'Volcanic island arc' : 'Continental volcanic arc')
          + guide(118, 104, 118, 127) + text(112, 147, 'Oceanic plate')
          + guide(326, 139, 362, 173) + text(387, 192, 'Magma');
      }
      description = ocean ? 'Hai đáy biển tiến lại. Một dải đá chúc xuống, bên đối diện có đỉnh nhô khỏi mặt nước.'
        : 'Đáy biển chúc xuống phía dưới khối đất. Trên khối đất có đỉnh nhô lên.';
    }
    return diagram(209, description, art);
  }

  const tectonicRecall = {
    ridge: {
      prompt: 'Trong mô hình này, vị trí nào có oceanic crust trẻ nhất?',
      choices: ['Phía xa bên trái', 'Ở chính giữa', 'Phía xa bên phải', 'Cả ba bằng tuổi'],
      answer: 1, conceptIds: ['geo.seafloor-spreading']
    },
    'ocean-ocean': {
      prompt: 'Kiểu ranh giới nào tạo mặt cắt này?',
      choices: ['Ocean–continent convergence', 'Ocean–ocean convergence', 'Oceanic divergence', 'Transform boundary'],
      answer: 1, conceptIds: ['geo.convergent-boundary-types']
    },
    transform: {
      prompt: 'Đường ranh giới trong hình thuộc kiểu nào?',
      choices: ['Divergent', 'Continent–continent convergence', 'Transform', 'Ocean–ocean convergence'],
      answer: 2, conceptIds: ['geo.plate-boundary-motion']
    }
  };
  const spreadingQuestions = ['a1190c96b90d', 'b6c262408011', 'd6b465a4f43a', '0f9e1ca7a255', '027403a1612d', '2e0bea5498fc', '8a017d55e690', '9ae941310b04'];
  const transformQuestions = ['59bfcb4a2320', '79bf2d316b86', 'ced9f37a86ae', '2bf6dfe79ce4', '7a437467061f', 'f532beca5b6d', '0f120ff1e310'];

  register({
    id: 'plate-boundary-cross-sections', title: 'Plate boundaries', titleVi: 'Ranh giới kiến tạo', type: 'comparison',
    conceptIds: ['geo.plate-boundary-motion', 'geo.convergent-boundary-types', 'geo.seafloor-spreading', 'geo.trench-and-volcanic-arc'],
    questionIds: [...spreadingQuestions, ...transformQuestions, 'db6eec9e7556', 'e65d4666d89f', 'c8c2cad38ad6', 'a13cf3076bd5', 'd666afacf451', '21857e74aaf5', '4e5dcc99cbb5', '03e474690e8c', '3b1f3e6bd9b7', '6b677162b13f', '016e8b2f9811', 'c45ba204c3db', 'e2f991915794', 'efd35ab3d640', 'e907d59118d0', 'e49298543dfd', '6abef104601f', 'c04c5e6d05f5', 'dd979a9a2060', 'a945cf63b032', 'a98dc89b2764', '465db94d1e2c', '39e33933a1b3', 'a315fb602b04', '7b907d16abe4', '4ddc3563560c'],
    estimatedStudySeconds: 60
  }, (root, listen) => {
    root.innerHTML = `<div class="geo-controls" role="group" aria-label="Chọn ranh giới kiến tạo">${buttons(boundaries, 'ocean-ocean')}</div><div class="viz-geophysics" data-panel></div>`;
    const controls = root.firstElementChild;
    const panel = root.querySelector('[data-panel]');
    function render(kind) {
      const [label, explanation] = boundaryNotes[kind];
      const diagramKey = kind === 'transform' ? [] : [[crust, 'Crust'], [mantle, 'Mantle']];
      if (kind.includes('ocean-')) diagramKey.push([rock, 'Oceanic slab'], [magma, 'Magma']);
      if (kind === 'ridge') diagramKey.push([magma, 'Magma']);
      panel.innerHTML = `${boundaryFigure(kind)}${diagramKey.length ? key(diagramKey) : ''}
        <p><strong>${label}</strong> ${explanation}</p>${caption('Mô hình định tính. Mũi tên xanh chỉ hướng chuyển động tương đối.')}`;
      if (kind === 'ridge') panel.insertAdjacentHTML('beforeend', '<p>Ở quy mô đại dương, tốc độ tiêu thụ vỏ vượt tốc độ tạo vỏ → bồn đại dương thu hẹp.</p>');
    }
    listen(controls, 'click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      select(button, controls);
      render(button.dataset.choice);
    });
    render('ocean-ocean');
  }, (ctx) => {
    const kind = spreadingQuestions.includes(ctx.questionId) ? 'ridge'
      : transformQuestions.includes(ctx.questionId) ? 'transform' : 'ocean-ocean';
    return { ...tectonicRecall[kind], figure: boundaryFigure(kind, false), explain: boundaryNotes[kind][1], reveal: boundaryFigure(kind) };
  });

  function earthquakeFigure(revealed) {
    let art = path('M12 60H468V189H12Z', crust)
      + path('M12 60H468', 'none', ink, 2)
      + path('M78 188L195 60', 'none', ink, 3)
      + guide(147, 60, 147, 112)
      + path('M120 94a36 36 0 0 1 57 42M109 85a51 51 0 0 1 78 65', 'none', orange, 2)
      + point(147, 112, 6, ink) + point(147, 60, 5, ink)
      + path('M291 59V39H312V59M327 59V32H347V59M403 59V44H425V59', 'none', ink, 2);
    if (revealed) {
      art += text(147, 41, 'Epicenter') + text(220, 130, 'Focus') + text(316, 26, 'Site A') + text(414, 36, 'Site B')
        + text(51, 175, 'Fault') + guide(153, 116, 188, 122);
    } else {
      art += badge(147, 32, 'A') + badge(208, 125, 'B') + guide(153, 115, 194, 124);
    }
    const description = revealed
      ? 'Mặt cắt đứt gãy. Focus nằm trên đứt gãy ở dưới đất. Epicenter nằm ngay trên focus ở bề mặt. Hai điểm quan sát nằm ở các vị trí khác nhau.'
      : 'Mặt cắt qua đứt gãy. Điểm A nằm trên bề mặt ngay phía trên điểm B dưới đất.';
    return diagram(200, description, art);
  }

  const intensityQuestions = ['bc865d63c4da', '06d44fb3c150', '1a028787e375', '925fb51bc203'];
  const magnitudeQuestions = ['0af83a7f8f16', 'dc14067d3f6b', 'b1097589fd84', 'd26e5d522fa8', 'fe5d3cd061c7', 'e78a2a404978', '7c4a865c38a3', '92297159b347', '321be62d1135', 'ac2107228104', '3accc2e8aeff', '374ae109b675', 'c9beabe8244f', '70e2a00a10a2', 'b7b1dbf17969', 'e0b192051314', '5e215485789d', '68f3ac9729d1'];

  register({
    id: 'earthquake-source-and-scales', title: 'Earthquake source and scales', titleVi: 'Chấn tiêu, chấn tâm và cách đo động đất', type: 'model',
    conceptIds: ['geo.focus-vs-epicenter', 'geo.magnitude-vs-intensity', 'geo.magnitude-logarithmic'],
    questionIds: [...magnitudeQuestions, ...intensityQuestions],
    estimatedStudySeconds: 35
  }, (root, listen) => {
    root.innerHTML = `${earthquakeFigure(true)}
      <p><strong>Focus (hypocenter)</strong> là điểm bắt đầu đứt gãy dưới đất. <strong>Epicenter</strong> là điểm ngay phía trên focus trên bề mặt.</p>
      <div class="geo-facts"><p><strong>Magnitude</strong><br>Một giá trị biểu thị quy mô trận động đất. Richter (M<sub>L</sub>) ra đời năm 1935. Ngày nay thường dùng moment magnitude (M<sub>w</sub>).</p>
        <p><strong>Intensity</strong><br>Mức rung và tác động tại từng nơi, ví dụ Modified Mercalli. Site A và B có thể khác do khoảng cách, nền đất và công trình.</p></div>
      <label class="geo-range">Tăng magnitude <input type="range" min="0" max="2" step="0.5" value="1"><output>+1</output></label>
      <div class="geo-facts"><p>Biên độ đo đã hiệu chỉnh<br><strong data-amplitude></strong></p><p>Năng lượng giải phóng xấp xỉ<br><strong data-energy></strong></p></div>
      ${caption('Mô hình định tính cho vị trí chấn tiêu. Tỉ số theo ΔM: biên độ 10<sup>ΔM</sup>, năng lượng ≈ 10<sup>1,5 × ΔM</sup>.')}`;
    const range = root.querySelector('input');
    const output = root.querySelector('output');
    const amplitude = root.querySelector('[data-amplitude]');
    const energy = root.querySelector('[data-energy]');
    const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
    function render() {
      const delta = Number(range.value);
      output.value = '+' + decimal.format(delta);
      amplitude.textContent = '×' + decimal.format(10 ** delta);
      energy.textContent = '≈ ×' + decimal.format(10 ** (1.5 * delta));
    }
    listen(range, 'input', render);
    render();
  }, (ctx) => intensityQuestions.includes(ctx.questionId) ? {
    prompt: 'Cùng một trận động đất. Site A hư hại nhiều hơn Site B. Đại lượng nào có thể có hai giá trị?',
    choices: ['Moment magnitude', 'Richter magnitude', 'Modified Mercalli intensity', 'Năng lượng toàn trận'],
    answer: 2, conceptIds: ['geo.magnitude-vs-intensity'],
    explain: 'Intensity phụ thuộc mức rung tại từng nơi. Magnitude đặc trưng cho toàn trận.',
    reveal: earthquakeFigure(true)
  } : magnitudeQuestions.includes(ctx.questionId) ? {
    prompt: 'Tăng từ M5 lên M6. Năng lượng giải phóng tăng xấp xỉ bao nhiêu lần?',
    choices: ['1,2 lần', '10 lần', '32 lần', '100 lần'],
    answer: 2, conceptIds: ['geo.magnitude-logarithmic'],
    explain: 'Tăng 1 đơn vị magnitude → biên độ ×10 và năng lượng ≈ ×32.'
  } : {
    prompt: 'Điểm nào là epicenter?',
    figure: earthquakeFigure(false),
    choices: ['Điểm A', 'Điểm B', 'Cả A và B', 'Không điểm nào'],
    answer: 0, conceptIds: ['geo.focus-vs-epicenter'],
    explain: 'Epicenter là điểm trên bề mặt nằm ngay phía trên focus.',
    reveal: earthquakeFigure(true)
  });
})();
