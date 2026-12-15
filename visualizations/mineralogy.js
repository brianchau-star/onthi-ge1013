(() => {
  'use strict';

  VIZ.css('mineralogy', `
    .viz-mineralogy {
      --min-blue: color-mix(in srgb, var(--v-a) 10%, var(--v-bg));
      --min-orange: color-mix(in srgb, var(--v-b) 12%, var(--v-bg));
      --min-panel: color-mix(in srgb, var(--v-ink) 4%, var(--v-bg));
      display: grid;
      gap: 10px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .viz-mineralogy p, .viz-mineralogy h4, .viz-mineralogy ol,
    .viz-mineralogy ul, .viz-mineralogy figure { margin: 0; }
    .viz-mineralogy .min-kicker { font-weight: 700; }
    .viz-mineralogy .min-grid { display: grid; gap: 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .viz-mineralogy .min-card {
      min-width: 0;
      padding: 9px 11px;
      border: 1px solid var(--v-line);
      border-radius: 10px;
      background: var(--min-panel);
    }
    .viz-mineralogy .min-card h4 { margin-bottom: 3px; font-size: inherit; }
    .viz-mineralogy .min-blue { background: var(--min-blue); }
    .viz-mineralogy .min-orange { background: var(--min-orange); }
    .viz-mineralogy .min-note {
      border-inline-start: 3px solid var(--v-a);
      padding: 5px 10px;
      background: var(--min-blue);
      border-radius: 0 6px 6px 0;
    }
    .viz-mineralogy .min-ranks {
      list-style: none;
      padding: 0;
      display: grid;
      gap: 4px;
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
    .viz-mineralogy .min-ranks li {
      display: flex;
      flex-wrap: wrap;
      gap: 0 5px;
      align-items: baseline;
      padding: 4px 6px;
      border-radius: 6px;
      background: var(--min-panel);
      font-size: 12px;
    }
    .viz-mineralogy .min-ranks b { display: inline-block; min-width: 1.1em; color: var(--v-a); }
    .viz-mineralogy .min-lattice { width: 132px; margin: 2px auto 5px; color: var(--v-a); }
    .viz-mineralogy .min-lattice.min-layered { color: var(--v-b); }
    .viz-mineralogy .min-rate { display: grid; gap: 2px; }
    .viz-mineralogy .min-rate input { width: 100%; margin: 0; min-height: 30px; accent-color: var(--v-a); }
    .viz-mineralogy .min-rate-labels { display: flex; justify-content: space-between; gap: 4px; }
    .viz-mineralogy .min-texture {
      width: 100%;
      max-width: 240px;
      margin: 5px auto;
      background: var(--min-panel);
      border: 1px solid var(--v-line);
      border-radius: 6px;
      color: var(--v-a);
    }
    .viz-mineralogy .min-grain { fill: currentColor; opacity: .6; }
    .viz-mineralogy .min-grain-alt { fill: var(--v-b); opacity: .8; }
    .viz-mineralogy .min-glass { fill: none; stroke: currentColor; opacity: .45; }
    .viz-mineralogy .min-matrix { width: 100%; table-layout: fixed; border-spacing: 4px; }
    .viz-mineralogy .min-matrix th, .viz-mineralogy .min-matrix td {
      padding: 5px 6px;
      border-radius: 6px;
      text-align: start;
      vertical-align: top;
    }
    .viz-mineralogy .min-matrix th[scope="row"] { width: 32%; background: var(--min-panel); }
    .viz-mineralogy .min-matrix th:first-child { width: 32%; }
    .viz-mineralogy .min-routes { display: grid; gap: 6px; list-style: none; padding: 0; }
    .viz-mineralogy .min-route {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr) minmax(0, 1fr);
      gap: 5px;
      align-items: stretch;
    }
    .viz-mineralogy .min-node, .viz-mineralogy .min-process {
      display: grid;
      align-content: center;
      border-radius: 6px;
      padding: 5px 6px;
      text-align: center;
    }
    .viz-mineralogy .min-node { background: var(--min-panel); font-weight: 650; }
    .viz-mineralogy .min-node[data-rock="igneous"] { background: var(--min-orange); }
    .viz-mineralogy .min-node[data-rock="sedimentary"] { background: var(--min-blue); }
    .viz-mineralogy .min-node[data-rock="metamorphic"] {
      background: color-mix(in srgb, var(--v-rock) 18%, var(--v-bg));
    }
    .viz-mineralogy .min-process {
      font-size: 12px;
      border-block-end: 1px solid var(--v-line);
    }
    .viz-mineralogy .min-process span { font-size: 17px; line-height: 1; color: var(--v-a); }
    .viz-mineralogy .min-options { display: grid; gap: 5px; justify-items: stretch; }
    .viz-mineralogy .min-options button { min-height: 44px; text-align: start; }
    .viz-mineralogy .min-options button:hover { background: var(--min-blue); }
    .viz-mineralogy .min-options button:focus-visible { outline: 2px solid var(--v-a); outline-offset: -2px; }
    .viz-mineralogy .min-result { border-inline-start: 3px solid var(--v-ok); padding: 6px 10px; }
    .viz-mineralogy .min-result[data-correct="false"] { border-color: var(--v-bad); }
    @media (max-width: 500px) {
      .viz-mineralogy .min-ranks { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .viz-mineralogy .min-route { grid-template-columns: minmax(0, 25fr) minmax(0, 37fr) minmax(0, 38fr); }
      .viz-mineralogy .min-node { padding-inline: 4px; }
    }
  `);

  function register(meta, study, recall) {
    VIZ.register({
      ...meta,
      topic: 'mineralogy',
      supportsRecall: true,
      leaksAnswers: true,
      mount(el, ctx) {
        const root = document.createElement('section');
        root.className = 'viz-mineralogy';
        el.append(root);
        const cleanup = [];
        let answered = false;
        let destroyed = false;
        const listen = (target, type, listener) => {
          target.addEventListener(type, listener);
          cleanup.push(() => target.removeEventListener(type, listener));
        };

        if (ctx.mode === 'recall') {
          root.innerHTML = `<p class="min-kicker">${recall.prompt}</p>
            <div class="min-options" role="group" aria-label="Phương án trả lời">
              ${recall.choices.map(choice => `<button type="button">${choice}</button>`).join('')}
            </div>`;
          const options = [...root.querySelectorAll('button')];
          options.forEach((button, index) => listen(button, 'click', () => {
            if (answered || destroyed) return;
            answered = true;
            const correct = index === recall.answer;
            options.forEach(option => { option.disabled = true; });
            ctx.onRecall({
              vizId: meta.id,
              correct,
              conceptIds: meta.conceptIds,
              detail: recall.detail,
            });
            if (destroyed) return;
            root.innerHTML = `<p class="min-result" data-correct="${correct}" tabindex="-1">
              <strong>${correct ? 'Đúng.' : 'Chưa đúng.'}</strong> ${recall.detail}
              </p><div class="min-study viz-mineralogy"></div>`;
            study(root.querySelector('.min-study'), listen);
            root.querySelector('.min-result').focus();
          }));
        } else {
          study(root, listen);
        }

        return {
          destroy() {
            destroyed = true;
            cleanup.forEach(remove => remove());
            root.remove();
          },
        };
      },
    });
  }

  register({
    id: 'min-mohs-scratch-order',
    title: 'Mohs Scale and Scratch Resistance',
    titleVi: 'Đọc thứ hạng Mohs qua vết xước',
    conceptIds: ['min.mohs-ordinal', 'min.scratch-resistance'],
    questionIds: [
      '7f9746b7cc95', '7ebe44d94589', 'd07ec34e204d', 'e2bb2f1c0bc5',
      'c393fc1150d9', 'fdaca24f10c2', '6c88db2deb4d', '0e6eae41c5b6',
      '60fb0f7018b5', '2b065091ea2f', '89a9ce755f41', 'a65afc224cba',
      '046420a45674', '7633e84d3327', '40eaa6e0fd9b', 'f1838fe1379c',
      'f2e30e01834b', '499c6a26a07f', 'c834abd37913', '86d19dfa9f10',
      '1a99aeede720', '6b7c0189fe37', '8062b18a5ef0', '8adf5befc1aa',
      'eee613a0e7ed', 'f1ef7e5b5cfa', '2ace6e2ed49c', '7652b48f722b',
      '97e1ed68e6dd', 'c29442c721af', 'e336e6b726d1', '23e12a4e4200',
      '96b0701e7875', '9c9ddc09c1d3', 'b0106d10d36d', 'ceca4979164c',
      '540a424e3fcb', 'cb11fda9635e',
    ],
    type: 'comparison',
    estimatedStudySeconds: 22,
  }, area => {
    const standards = ['Talc', 'Gypsum', 'Calcite', 'Fluorite', 'Apatite',
      'Orthoclase', 'Quartz', 'Topaz', 'Corundum', 'Diamond'];
    area.innerHTML = `
      <p class="min-kicker">A tạo rãnh xước trên B → A cứng hơn B.</p>
      <ol class="min-ranks" aria-label="Mười khoáng vật chuẩn theo thứ hạng Mohs">
        ${standards.map((name, index) => `<li><b>${index + 1}</b> ${name}</li>`).join('')}
      </ol>
      <p class="min-note"><strong>Ordinal scale.</strong> Các số biểu thị thứ hạng. Khoảng cách giữa các bậc không đều. Diamond (10) xước Talc (1), nhưng 10 ÷ 1 không cho biết Diamond cứng gấp bao nhiêu lần.</p>
      <p class="viz-caption">Mẫu xước được Calcite (3) và bị Quartz (7) xước → độ cứng Mohs nằm giữa 3 và 7.</p>`;
  }, {
    prompt: 'Mẫu X xước được Calcite (3) và bị Quartz (7) xước. Kết luận nào rút ra được?',
    choices: ['X có độ cứng Mohs đúng bằng 5.', 'Độ cứng Mohs của X nằm giữa 3 và 7.', 'Quartz cứng gấp 7/3 lần Calcite.'],
    answer: 1,
    detail: 'Hai phép thử kẹp thứ hạng của X giữa 3 và 7. Mohs chỉ cho biết thứ tự xước.',
  });

  register({
    id: 'min-identification-tests',
    title: 'Mineral Identification Tests',
    titleVi: 'Chọn phép thử để nhận diện khoáng vật',
    conceptIds: ['min.mineral-definition', 'min.streak-vs-color', 'min.cleavage', 'min.acid-test'],
    questionIds: [
      '06c91fc27b72', 'f082836dc8dc', '6ef59f454c3b', '0c6559c59bfc',
      'cae8ced02054', '3932f4139c2a', '51ad73becd4e', '3ff607864a94',
      '7067d5f9d8e4', '1cfa3bd2d0a6', '2583e6f028c0', 'de15f9465e24',
      'b9384ee449fc', '58043d93a30a', '67cd8037bca8', 'f9df9084df38',
      'e0c0a6157dfe', 'a2ba53b0b0e9', 'ce31a357b4e0', 'c46965df0dd8', '985981b77d6e',
    ],
    type: 'comparison',
    estimatedStudySeconds: 25,
  }, area => {
    area.innerHTML = `
      <p><strong>Mineral</strong> là chất rắn vô cơ tự nhiên, có cấu trúc tinh thể và thành phần hoá học xác định trong một phạm vi.</p>
      <div class="min-grid">
        <article class="min-card min-blue">
          <h4>Streak · màu bột</h4>
          <p>Chà khoáng vật trên sứ không men. Với đá hỗn hợp, chọn hạt cần thử. Hai hạt trông giống nhau vẫn có thể cho màu bột khác nhau.</p>
        </article>
        <article class="min-card min-blue">
          <h4>Hardness · khả năng chống xước</h4>
          <p>So vết xước với khoáng vật chuẩn. Halite chỉ khoảng 2–2,5 Mohs.</p>
        </article>
        <article class="min-card min-orange">
          <h4>Cleavage · mặt cát khai</h4>
          <p>Khoáng vật tách theo mặt yếu của mạng tinh thể. Mica tách thành lá theo 1 hướng. Calcite có 3 hướng, góc khác 90°.</p>
        </article>
        <article class="min-card min-orange">
          <h4>Acid test · sủi bọt</h4>
          <p>Calcite gặp HCl loãng giải phóng CO₂. Halite không sủi bọt kiểu này.</p>
        </article>
      </div>
      <p class="viz-caption">Ghép nhiều dấu hiệu. Color dễ đổi vì tạp chất hoặc biến đổi bề mặt. Luster mô tả cách bề mặt phản xạ ánh sáng. Specific gravity so độ nặng ở cùng thể tích.</p>`;
  }, {
    prompt: 'Hai mẫu đều nhạt màu. Mẫu X sủi bọt với acid loãng và có ba hướng cát khai tạo góc khác 90°. X phù hợp với khoáng vật nào?',
    choices: ['Halite', 'Mica', 'Calcite'],
    answer: 2,
    detail: 'Calcite sủi bọt CO₂ và có ba hướng cát khai không vuông góc.',
  });

  register({
    id: 'min-crystal-polymorphs',
    title: 'Polymorphs and Crystal Structure',
    titleVi: 'So sánh các cặp khoáng vật',
    conceptIds: ['min.polymorphs', 'min.diamond-graphite', 'min.calcite-aragonite', 'min.trace-impurities'],
    questionIds: [
      'd104ad71bb44', 'c80881e53160', 'a8a808b8f804', '7f97d0893205',
      '22fdb672d2c7', '483f8522c59b', 'f369964ccfdb', '5b4df06521d2',
      '3e11bd3e4ab3', '2a5d21760716', '3c32b4f83126', '5c2b64d006ff',
      '8e0cd410482a', '84e11d4f2eea', '6d4295d425b0', '99a09ae7e130',
    ],
    type: 'comparison',
    estimatedStudySeconds: 27,
  }, area => {
    area.innerHTML = `
      <p class="min-kicker">Polymorphs có cùng thành phần hoá học và khác cách sắp xếp nguyên tử.</p>
      <div class="min-grid">
        <figure class="min-card min-blue">
          <h4>Diamond · C</h4>
          <svg class="min-lattice" viewBox="0 0 132 80" aria-hidden="true">
            <path d="M66 42 L66 13 M66 42 L25 58 M66 42 L107 48" stroke="currentColor" stroke-width="3" fill="none"/>
            <path d="M66 42 L86 68" stroke="currentColor" stroke-width="3" stroke-dasharray="3 3" fill="none"/>
            <g fill="currentColor"><circle cx="66" cy="42" r="6"/><circle cx="66" cy="13" r="5"/><circle cx="25" cy="58" r="5"/><circle cx="107" cy="48" r="5"/><circle cx="86" cy="68" r="5"/></g>
          </svg>
          <figcaption>Mỗi C liên kết với 4 C lân cận. Mạng 3D bền → rất khó xước.</figcaption>
        </figure>
        <figure class="min-card min-orange">
          <h4>Graphite · C</h4>
          <svg class="min-lattice min-layered" viewBox="0 0 132 80" aria-hidden="true">
            <g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              ${[0, 23, 46].map(y => `<path transform="translate(-8 ${y})"
                d="M23 21l12-7h18l12 7-12 7H35z M53 14l12-7h18l12 7-12 7H65 M95 14h18l12 7-12 7H95l-12-7"/>`).join('')}
            </g>
          </svg>
          <figcaption>Liên kết mạnh trong từng lớp. Các lớp trượt qua nhau dễ → mềm.</figcaption>
        </figure>
      </div>
      <p class="viz-caption">Sơ đồ liên kết định tính.</p>
      <p class="min-note"><strong>Calcite ↔ Aragonite.</strong> Cùng CaCO₃, khác cấu trúc tinh thể, nên hình dạng tinh thể thường khác. Dolomite có thêm Mg trong công thức CaMg(CO₃)₂.</p>
      <p class="viz-caption">Ruby và sapphire là các biến thể của corundum (Al₂O₃). Tạp chất vi lượng khác nhau có thể đổi màu. Amethyst cũng là một biến thể của quartz.</p>`;
  }, {
    prompt: 'Diamond và graphite đều cấu tạo từ C. Vì sao graphite dễ để lại vật liệu trên giấy khi viết?',
    choices: ['Từng nguyên tử C trong graphite có khối lượng nhỏ hơn.', 'Graphite có các lớp C dễ trượt qua nhau.', 'C trong graphite chỉ tạo liên kết khi bị nén lên giấy.'],
    answer: 1,
    detail: 'Graphite có các lớp liên kết với nhau yếu hơn liên kết bên trong lớp. Diamond có mạng liên kết bền theo ba chiều.',
  });

  // A repeating field of stylized grains, held at the same viewing scale.
  function grains(columns, rows, radius) {
    const marks = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = (column + 0.5) * 180 / columns;
        const y = (row + 0.5) * 70 / rows;
        const lean = ((row * 2 + column) % 3 - 1) * radius / 4;
        marks.push(`<path class="min-grain" d="M${x - radius} ${y}
          l${radius + lean} ${-radius * .72} ${radius - lean} ${radius * .62}
          ${-radius + lean} ${radius * .9}z"/>`);
      }
    }
    return marks.join('');
  }

  register({
    id: 'min-cooling-crystal-texture',
    title: 'Cooling Rate and Igneous Texture',
    titleVi: 'Quan sát tinh thể khi tốc độ nguội đổi',
    conceptIds: ['min.cooling-crystal-size', 'min.igneous-textures', 'min.intrusive-vs-extrusive'],
    questionIds: [
      '7592d648768c', '5dca14b14458', '5e5932bda8f3', '79d4c4ce874d',
      '27e8080d822f', '3ad3c9717cae', '6f55e61ea6f4', 'fcf25283af44',
      '1fa774adc863', 'aa1b6b84b578', '56ffd6d2ac9c', '61a518d65a80',
      '8b5f00c4d4bf', 'a3f6077da3cf', 'c7cb2b97692b', 'e0ce4836d704',
      '2a0de79f942d', '53f102d1b49a', 'a66795bbd2dd',
    ],
    type: 'model',
    estimatedStudySeconds: 36,
  }, (area, listen) => {
    area.innerHTML = `
      <label class="min-rate"><strong>Cooling rate · tốc độ nguội</strong>
        <input type="range" min="0" max="2" step="1" value="0">
        <span class="min-rate-labels viz-caption" aria-hidden="true"><span>Chậm</span><span>Nhanh</span><span>Rất nhanh</span></span>
      </label>
      <div class="min-grid">
        <figure class="min-card min-blue">
          <svg class="min-texture min-sample" viewBox="0 0 180 70" aria-hidden="true"></svg>
          <figcaption aria-live="polite"></figcaption>
        </figure>
        <figure class="min-card min-orange">
          <svg class="min-texture" viewBox="0 0 180 70" aria-hidden="true">
            ${grains(17, 6, 2.4)}
            <path class="min-grain-alt" d="M30 25l12-12 17 9-3 17-19 3z M80 43l11-15 19 4 6 13-18 14z M134 24l15-11 14 10-6 15-17 3z"/>
          </svg>
          <figcaption><strong>Porphyritic.</strong> Nguội chậm trước → tinh thể lớn (phenocrysts). Nguội nhanh sau → nền hạt mịn (groundmass).</figcaption>
        </figure>
      </div>
      <p class="viz-caption">Mô hình định tính, các mẫu cùng độ phóng đại. Intrusive rocks đông đặc dưới mặt đất từ magma. Extrusive rocks đông đặc từ lava trên hoặc sát mặt đất.</p>`;
    const rate = area.querySelector('input');
    const sample = area.querySelector('.min-sample');
    const caption = sample.nextElementSibling;
    const stages = [
      ['Chậm', grains(6, 2, 13), '<strong>Phaneritic.</strong> Nhiều thời gian để hạt lớn lên → thấy tinh thể bằng mắt thường. Thường gặp ở đá intrusive.'],
      ['Nhanh', grains(17, 6, 2.4), '<strong>Aphanitic.</strong> Ít thời gian để hạt lớn lên → tinh thể quá nhỏ để phân biệt bằng mắt thường. Thường gặp ở đá extrusive.'],
      ['Rất nhanh', '<path class="min-glass" d="M10 62 Q50 3 168 13 M43 61 Q84 20 153 25" stroke-width="2"/>', '<strong>Glassy.</strong> Làm nguội đột ngột → thủy tinh hình thành trước khi phần lớn tinh thể kịp phát triển.'],
    ];
    const update = () => {
      const [label, pattern, explanation] = stages[rate.valueAsNumber];
      rate.setAttribute('aria-valuetext', label);
      sample.innerHTML = pattern;
      caption.innerHTML = explanation;
    };
    listen(rate, 'input', update);
    update();
  }, {
    prompt: 'Hai phần của cùng một mẻ magma đông đặc. Phần A nguội chậm sâu dưới đất, phần B nguội nhanh sau khi trào ra. Kết quả nào thường gặp?',
    choices: ['A có hạt mịn hơn B.', 'Hai phần có cùng kích thước tinh thể vì cùng thành phần.', 'A có tinh thể lớn hơn B.'],
    answer: 2,
    detail: 'Tinh thể ở A có nhiều thời gian phát triển. Nguội nhanh hơn ở B thường cho hạt mịn hơn.',
  });

  register({
    id: 'min-granite-basalt-composition',
    title: 'Granite, Basalt and Magma Composition',
    titleVi: 'Phân loại đá magma theo hai dấu hiệu',
    conceptIds: ['min.granite-vs-basalt', 'min.felsic-vs-mafic', 'min.magma-viscosity', 'min.eruption-style'],
    questionIds: [
      'fe0f633dd522', 'a10c8846084f', 'dc51fda2a65f', '863c5e90d9e1',
      'fcea859341b0', '1546335f9ced', '66e6cb305126', '175b9db2c58e',
      '53598d12fa0c', 'b252a9f9902e', '6aa1c5162f38', 'c67eca96fb6d',
      'b7dc2d1266dc', '533f80f83d3c',
    ],
    type: 'comparison',
    estimatedStudySeconds: 34,
  }, area => {
    area.innerHTML = `
      <p><strong>Composition</strong> cho biết nhóm hoá học. <strong>Texture</strong> gợi lại lịch sử nguội.</p>
      <table class="min-matrix" aria-label="Đá magma theo thành phần và nơi đông đặc">
        <thead><tr>
          <th scope="col">Nơi nguội</th>
          <th scope="col" class="min-orange">Felsic<br><span class="viz-caption">SiO₂ cao · thường sáng</span></th>
          <th scope="col" class="min-blue">Mafic<br><span class="viz-caption">SiO₂ thấp hơn · giàu Mg, Fe · thường sẫm</span></th>
        </tr></thead>
        <tbody>
          <tr><th scope="row">Intrusive<br><span class="viz-caption">thường hạt thô</span></th><td class="min-orange"><strong>Granite</strong></td><td class="min-blue">Gabbro</td></tr>
          <tr><th scope="row">Extrusive<br><span class="viz-caption">thường hạt mịn</span></th><td class="min-orange">Rhyolite</td><td class="min-blue"><strong>Basalt</strong></td></tr>
        </tbody>
      </table>
      <div class="min-grid">
        <article class="min-card min-orange"><h4>Granite · vỏ lục địa</h4><p>Thường có quartz, K-feldspar (như orthoclase), plagioclase và mica (như biotite).</p></article>
        <article class="min-card min-blue"><h4>Basalt · phần trên vỏ đại dương</h4><p>Thường có plagioclase và pyroxene, đôi khi có olivine. Gabbro phổ biến ở phần sâu hơn.</p></article>
      </div>
      <p class="min-note"><strong>Eruption style.</strong> Nhiều silica → mạng silicate liên kết nhiều hơn → viscosity cao → khí khó thoát. Khi có đủ khí, xu hướng nổ mạnh hơn (explosive). Magma ít nhớt dễ chảy và dễ thoát khí → thường phun trào êm hơn (effusive).</p>
      <p class="viz-caption">Mô hình định tính. Áp suất giảm khi magma đi lên có thể làm khí tách khỏi melt và nở ra. Ở cùng thành phần, magma lạnh hơn cũng thường nhớt hơn.</p>`;
  }, {
    prompt: 'Hai magma có cùng nhiệt độ và lượng khí. Magma X giàu SiO₂ hơn Y. Khi áp suất giảm, xu hướng nào hợp lý hơn?',
    choices: ['X nhớt hơn, khí khó thoát hơn.', 'X loãng hơn, khí thoát dễ hơn.', 'X và Y luôn có cùng độ nhớt vì nhiệt độ bằng nhau.'],
    answer: 0,
    detail: 'Nhiều SiO₂ thường làm melt nhớt hơn. Nếu khí khó thoát và tích tụ, khả năng phun nổ tăng.',
  });

  register({
    id: 'min-rock-cycle-pathways',
    title: 'Rock Cycle and Rock Types',
    titleVi: 'Theo dấu các đường biến đổi của đá',
    conceptIds: ['min.rock-cycle', 'min.igneous-rocks', 'min.sedimentary-rocks', 'min.metamorphic-rocks'],
    questionIds: [
      '891a1ee43315', '9cae1eeedf26', '466982a337ea', '78329ad9d741',
      'b2f1c672f42f', '3d6e9cfb57e5', '86d56d64fa45', '4c41e20f475c',
      '61e9cd3b2b5b', '37538e450590', '7f547bb06883', '4e0c607aae39',
      'bb839512654b', 'ec6f990516b8', '56471c03fd70', '3c900c85628c',
    ],
    type: 'model',
    estimatedStudySeconds: 32,
  }, area => {
    const paths = [
      ['Magma / lava', 'Cooling &amp; solidification', 'Igneous rock', 'igneous'],
      ['Đá lộ ra', 'Weathering, erosion &amp; deposition', 'Sediment', ''],
      ['Clastic sediment', 'Compaction &amp; cementation', 'Sedimentary rock', 'sedimentary'],
      ['Đá có sẵn', 'Heat, pressure và/hoặc fluids, đá vẫn rắn', 'Metamorphic rock', 'metamorphic'],
      ['Đá có sẵn', 'Melting', 'Magma', ''],
    ];
    area.innerHTML = `
      <ol class="min-routes" aria-label="Các đường chuyển đổi trong rock cycle">
        ${paths.map(([from, process, to, rock]) => `<li class="min-route">
          <span class="min-node">${from}</span>
          <span class="min-process">${process}<span aria-hidden="true">→</span></span>
          <span class="min-node" data-rock="${rock}">${to}</span>
        </li>`).join('')}
      </ol>
      <p class="min-note"><strong>Bedding</strong> ghi lại các đợt lắng đọng. <strong>Foliation</strong> là sự định hướng khoáng vật ở một số đá biến chất. Limestone có thể biến chất thành marble, một ví dụ thường không có foliation.</p>
      <p class="viz-caption">Mô hình định tính. Đá magma, trầm tích và biến chất đều có thể đi vào nhiều đường khác nhau. Một số đá trầm tích như limestone còn hình thành từ kết tủa hoá học hoặc tích tụ vật liệu sinh học.</p>`;
  }, {
    prompt: 'Một lớp limestone bị chôn sâu. Nhiệt và áp suất làm calcite tái kết tinh. Đá vẫn ở thể rắn. Sản phẩm thuộc nhóm nào?',
    choices: ['Igneous rock, vì tinh thể phát triển.', 'Metamorphic rock, vì đá biến đổi ở thể rắn.', 'Sedimentary rock, vì thành phần vẫn chủ yếu là calcite.'],
    answer: 1,
    detail: 'Metamorphism có thể đổi cấu trúc khi thành phần chính gần như giữ nguyên. Limestone tái kết tinh thành marble.',
  });
})();
