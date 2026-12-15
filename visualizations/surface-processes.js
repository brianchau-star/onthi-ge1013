(function () {
  'use strict';

  const moduleName = 'surface-processes';
  VIZ.css(moduleName, `
    .viz-surface-processes { display:grid; gap:.65rem; min-width:0; color:var(--v-ink); }
    .viz-surface-processes p { margin:0; overflow-wrap:anywhere; }
    .viz-surface-processes .surf-controls { display:flex; flex-wrap:wrap; gap:.35rem; }
    .viz-surface-processes .surf-controls button { min-height:40px; max-width:100%; text-align:left; }
    .viz-surface-processes button[aria-pressed="true"] { border-color:var(--v-a); background:color-mix(in srgb,var(--v-a) 12%,var(--v-bg)); font-weight:650; }
    .viz-surface-processes button:focus-visible { outline:2px solid var(--v-a); outline-offset:2px; }
    .viz-surface-processes .surf-stage { display:grid; gap:.55rem; padding:.65rem; border:1px solid var(--v-line); border-radius:10px; min-width:0; }
    .viz-surface-processes svg { width:100%; max-width:34rem; margin:auto; overflow:visible; }
    .viz-surface-processes svg text { fill:var(--v-ink); font:600 15px system-ui,sans-serif; }
    .viz-surface-processes .surf-mask { fill:var(--v-bg); }
    .viz-surface-processes .surf-ground { fill:color-mix(in srgb,var(--v-rock) 27%,var(--v-bg)); }
    .viz-surface-processes .surf-layer-a { fill:color-mix(in srgb,var(--v-crust) 55%,var(--v-bg)); }
    .viz-surface-processes .surf-layer-b { fill:color-mix(in srgb,var(--v-a) 23%,var(--v-bg)); }
    .viz-surface-processes .surf-layer-c { fill:color-mix(in srgb,var(--v-b) 24%,var(--v-bg)); }
    .viz-surface-processes .surf-a { color:var(--v-a); }
    .viz-surface-processes .surf-b { color:var(--v-b); }
    .viz-surface-processes .surf-ink { color:var(--v-ink); }
    .viz-surface-processes .surf-water { fill:color-mix(in srgb,var(--v-water) 36%,var(--v-bg)); }
    .viz-surface-processes .surf-outline { stroke:var(--v-ink); stroke-width:1.4; stroke-linejoin:round; }
    .viz-surface-processes .surf-muted { color:var(--v-mute); font-size:.86rem; }
    .viz-surface-processes .surf-feedback { border-inline-start:3px solid var(--v-line); padding-inline-start:.6rem; }
    .viz-surface-processes .surf-feedback:empty { display:none; }
    .viz-surface-processes .surf-feedback[data-correct="true"] { border-color:var(--v-ok); }
    .viz-surface-processes .surf-feedback[data-correct="false"] { border-color:var(--v-bad); }
    .viz-surface-processes .surf-time { display:grid; gap:.45rem; margin:0; }
    .viz-surface-processes .surf-time div { padding:.25rem .55rem; border-inline-start:3px solid var(--v-a); overflow-wrap:anywhere; }
    .viz-surface-processes .surf-time dt { font-weight:700; }
    .viz-surface-processes .surf-time dd { margin:0; }
    @media (pointer:coarse) { .viz-surface-processes .surf-controls button { min-height:44px; } }
  `);

  const svg = (label, body, height = 140) =>
    `<svg viewBox="0 0 360 ${height}" role="img" aria-label="${label}">${body}</svg>`;
  const path = (d, fill = 'none', outline = true) =>
    `<path d="${d}" class="${fill === 'none' ? '' : 'surf-' + fill} ${outline ? 'surf-outline' : ''}" ${fill === 'none' ? 'fill="none"' : ''}/>`;
  const label = (x, y, value, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const line = (d, tone = 'ink', width = 2, dash = '') =>
    `<path d="${d}" class="surf-${tone}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash ? 'stroke-dasharray="' + dash + '"' : ''}/>`;

  function arrow(x1, y1, x2, y2, tone = 'a') {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const left = [x2 - 8 * Math.cos(angle - .52), y2 - 8 * Math.sin(angle - .52)];
    const right = [x2 - 8 * Math.cos(angle + .52), y2 - 8 * Math.sin(angle + .52)];
    return line(`M${x1} ${y1}L${x2} ${y2}M${left[0]} ${left[1]}L${x2} ${y2}L${right[0]} ${right[1]}`, tone, 2.5);
  }

  const frame = (name, drawing, explanation) => ({ name, drawing, explanation });

  function register(config) {
    const { study, recall, ...metadata } = config;
    const conceptIds = metadata.conceptIds.map(id => 'surf.' + id);
    VIZ.register({
      ...metadata,
      topic: 'surface',
      conceptIds,
      supportsRecall: true,
      leaksAnswers: true,
      mount(el, ctx) {
        const root = document.createElement('section');
        root.className = 'viz-surface-processes';
        el.append(root);

        if (ctx.mode === 'recall') {
          root.innerHTML = `<p><strong>${recall.prompt}</strong></p>
            <div class="surf-stage">${recall.drawing()}</div>
            <div class="surf-controls" role="group" aria-label="Chọn một đáp án">
              ${recall.choices.map((choice, i) => `<button type="button" data-choice="${i}">${choice}</button>`).join('')}
            </div>
            <p class="surf-feedback" role="status"></p>`;
        } else {
          root.innerHTML = `<p class="surf-muted">Mô hình định tính · Không theo tỉ lệ</p>
            <div class="surf-controls" role="group" aria-label="Chọn phần để xem">
              ${study.map((item, i) => `<button type="button" data-stage="${i}" aria-pressed="false">${item.name}</button>`).join('')}
            </div><div class="surf-stage" aria-live="polite"></div>`;
        }

        const stage = root.querySelector('.surf-stage');
        function select(index) {
          const item = study[index];
          root.querySelectorAll('[data-stage]').forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.stage) === index));
          });
          stage.innerHTML = item.drawing() + `<p>${item.explanation}</p>`;
        }

        let answered = false;
        if (ctx.mode !== 'recall') select(0);
        function onClick(event) {
          const button = event.target.closest('button');
          if (!button || !root.contains(button)) return;
          if (button.hasAttribute('data-stage')) {
            select(Number(button.dataset.stage));
            return;
          }
          if (answered) return;
          answered = true;
          const choice = Number(button.dataset.choice);
          const correct = choice === recall.answer;
          ctx.onRecall({
            vizId: metadata.id,
            correct,
            conceptIds: recall.concepts.map(id => 'surf.' + id),
            detail: recall.choices[choice],
          });
          root.querySelectorAll('[data-choice]').forEach(control => control.setAttribute('aria-disabled', 'true'));
          button.setAttribute('aria-pressed', 'true');
          const feedback = root.querySelector('.surf-feedback');
          feedback.dataset.correct = String(correct);
          feedback.textContent = (correct ? 'Đúng. ' : 'Chưa đúng. ') + recall.explanation;
        }

        root.addEventListener('click', onClick);
        return {
          destroy() {
            root.removeEventListener('click', onClick);
            root.remove();
          },
        };
      },
    });
  }

  function weathering(mode, teach = true) {
    const rock = path('M36 101L48 56L94 41L129 68L120 101Z', 'ground');
    const results = {
      break: [
        path('M214 101L214 69L238 49L250 69L243 101Z', 'ground'),
        path('M257 101L263 69L286 54L315 76L304 101Z', 'ground'),
        path('M320 101L327 87L337 91L341 101Z', 'ground'),
      ].join(''),
      dissolve: path('M217 101L228 60L246 58L250 75L268 80L274 61L297 57L321 73L314 101Z', 'ground') +
        [[249,52],[260,44],[270,52],[278,37]].map(([x,y]) =>
          `<circle cx="${x}" cy="${y}" r="3" class="surf-a" fill="currentColor"/>`).join(''),
      oxidize: path('M217 101L228 56L273 41L308 68L300 101Z', 'ground') +
        path('M228 56L273 41L308 68L301 78L272 53L232 67Z', 'layer-c'),
      hydrolyze: path('M218 101L222 75Q268 46 317 78L320 101Z', 'ground') +
        line('M227 82Q263 65 308 83M225 90Q267 73 310 91', 'b', 2),
    };
    const captions = {
      break: ['Đá nguyên khối', 'Mảnh cùng khoáng vật'],
      dissolve: ['Calcite', 'Ion trong nước'],
      oxidize: ['Khoáng giàu sắt', 'Viền oxide sắt'],
      hydrolyze: ['Feldspar', 'Khoáng sét + ion'],
    };
    return svg(teach ? captions[mode].join(' chuyển thành ') : 'Một khối đá bên trái và ba mảnh của khối đó ở bên phải.',
      rock + arrow(145, 72, 195, 72) + results[mode] +
      (teach ? label(83, 125, captions[mode][0]) + label(272, 125, captions[mode][1]) : ''));
  }

  register({
    id: 'surface-weathering-pathways',
    title: 'Mechanical vs Chemical Weathering',
    titleVi: 'Đá vỡ hay khoáng vật biến đổi?',
    conceptIds: ['mechanical-weathering','chemical-weathering','dissolution','oxidation','hydrolysis'],
    questionIds: ['ae4ebb0b0d4d','94093df321c0','20656138f760','1eae76dd59d8','fb80f179f3c3',
      'b46b27ac290c','a0ed15c7bb29','5c9b6b005fe4','1ac98d43888c','d6ca25b5f99f','60aadc689cae',
      '0d9259c6af07','4629614e7b32','81997a1efb0f','4791bfd9bfb8','1f1266cb2e63'],
    type: 'comparison',
    estimatedStudySeconds: 38,
    study: [
      frame('Mechanical', () => weathering('break'), 'Đá nứt → mảnh nhỏ hơn, thành phần khoáng vật giữ nguyên. Ice wedging và exfoliation do dỡ tải là ví dụ. Sản phẩm phong hóa tại chỗ ở phần ngoài cùng của vỏ lục địa tạo weathering crust. Dòng nước cuốn mảnh đi là erosion.'),
      frame('Dissolution', () => weathering('dissolve'), 'CO₂ hòa trong nước → nước hơi axit → calcite hòa tan thành ion. Khe đá vôi mở rộng dần tạo đường dẫn nước và hang karst.'),
      frame('Oxidation', () => weathering('oxidize'), 'O₂ phản ứng với khoáng vật chứa sắt, thường có nước tham gia → tạo oxide hoặc hydroxide sắt. Viền đỏ nâu là dấu hiệu hay gặp.'),
      frame('Hydrolysis', () => weathering('hydrolyze'), 'Nước phản ứng với silicate, ví dụ feldspar → khoáng sét + chất hòa tan. Nóng ẩm thường làm phản ứng nhanh hơn. Phong hóa mạnh và rửa trôi có thể để lại vật liệu giàu Fe và Al như laterite.'),
    ],
    recall: {
      prompt: 'Sau khi khối đá vỡ, các mảnh vẫn có cùng thành phần khoáng vật. Quá trình nào xảy ra?',
      drawing: () => weathering('break', false),
      choices: ['Hydrolysis','Mechanical weathering','Dissolution'],
      answer: 1,
      concepts: ['mechanical-weathering','chemical-weathering'],
      explanation: 'Mechanical weathering làm đá vỡ. Thành phần khoáng vật giữ nguyên.',
    },
  });

  function riverProfile(active, teach = true) {
    const trace = 'M15 30C74 40 87 89 140 102S241 131 344 136';
    const sites = [[66,52],[168,109],[284,133]];
    return svg(teach ? 'Mặt cắt dọc lòng sông, từ cao và dốc đến thấp và thoải.' :
      'Mặt cắt dọc lòng sông. A ở đầu đoạn dốc, B ở giữa, C ở đoạn gần bằng.', 
      path(trace + 'V177H15Z', 'ground', false) +
      line('M15 16V177H344', 'ink', 1.3) + line(trace, 'a', 4) +
      sites.map(([x,y], i) =>
        `<circle cx="${x}" cy="${y}" r="${active === i ? 7 : 4}" class="surf-${active === i ? 'b' : 'ink'}" fill="currentColor"/>` +
        label(x, y - 15, (teach ? ['Upstream','Midstream','Downstream'] : ['A','B','C'])[i])).join('') +
      label(20, 16, 'Cao độ', 'start') + label(344, 198, 'Khoảng cách theo sông', 'end'), 204);
  }

  function meander() {
    return svg('Hai hình nhìn từ trên: khúc uốn có cổ hẹp rồi dòng chính cắt ngang cổ, bỏ lại hồ móng ngựa.',
      line('M18 110H73C95 110 104 67 88 48C65 14 21 39 25 66C28 90 67 84 103 90L148 90', 'a', 7) +
      arrow(158, 89, 194, 89, 'ink') +
      line('M210 104L257 104Q274 104 279 89L345 89', 'a', 7) +
      line('M262 85C223 81 217 53 234 36C251 19 289 32 289 61Q289 74 281 81', 'a', 7) +
      label(80, 132, 'Meander') + label(274, 132, 'Oxbow lake'));
  }

  function terrace() {
    return svg('Mặt cắt qua thung lũng: hai bậc cao của bãi bồi cũ ở hai bên, lòng sông hiện tại thấp hơn.',
      path('M12 45H92V68H137V106H223V68H270V45H348V133H12Z', 'ground') +
      line('M92 68H137M223 68H270', 'b', 4) +
      line('M153 105H206', 'a', 5) + arrow(180, 69, 180, 99) +
      label(124, 56, 'Bậc cũ') + label(238, 56, 'Bậc cũ') + label(180, 128, 'Sông'), 142);
  }

  function delta() {
    return svg('Nhìn từ trên: dòng sông tách ra thành nhiều nhánh tại cửa sông; đỉnh khối bồi hướng về thượng nguồn.',
      path('M12 97H348V158H12Z', 'water', false) +
      path('M179 44Q205 70 265 127Q180 109 95 127Q152 69 179 44Z', 'layer-a') +
      line('M181 15L180 57M180 57L151 85L122 117M180 57L184 117M180 57L211 90L238 118','a',4) +
      label(84, 50, 'Apex') + arrow(106, 45, 167, 45, 'ink') + label(180, 151, 'Biển'), 160);
  }

  function grains() {
    return svg('Hai dãy hạt minh họa hai xu hướng khác nhau: năng lượng dòng và quãng đường vận chuyển.',
      label(20, 23, 'Năng lượng dòng giảm', 'start') + arrow(21, 35, 331, 35) +
      path('M40 49L62 43L79 56L70 77L43 76Z','ground') +
      path('M119 54L131 49L146 59L141 73L121 70Z','ground') +
      [191,206,224,244,260,285,304,317].map((x,i) =>
        `<circle cx="${x}" cy="${60 + (i % 3) * 5}" r="${5 - i * .33}" class="surf-ground surf-outline"/>`).join('') +
      label(20, 106, 'Va đập tích lũy khi di chuyển', 'start') + arrow(21, 118, 331, 118, 'b') +
      path('M43 138L62 131L76 140L68 157L46 154Z','ground') +
      path('M155 142Q161 130 174 132Q191 139 186 151Q180 161 166 157Z','ground') +
      `<ellipse cx="289" cy="145" rx="17" ry="12" class="surf-ground surf-outline"/>`, 166);
  }

  register({
    id: 'surface-river-long-profile',
    title: 'River Profile, Landforms & Sediment',
    titleVi: 'Từ đầu nguồn đến cửa sông',
    conceptIds: ['river-profile','river-landforms','sediment-energy-rounding'],
    questionIds: ['21f2d4d0bc7b','d6cd6e8d40c5','d97c93fd6e59','213b863c8447','3e9de99b0687',
      '0ed0b100fbcd','359a1d78e9a5','4d551835cf67','52389149a6fb','d646f0116823',
      '6a16c786931f','3483fdd375ea','0950ae357fd2','8724a4b8eb29','74b5318a5086','1729f893e135',
      'c31d468bbe66','da17b8994395','568419e50a5d','c0032604b61a','6bc62d01a788'],
    type: 'model',
    estimatedStudySeconds: 60,
    study: [
      frame('Upstream', () => riverProfile(0), 'Độ dốc lớn thường giúp dòng đào sâu đáy. Khi lực kéo đủ mạnh, hạt thô lăn hoặc trượt sát đáy.'),
      frame('Midstream', () => riverProfile(1), 'Độ dốc thường giảm, thung lũng rộng dần. Dòng vận chuyển bùn cát và xói ngang ở khúc uốn. Cả xói, vận chuyển và bồi lắng có thể xảy ra trên cùng một đoạn.'),
      frame('Downstream', () => riverProfile(2), 'Độ dốc thường nhỏ, bãi bồi mở rộng. Khi dòng mất khả năng chở hạt, trầm tích lắng xuống. Lũ vẫn có thể vận chuyển hoặc bồi hạt thô ở hạ lưu.'),
      frame('Oxbow', meander, 'Bờ ngoài khúc uốn thường xói, bờ trong tích tụ cát. Khi dòng cắt cổ khúc uốn rồi bồi lấp hai cửa cũ → đoạn sông cũ thành oxbow lake.'),
      frame('Terrace', terrace, 'Sông xẻ sâu xuống dưới bãi bồi cũ → bề mặt cũ còn lại thành bậc cao. Nâng địa hình hoặc hạ mực cơ sở có thể kích hoạt quá trình.'),
      frame('Delta', delta, 'Tại cửa sông, dòng chảy tỏa ra và có thể để lại nhiều trầm tích hơn sóng, thủy triều mang đi. Ở delta dạng tam giác, apex hướng về thượng lưu, đáy mở về biển.'),
      frame('Grain size & rounding', grains, 'Dòng yếu dần → hạt thô thường lắng trước, hạt mịn đi xa hơn. Va đập trong vận chuyển có thể làm hạt tròn hơn. Grain size là kích thước, rounding là mức tròn góc, sorting là mức đồng đều kích thước. Dòng yếu không mặc định cho sorting kém.'),
    ],
    recall: {
      prompt: 'Sau một đợt lũ, lưu lượng trở lại bình thường. Ở đoạn nào hạt mịn thường dễ lắng nhất?',
      drawing: () => riverProfile(-1, false),
      choices: ['A','B','C'],
      answer: 2,
      concepts: ['river-profile','sediment-energy-rounding'],
      explanation: 'C là đoạn gần cửa sông. Hạt mịn thường lắng ở nơi dòng yếu và ít khuấy trộn.',
    },
  });

  function porePanels(teach = true) {
    const panel = (offset, connected) =>
      `<g transform="translate(${offset} 0)">` +
      path('M0 12H152V108H0Z','water') +
      (connected
        ? path('M0 12H152V35H0ZM0 72H152V108H0Z','ground') +
          (teach ? arrow(12,54,140,54) : '')
        : path('M0 12H152V108H0Z','ground') +
          [[24,41],[75,41],[126,41],[24,78],[75,78],[126,78]].map(([x,y]) =>
            `<circle cx="${x}" cy="${y}" r="12" class="surf-water surf-outline"/>`).join('')) +
      label(76, 133, teach ? (connected ? 'Lỗ rỗng nối thông' : 'Lỗ rỗng cô lập') : (connected ? 'B' : 'A')) + '</g>';
    return svg(teach ? 'So sánh lỗ rỗng cô lập với một đường lỗ rỗng nối xuyên qua mẫu.' :
      'Mẫu A có các hốc rời nhau. Mẫu B có một khe chạy xuyên qua mẫu.',
      panel(13, false) + panel(195, true), 143);
  }

  function waterSection(mode) {
    const karst = mode === 'karst';
    const ground = 'M9 42Q66 42 111 25Q148 8 180 37Q227 56 274 39Q316 25 351 50';
    const base = path(ground + 'V166H9Z','ground') + line(ground);
    if (karst) {
      return svg('Nước ở bề mặt thấm qua khe đá vôi, mở rộng khe thành hang và chảy ra suối.',
        base + line('M93 34L106 61L98 88L129 113Q165 139 223 112L270 91L296 47','a',6) +
        arrow(89,15,97,52) + arrow(166,124,215,115) + arrow(269,91,291,57) +
        label(179,71,'Limestone') + label(161,151,'Hang karst') + label(300,82,'Suối'), 172);
    }
    return svg('Mặt cắt có water table, aquifer và aquitard. Nước thấm từ mặt đất xuống và dòng ngầm chảy theo gradient thủy lực.',
      base + path('M9 84Q157 61 351 98V130H9Z','water',false) +
      path('M9 130H351V166H9Z','layer-c') + line('M9 84Q157 61 351 98','a',2,'5 5') +
      arrow(94,37,94,68) + arrow(152,108,232,108) +
      label(177,65,'Unsaturated zone') + label(341,82,'Water table','end') +
      label(73,112,'Aquifer') + label(180,153,'Aquitard'), 174);
  }

  register({
    id: 'surface-groundwater-paths',
    title: 'Porosity, Permeability & Karst',
    titleVi: 'Đá chứa nước và dẫn nước khác nhau thế nào?',
    conceptIds: ['porosity-permeability','aquifer-aquitard','water-table','karst-groundwater'],
    questionIds: ['5cebd5966b07','c27dadd7673a','cfa4c6c6cd1d','d5fcd8b56382','4c85ab77c854','ce33e85d17f6',
      '67b4193b4e58','c01729a3e042','38a94249ea75','ea49c0208442','60aadc689cae','d6ca25b5f99f'],
    type: 'comparison',
    estimatedStudySeconds: 33,
    study: [
      frame('Pore space', porePanels, 'Porosity đo phần thể tích là lỗ rỗng. Permeability đo mức dễ truyền nước qua lỗ rỗng nối thông hoặc khe nứt. Đất sét có thể nhiều lỗ rỗng nhỏ mà vẫn dẫn nước kém.'),
      frame('Aquifer & aquitard', () => waterSection('aquifer'), 'Nước thấm qua unsaturated zone. Trong sơ đồ aquifer không áp này, water table phân cách vùng chưa bão hòa và vùng bão hòa. Aquifer dẫn đủ nước để khai thác, còn aquitard cản dòng và có thể cho nước rò chậm. Dòng ngầm đi từ hydraulic head cao đến thấp.'),
      frame('Karst', () => waterSection('karst'), 'Nước hơi axit đi qua khe đá vôi → hòa tan calcite → khe mở rộng thành hang hoặc đường dẫn ngầm. Hố sụt có thể hình thành khi mái hang sập hoặc vật liệu phủ lún vào khe.'),
    ],
    recall: {
      prompt: 'Cùng chênh lệch áp suất từ trái sang phải, nước đi xuyên qua mẫu nào dễ hơn?',
      drawing: () => porePanels(false),
      choices: ['Mẫu A','Mẫu B'],
      answer: 1,
      concepts: ['porosity-permeability'],
      explanation: 'Mẫu B có khe nối xuyên qua mẫu, nên truyền nước dễ hơn các hốc cô lập của mẫu A.',
    },
  });

  function slope(mode) {
    const profiles = {
      fall: 'M15 40H105L122 127H345',
      slide: 'M15 29H83L245 119H345',
      slump: 'M15 28H85Q136 33 195 86Q235 119 345 120',
      flow: 'M15 31Q99 24 140 66Q181 113 345 125',
      creep: 'M15 32Q155 45 345 128',
      wet: 'M15 37Q151 41 234 109H345',
    };
    const details = {
      fall: path('M111 42L132 39L143 49L132 60L120 58Z','layer-c') +
        arrow(142,63,161,111,'b') + path('M132 127L146 118L174 121L191 127Z','layer-c'),
      slide: line('M83 46L251 132','b',2,'5 5') +
        path('M115 48L180 84L165 110L104 76Z','layer-a') + arrow(185,82,228,106,'b'),
      slump: line('M86 30Q96 134 222 103','b',2,'5 5') +
        path('M98 43Q134 49 180 80L203 103Q113 118 98 43Z','layer-a') +
        line('M141 47Q136 72 165 88','b',3) + arrow(156,83,166,90,'b'),
      flow: path('M121 58Q159 71 186 92Q224 109 280 112L320 126Q238 135 193 112Q148 88 121 58Z','layer-c') +
        arrow(162,82,190,103,'b') + arrow(216,110,258,121,'b') + arrow(271,121,308,125,'b'),
      creep: line('M132 56Q137 47 127 20M204 78Q208 64 200 40M274 102Q277 86 269 66','ink',3) +
        arrow(119,63,135,68,'b') + arrow(192,85,207,92,'b') + arrow(261,108,277,114,'b'),
      wet: arrow(100,15,112,56) + arrow(158,27,169,69) + arrow(217,43,225,87) +
        line('M106 67Q182 78 239 116','a',2,'4 5') + arrow(177,78,236,104,'b'),
    };
    const descriptions = {
      fall: 'Một mảnh đá tách khỏi vách dốc và đi qua không khí.',
      slide: 'Một khối còn nguyên hình dạng trượt dọc mặt gần phẳng.',
      slump: 'Một khối đất di chuyển trên mặt trượt cong lõm lên và xoay.',
      flow: 'Hỗn hợp đất đá trải dài theo sườn và đổi hình dạng.',
      creep: 'Cọc và thân cây cong trên sườn, với mũi tên dịch chuyển ngắn.',
      wet: 'Nước thấm xuống đất trên một sườn dốc.',
    };
    return svg(descriptions[mode], path(profiles[mode] + 'V151H15Z','ground') + details[mode], 156);
  }

  register({
    id: 'surface-mass-movement',
    title: 'Mass Movement: Fall, Slide, Flow & Creep',
    titleVi: 'Nhận diện cách đất đá di chuyển trên sườn dốc',
    conceptIds: ['mass-movement-types','slope-stability'],
    questionIds: ['c9d97b7f0b97','2883cb62247d','4c173aa32988','de721f90d8e9','4cc82edfd0b0',
      '0dd8730ea6e5','f28257b1f230','dd82ad6206e3','58d89259308a'],
    type: 'comparison',
    estimatedStudySeconds: 48,
    study: [
      frame('Fall', () => slope('fall'), 'Weathering phá đá tại chỗ. Mass wasting làm vật liệu dịch xuống dốc do gravity. Với rockfall, mảnh đá di chuyển chủ yếu qua không khí rồi có thể nảy hoặc lăn.'),
      frame('Translational slide', () => slope('slide'), 'Khối đất đá trượt trên mặt phá hủy gần phẳng, với ít xoay. Hãy nhìn mặt trượt để phân biệt với slump.'),
      frame('Slump', () => slope('slump'), 'Rotational slide có mặt trượt cong lõm lên. Khối vừa trượt vừa xoay, có thể nghiêng ngược ở gần đỉnh.'),
      frame('Debris flow', () => slope('flow'), 'Hỗn hợp nước và đất đá biến dạng khi chảy xuống sườn, thường tập trung trong khe hoặc lòng dẫn.'),
      frame('Creep', () => slope('creep'), 'Đất đá dịch chuyển rất chậm. Cọc nghiêng hoặc thân cây cong có thể ghi lại dịch chuyển tích lũy.'),
      frame('Sườn ngấm nước', () => slope('wet'), 'Nước thấm có thể làm tăng áp lực nước lỗ rỗng → giảm ứng suất hữu hiệu → giảm sức kháng trượt. Sườn dốc hơn thường tăng thành phần trọng lực kéo xuống dốc.'),
    ],
    recall: {
      prompt: 'Một khối đất dịch xuống dốc. Dạng chuyển động trong mặt cắt là gì?',
      drawing: () => slope('slump'),
      choices: ['Translational slide','Debris flow','Slump'],
      answer: 2,
      concepts: ['mass-movement-types'],
      explanation: 'Slump là trượt xoay trên một mặt trượt cong lõm lên.',
    },
  });

  function stress() {
    return svg('Compression ép hai đầu vào, tension kéo hai đầu ra, shear đẩy hai cạnh song song theo hai chiều.',
      [10,130,250].map((x,i) => `<g transform="translate(${x} 0)">` +
        path('M22 37H77V81H22Z','ground') +
        [arrow(1,59,20,59)+arrow(98,59,79,59),
         arrow(20,59,1,59)+arrow(79,59,98,59),
         arrow(26,26,74,26)+arrow(74,93,26,93)][i] +
        label(49,116,['Compression','Tension','Shear'][i]) + '</g>').join(''), 125);
  }

  function strikeDip() {
    const body = path('M42 44L213 44L315 122H144Z','layer-a') +
      line('M42 44H213','a',4) + arrow(122,44,202,104,'b') +
      line('M122 44L202 69','ink',1.5,'4 5') +
      line('M159 56Q157 63 152 66','ink',1.5) +
      label(102,31,'Strike') + label(248,98,'Dip direction') +
      label(235,60,'Ngang') + label(176,74,'θ');
    return svg('Mặt lớp nghiêng. Strike là đường nằm ngang trên mặt lớp. Dip chỉ hướng dốc nhất, vuông góc với strike trong thực tế. Góc theta đo với phương ngang.',body,134);
  }

  function dipFault(isReverse) {
    const band = (d, fill) => path(d,fill);
    const shift = isReverse ? 0 : 29;
    const left = isReverse ? 29 : 0;
    const offset = [31,63,95,128];
    const boundaryX = y => 142 + y * .39;
    const sides = offset.slice(0,3).map((y,i) => {
      const b = offset[i+1];
      const tint = ['layer-a','layer-b','layer-c'][i];
      return band(`M16 ${y+left}H${boundaryX(y+left)}L${boundaryX(b+left)} ${b+left}H16Z`,tint) +
        band(`M${boundaryX(y+shift)} ${y+shift}H344V${b+shift}H${boundaryX(b+shift)}Z`,tint);
    }).join('');
    return svg(isReverse ? 'Mặt nghiêng dốc sang phải. Khối bên phải nằm trên mặt trượt và đã đi lên.' :
      'Mặt nghiêng dốc sang phải. Khối bên phải nằm trên mặt trượt và đã đi xuống.',
      sides + line(`M${boundaryX(16)} 16L${boundaryX(160)} 160`,'ink',3) +
      (isReverse ? arrow(232,101,216,62,'b') : arrow(211,65,227,104,'b')) +
      label(279,shift + 22,'Hanging wall'), 165);
  }

  function strikeSlip() {
    return svg('Nhìn từ trên. Một đường mốc bị dịch ngang qua đứt gãy, hai khối dịch song song với đường đứt gãy.',
      path('M20 18H180V124H20Z','layer-a') + path('M180 18H339V124H180Z','layer-a') +
      line('M32 64H180M180 88H327','ink',4) + line('M180 12V130','ink',2,'7 4') +
      arrow(159,95,159,72,'b') + arrow(200,57,200,80,'b') + label(181,151,'Nhìn từ trên'), 158);
  }

  function foldPair(teach = true) {
    const fold = (offset, inverted) => {
      const edge = inverted ? 39 : 70;
      const center = inverted ? 69 : 39;
      const control = 2 * center - edge;
      const band = (i, fill) => {
        const y = edge + i * 20;
        const bend = control + i * 20;
        const top = `M5 ${y}Q82 ${bend} 159 ${y}`;
        const bottom = i === 2 ? 'V143H5Z' : `V${y+20}Q82 ${bend+20} 5 ${y+20}Z`;
        return path(top + bottom, fill);
      };
      return `<g transform="translate(${offset} -66)">` +
        band(0,'layer-a') + band(1,'layer-b') + band(2,'layer-c') +
        '<rect x="0" y="66" width="165" height="20" class="surf-mask"/>' +
        line('M5 86H159','ink',1.6) + line('M82 88V146','ink',1.2,'4 4') + '</g>' +
        label(offset + 82,99,teach ? (inverted ? 'Syncline' : 'Anticline') : (inverted ? 'B' : 'A'));
    };
    const shape = 'Mặt cắt qua hai nếp uốn đã bị xói ngang. Vết lớp bên trái cong lồi lên. Vết lớp bên phải cong lõm xuống.';
    return svg(shape, fold(10,false) + fold(190,true), 105);
  }

  register({
    id: 'surface-structures-and-stress',
    title: 'Stress, Strike & Dip, Faults and Folds',
    titleVi: 'Dùng hình học để đọc cấu trúc đá',
    conceptIds: ['stress-types','strike-dip','normal-reverse-fault','strike-slip-fault','fold-core-age'],
    questionIds: ['33e70ccb1299','f863dfe5d463','4b0641840f74','fb2bc729a7bd','ed92f354efd4',
      '6e043e0b066c','5a5b5749d521','58c2d11edbc2','8e9aedf0a3b2','53d54e00999d','fe08b9e33095',
      '9561e67529ad','068c9f2fe23f','15c1d2a87842','a8a9cbdae163','d83301d9132a','df7e4a953037'],
    type: 'model',
    estimatedStudySeconds: 61,
    study: [
      frame('Stress', stress, 'Compression ép ngắn, tension kéo dài, shear làm hai phần trượt tương đối. Đây là differential stress. Uniform stress tác dụng đều theo mọi hướng.'),
      frame('Strike & dip', strikeDip, 'Strike là giao tuyến của mặt lớp với mặt phẳng ngang. Dip direction là hướng dốc nhất, vuông góc với strike ngoài thực địa. Dip angle là góc θ giữa hướng dốc nhất và phương ngang.'),
      frame('Normal fault', () => dipFault(false), 'Tension thường tạo normal fault. Xác định hanging wall là khối nằm trên mặt đứt gãy nghiêng. Khối đó đi xuống tương đối so với footwall.'),
      frame('Reverse fault', () => dipFault(true), 'Compression thường tạo reverse fault. Hanging wall đi lên tương đối so với footwall. Thrust là reverse fault góc dốc nhỏ.'),
      frame('Strike-slip', strikeSlip, 'Hai khối dịch ngang, song song với strike của đứt gãy. Dấu hiệu nhìn từ trên là đường mốc bị dịch ngang hai bên.'),
      frame('Anticline & syncline', foldPair, 'Uốn dẻo làm lớp cong. Ở nếp chưa đảo, anticline lồi lên và có lớp cổ hơn ở lõi. Syncline lõm xuống và có lớp trẻ hơn ở lõi. Nếu lớp bị đảo, cần kiểm tra tuổi lớp để đặt tên.'),
    ],
    recall: {
      prompt: 'Các lớp ở cả hai nếp uốn còn đúng chiều địa tầng. Nếp nào có lớp cổ hơn ở lõi so với hai cánh?',
      drawing: () => foldPair(false),
      choices: ['Nếp A','Nếp B','Cả A và B'],
      answer: 0,
      concepts: ['fold-core-age'],
      explanation: 'Nếp A là anticline. Hai cánh dốc ra khỏi trục và lớp cổ hơn nằm ở lõi.',
    },
  });

  function datedSection() {
    return svg('Mặt cắt với lớp A dưới lớp B. Đường F cắt và làm lệch A, B. Lớp C phủ liên tục lên trên cả hai khối.',
      path('M18 80H185L174 111H18Z','layer-b') + path('M18 111H174L160 151H18Z','layer-a') +
      path('M185 80H342V124H169Z','layer-b') + path('M169 124H342V151H160Z','layer-a') +
      line('M185 80L160 151','ink',3) + path('M18 50H342V80H18Z','layer-c') +
      label(69,138,'A') + label(69,101,'B') + label(69,71,'C') +
      label(236,105,'F') + arrow(222,101,177,102,'ink'), 159);
  }

  function tiltedBeds() {
    return svg('Các lớp trầm tích ban đầu nằm gần ngang. Ở mặt cắt thứ hai, cả tập lớp đã nghiêng.',
      [0,1,2].map(i => {
        const y = 47 + i * 19;
        const fill = ['layer-a','layer-b','layer-c'][i];
        return path(`M16 ${y}H135V${y+19}H16Z`,fill) +
          path(`M219 ${y-11}L342 ${y+18}V${y+37}L219 ${y+8}Z`,fill);
      }).join('') + arrow(150,79,207,79,'ink') +
      label(75,132,'Lắng đọng') + label(278,145,'Biến dạng'), 154);
  }

  function valley() {
    return svg('Hai vách thung lũng để lộ ba lớp trầm tích trùng cao độ và có cùng đặc điểm ở hai bên.',
      [0,1,2].map(i => {
        const y = 46 + i * 25;
        const start = 135 + i * 9;
        const end = 225 - i * 9;
        const fill = ['layer-a','layer-b','layer-c'][i];
        return path(`M18 ${y}H${start}L${start+9} ${y+25}H18Z`,fill) +
          path(`M${end} ${y}H342V${y+25}H${end-9}Z`,fill) +
          line(`M${start} ${y}H${end}`,'a',1.5,'5 4');
      }).join('') + label(181,29,'Thung lũng'), 132);
  }

  function isotopeClue() {
    return svg('Trong hệ kín minh họa, lượng đồng vị mẹ giảm và lượng đồng vị con do phân rã tăng theo thời gian.',
      line('M40 18V117H327','ink',1.4) +
      line('M44 24Q112 80 232 101L310 107','a',3) +
      line('M44 113Q117 58 231 38L310 32','b',3) +
      label(326,24,'Con','end') + label(326,105,'Mẹ','end') +
      label(327,139,'Thời gian','end'), 146);
  }

  register({
    id: 'surface-relative-age-section',
    title: 'Relative vs Absolute Age: Reading a Cross-section',
    titleVi: 'Đọc lịch sử địa chất từ mặt cắt',
    conceptIds: ['superposition','original-horizontality','lateral-continuity','cross-cutting','relative-absolute-age'],
    questionIds: ['1d86f0c2bd7c','77f4d1f3c3af','b80648620ce0','8b11191df295','13f46b7caa54',
      'ece2ace90189','677791943f57','8c826e4536e2','d070bb41981a','22c8c0934e94','81821cf4a2cf',
      'a82b332006b0','0a49b54b8853','d61a7ac32031','f976ef7e9db7','a51fc747bf21',
      'f0cf64a437c8','ab0fe2dd7d9d','f80ffb817329','8ee063e58a53','91644ca0b77e','49856e26fb6a',
      '739c2afec22f','8c470f607beb'],
    type: 'model',
    estimatedStudySeconds: 49,
    study: [
      frame('Superposition & cross-cutting', datedSection, 'Đọc từ cổ đến trẻ. A nằm dưới B trong tập lớp chưa đảo. F cắt cả A và B nên trẻ hơn chúng. C phủ qua chỗ đứt gãy và không bị lệch trong mặt cắt này, nên trẻ hơn pha dịch chuyển F.'),
      frame('Original horizontality', tiltedBeds, 'Phần lớn lớp trầm tích tích tụ gần ngang. Cả tập lớp đồng loạt nghiêng gợi ý biến dạng sau lắng đọng. Các cấu trúc lắng đọng dốc như cross-bedding vẫn có thể xuất hiện bên trong một lớp.'),
      frame('Lateral continuity', valley, 'Lớp có thể trải liên tục trước khi một thung lũng xẻ qua. So sánh tập lớp, thành phần và dấu mốc ở hai vách để nối lại. Lớp có thể mỏng dần, đổi tướng, bị xói hoặc dịch qua fault.'),
      frame('Absolute age', isotopeClue, 'Relative dating xếp thứ tự dựa vào quan hệ lớp hoặc hóa thạch chỉ thị. Radiometric dating là một cách đo absolute age. Tỉ lệ đồng vị và tốc độ phân rã cho phép ước tính tuổi bằng số. Khoáng vật cần giữ hệ đồng vị đủ kín sau sự kiện được định tuổi. Tuổi thường gắn với một sự kiện, ví dụ thời điểm zircon kết tinh.'),
    ],
    recall: {
      prompt: 'Tập lớp trong mặt cắt chưa bị đảo. Xếp A, B, lần dịch chuyển F và C từ cổ đến trẻ.',
      drawing: datedSection,
      choices: ['A → F → B → C','C → F → B → A','A → B → C → F','A → B → F → C'],
      answer: 3,
      concepts: ['superposition','cross-cutting'],
      explanation: 'A cổ hơn B theo superposition. F làm lệch cả hai. C phủ liên tục qua F nên lắng đọng sau lần dịch chuyển này.',
    },
  });

  function unconformity(mode, teach = true) {
    const wavy = 'M16 68Q68 56 107 71T194 66T278 73T344 66';
    const flat = 'M16 69H344';
    const angular = 'M16 69Q64 60 112 69T202 68T287 69T344 69';
    const seam = { angular, nonconformity: wavy, disconformity: wavy, paraconformity: flat }[mode];
    const upper = path('M16 19H344V42H16Z','layer-a') +
      path(seam + 'V42H16Z','layer-b');
    const lower = {
      angular: path('M16 42H344V147H16Z','layer-c') +
        path('M20 61H68L263 147H204ZM118 61H163L344 130V147H326ZM211 61H258L344 96V118Z','layer-a'),
      nonconformity: path('M16 62H344V147H16Z','ground') +
        line('M43 100L49 108L55 100M96 126L102 133L109 125M151 107L157 115L164 107M214 124L222 132L230 123M270 102L278 110L286 102M310 123L318 130L325 122','ink',1.4),
      disconformity: path('M16 62H344V110H16Z','layer-c') + path('M16 110H344V147H16Z','layer-a'),
      paraconformity: path('M16 69H344V110H16Z','layer-c') + path('M16 110H344V147H16Z','layer-a'),
    };
    const description = {
      angular: 'Các lớp dưới nghiêng và bị cắt cụt tại mặt X. Các lớp trên nằm ngang.',
      nonconformity: 'Các lớp trầm tích phủ lên tầng đá kết tinh bên dưới.',
      disconformity: 'Các lớp trầm tích trên và dưới song song. Mặt tiếp xúc gồ ghề và cắt vào lớp dưới.',
      paraconformity: 'Các lớp trầm tích song song. Mặt tiếp xúc gần phẳng.',
    }[mode];
    return svg(description, lower[mode] + upper + line(seam,'b',2.8,mode === 'paraconformity' ? '6 4' : '') +
      (teach ? '' : label(12,56,'X','start') + arrow(27,57,37,66,'ink')), 154);
  }

  register({
    id: 'surface-unconformity-types',
    title: 'Unconformities: Reading the Missing Time',
    titleVi: 'Nhận ra khoảng thời gian mất dấu giữa hai tập đá',
    conceptIds: ['unconformity-hiatus','angular-unconformity','nonconformity','parallel-unconformities'],
    questionIds: ['03375fe2b8a3','3d446682b671','4c62d2be9477','73699fd5f165','af6edc90866e',
      'c69e15b4c66f','d139ac71bbdc','c2c8cec085dd'],
    type: 'comparison',
    estimatedStudySeconds: 40,
    study: [
      frame('Angular unconformity', () => unconformity('angular'), 'Tập lớp cũ lắng đọng → nghiêng hoặc uốn → xói cắt đầu lớp → tập lớp mới phủ lên. Hai tập lớp tạo góc tại tiếp xúc.'),
      frame('Nonconformity', () => unconformity('nonconformity'), 'Trầm tích phủ lên mặt xói mòn của đá magma xâm nhập hoặc đá biến chất. Nhận dạng đá nền trước khi xét góc của các lớp trên.'),
      frame('Disconformity', () => unconformity('disconformity'), 'Hai tập trầm tích có lớp song song. Mặt xói mòn ở giữa là dấu hiệu một khoảng khuyết trong hồ sơ địa chất.'),
      frame('Paraconformity', () => unconformity('paraconformity'), 'Hai tập trầm tích song song và mặt tiếp xúc trông như mặt lớp thông thường. Hóa thạch chỉ thị hoặc tuổi đo được cho thấy có một khoảng thời gian bị thiếu.'),
    ],
    recall: {
      prompt: 'Sau một khoảng ngừng lắng đọng và xói mòn, các lớp mới phủ qua mặt X. Mặt X thuộc loại nào?',
      drawing: () => unconformity('angular', false),
      choices: ['Disconformity','Angular unconformity','Nonconformity'],
      answer: 1,
      concepts: ['angular-unconformity'],
      explanation: 'Đây là angular unconformity. Mặt X cắt cụt các lớp trầm tích nghiêng bên dưới, còn các lớp phía trên gần ngang.',
    },
  });

  function timeRows(items) {
    return '<dl class="surf-time">' + items.map(([group,detail]) =>
      `<div><dt>${group}</dt><dd>${detail}</dd></div>`).join('') + '</dl>';
  }

  function timeClue() {
    return svg('Trục thời gian theo thứ tự từ cổ đến trẻ, gồm Triassic, Jurassic và Cretaceous.',
      arrow(26,78,332,78,'ink') +
      [60,173,284].map((x,i) => line(`M${x} 71V85`,'a',3) +
        label(x,62,['Triassic','Jurassic','Cretaceous'][i])).join('') +
      label(30,107,'Cổ','start') + label(328,107,'Trẻ','end'), 123);
  }

  register({
    id: 'surface-geologic-time',
    title: 'Geologic Time: Eon, Era & Period',
    titleVi: 'Xác định eon, era và period theo thứ tự',
    conceptIds: ['geologic-time-hierarchy','precambrian-eons','phanerozoic-eras'],
    questionIds: ['bf5bcad00521','1990229faa4f','f4a5b1d36110','94e7558a4729','cdd58044736c',
      '17ee5e37734d','0bdf45e4ef8c','459a2bba0d73','6c3733008e1f','8a0a8116e03d','64c2051c5145',
      '2444c4715818','92c45bdcbeea','d6119ff6d92b','27c3920e931d','17859d72448f'],
    type: 'model',
    estimatedStudySeconds: 37,
    study: [
      frame('Eon → Era → Period', () => timeRows([
        ['Precambrian','Hadean → Archean → Proterozoic'],
        ['Phanerozoic Eon','Paleozoic → Mesozoic → Cenozoic'],
      ]), 'Đọc từ cổ đến trẻ. Eon chứa era, era chứa period. Precambrian là tên chung cho ba eon trước Phanerozoic.'),
      frame('Precambrian', () => timeRows([
        ['Các eon','Hadean → Archean → Proterozoic'],
        ['Các era của Proterozoic','Paleoproterozoic → Mesoproterozoic → Neoproterozoic'],
      ]), 'Trong Proterozoic, Paleo- chỉ sớm, Meso- chỉ giữa, Neo- chỉ muộn.'),
      frame('Phanerozoic', () => timeRows([
        ['Paleozoic','Cambrian → Ordovician → Silurian → Devonian → Carboniferous → Permian'],
        ['Mesozoic','Triassic → Jurassic → Cretaceous'],
        ['Cenozoic','Paleogene → Neogene → Quaternary'],
      ]), 'Cambrian mở đầu Paleozoic. Cretaceous kết thúc Mesozoic. Quaternary là period trẻ nhất của Cenozoic.'),
    ],
    recall: {
      prompt: 'Ba period trên trục thuộc cùng era nào?',
      drawing: timeClue,
      choices: ['Paleozoic','Mesozoic','Cenozoic'],
      answer: 1,
      concepts: ['geologic-time-hierarchy','phanerozoic-eras'],
      explanation: 'Triassic, Jurassic và Cretaceous lần lượt là ba period của Mesozoic Era trong Phanerozoic Eon.',
    },
  });
})();
