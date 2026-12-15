(() => {
  'use strict';

  const moduleName = 'atmosphere-environment';
  const viz = window.VIZ;

  viz.css(moduleName, `
    .viz-atmosphere-environment {
      display: grid; gap: .65rem; max-width: 44rem; min-width: 0;
      color: var(--v-ink); overflow-wrap: anywhere;
    }
    .viz-atmosphere-environment p,
    .viz-atmosphere-environment figure { margin: 0; }
    .viz-atmosphere-environment figure { display: grid; gap: .45rem; }
    .viz-atmosphere-environment figcaption,
    .viz-atmosphere-environment small { color: var(--v-mute); font-size: .84em; }
    .viz-atmosphere-environment .atm-board {
      min-width: 0; border: 1px solid var(--v-line); border-radius: .85rem;
      background: var(--v-bg); padding: .65rem; display: grid; gap: .55rem;
    }
    .viz-atmosphere-environment .atm-grid {
      display: grid; gap: .55rem;
      grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
    }
    .viz-atmosphere-environment .atm-panel {
      display: grid; align-content: start; gap: .25rem; min-width: 0;
      border-radius: .55rem; padding: .55rem .65rem;
      background: color-mix(in srgb, var(--v-a) 10%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-warm {
      background: color-mix(in srgb, var(--v-b) 12%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-path {
      display: flex; align-items: center; flex-wrap: wrap; gap: .3rem .45rem;
    }
    .viz-atmosphere-environment .atm-path-step {
      display: inline-flex; align-items: center; gap: .45rem; max-width: 100%;
    }
    .viz-atmosphere-environment .atm-path b {
      border: 1px solid var(--v-line); border-radius: .45rem;
      background: var(--v-bg); padding: .24rem .45rem;
    }
    .viz-atmosphere-environment .atm-arrow { color: var(--v-a); font-weight: 700; }
    .viz-atmosphere-environment .atm-strip {
      display: grid; gap: .28rem; border-left: .23rem solid var(--v-a);
      padding: .4rem .65rem;
    }
    .viz-atmosphere-environment .atm-strip.atm-warm { border-color: var(--v-b); }
    .viz-atmosphere-environment .atm-sky { display: grid; gap: .23rem; }
    .viz-atmosphere-environment .atm-sky > div {
      display: grid; grid-template-columns: minmax(0, 8.5em) minmax(0, 1fr); gap: .4rem;
      align-items: baseline; border-radius: .42rem; padding: .3rem .55rem;
      background: color-mix(in srgb, var(--v-a) 8%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-sky > .atm-highlight {
      background: color-mix(in srgb, var(--v-a) 18%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-sky > .atm-highlight-warm {
      background: color-mix(in srgb, var(--v-b) 16%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-sky > .atm-ground { background: var(--v-line); }
    .viz-atmosphere-environment .atm-plot {
      border-radius: .55rem; width: 100%;
      background: color-mix(in srgb, var(--v-a) 6%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-plot text { fill: var(--v-ink); font: 600 13px system-ui, sans-serif; }
    .viz-atmosphere-environment .atm-plot .atm-cool { stroke: var(--v-a); fill: none; }
    .viz-atmosphere-environment .atm-plot .atm-heat { stroke: var(--v-b); fill: none; }
    .viz-atmosphere-environment .atm-plot .atm-muted { stroke: var(--v-mute); fill: none; }
    .viz-atmosphere-environment .atm-controls { display: flex; gap: .4rem; flex-wrap: wrap; }
    .viz-atmosphere-environment button {
      min-height: 2.5rem; max-width: 100%; padding: .4rem .65rem;
      border-color: var(--v-line); white-space: normal;
    }
    .viz-atmosphere-environment button:focus-visible {
      outline: 2px solid var(--v-a); outline-offset: 2px;
    }
    .viz-atmosphere-environment button[aria-pressed="true"] {
      border-color: var(--v-a);
      background: color-mix(in srgb, var(--v-a) 12%, var(--v-bg));
    }
    .viz-atmosphere-environment .atm-choices { display: grid; gap: .38rem; }
    .viz-atmosphere-environment .atm-choices button { text-align: left; }
    .viz-atmosphere-environment .atm-choices button[aria-disabled="true"] { cursor: default; }
    .viz-atmosphere-environment .atm-feedback:empty { display: none; }
    .viz-atmosphere-environment .atm-feedback { font-weight: 700; }
    .viz-atmosphere-environment .atm-feedback[data-correct="true"] { color: var(--v-ok); }
    .viz-atmosphere-environment .atm-feedback[data-correct="false"] { color: var(--v-bad); }
    .viz-atmosphere-environment .atm-card-list {
      display: grid; gap: .35rem; margin: 0;
      grid-template-columns: repeat(auto-fit, minmax(min(10.5rem, 100%), 1fr));
    }
    .viz-atmosphere-environment .atm-card-list div {
      padding: .4rem .55rem; border: 1px solid var(--v-line); border-radius: .5rem;
    }
    .viz-atmosphere-environment .atm-card-list dt { color: var(--v-mute); font-size: .9em; }
    .viz-atmosphere-environment .atm-card-list dd { margin: 0; font-weight: 700; }
    .viz-atmosphere-environment [hidden] { display: none; }
  `);

  function path(...steps) {
    return `<div class="atm-path">${steps.map((step, i) => `<span class="atm-path-step">
      ${i ? '<span class="atm-arrow" aria-hidden="true">→</span>' : ''}<b>${step}</b>
    </span>`).join('')}</div>`;
  }

  function studyPanel(study, tabs) {
    if (!tabs) return study();
    return `<div class="atm-controls" role="group" aria-label="${tabs.label}">
      ${tabs.values.map((name, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === 0}">${name}</button>`).join('')}
    </div><div data-view aria-live="polite">${study(0)}</div>`;
  }

  function register(metadata, recall, study, tabs) {
    const { id, topic = 'atmosphere', conceptIds } = metadata;
    viz.register({
      ...metadata, topic, supportsRecall: true, leaksAnswers: true,
      mount(el, ctx) {
        const root = document.createElement('section');
        root.className = 'viz-atmosphere-environment';
        el.append(root);
        let answered = ctx.mode !== 'recall';

        if (answered) {
          root.innerHTML = studyPanel(study, tabs);
        } else {
          root.innerHTML = `<p><b>${recall.prompt}</b></p>
            <div class="atm-choices" role="group" aria-label="Chọn một đáp án">
              ${recall.choices.map((choice, i) => `<button type="button" data-choice="${i}">${choice}</button>`).join('')}
            </div>
            <p class="atm-feedback" role="status"></p><div data-reveal hidden></div>`;
        }

        function handleClick(event) {
          const choice = event.target.closest('button[data-choice]');
          if (choice && !answered) {
            answered = true;
            const correct = Number(choice.dataset.choice) === recall.answer;
            ctx.onRecall({ vizId: id, correct, conceptIds, detail: recall.detail });
            root.querySelectorAll('button[data-choice]').forEach(button => button.setAttribute('aria-disabled', 'true'));
            const feedback = root.querySelector('.atm-feedback');
            feedback.dataset.correct = String(correct);
            feedback.textContent = `${correct ? 'Đúng.' : 'Chưa đúng.'} ${recall.detail}`;
            const reveal = root.querySelector('[data-reveal]');
            reveal.innerHTML = studyPanel(study, tabs);
            reveal.hidden = false;
          }

          const tab = event.target.closest('button[data-tab]');
          if (tab && tab.getAttribute('aria-pressed') === 'false') {
            root.querySelector('[data-tab][aria-pressed="true"]').setAttribute('aria-pressed', 'false');
            tab.setAttribute('aria-pressed', 'true');
            root.querySelector('[data-view]').innerHTML = study(Number(tab.dataset.tab));
          }
        }

        root.addEventListener('click', handleClick);
        return { destroy() {
          root.removeEventListener('click', handleClick);
          root.remove();
        } };
      }
    });
  }

  register({
    id: 'atmospheric-layers', title: 'Atmospheric layers', titleVi: 'Các tầng khí quyển',
    conceptIds: ['atm.troposphere-weather', 'atm.stratosphere-ozone'],
    questionIds: ['6c12cdfeb642', '3722f6446291', '6b3ecb9cbf94', 'cf6baa6d23a2', '8d938dfc9bd6'],
    type: 'model', estimatedStudySeconds: 18
  }, {
    prompt: 'Máy bay đi lên từ mặt đất. Tầng nào gặp trước và tầng nào chứa phần lớn ozone?',
    choices: ['Stratosphere trước · ozone ở Mesosphere', 'Troposphere trước · ozone ở Stratosphere', 'Troposphere trước · ozone ở Thermosphere'],
    answer: 1,
    detail: 'Troposphere sát mặt đất và chứa phần lớn hiện tượng thời tiết. Ozone tập trung chủ yếu ở Stratosphere.'
  }, () => `<figure class="atm-board">
    <div class="atm-sky">
      <div><b>Exosphere</b><span>Tầng ngoài cùng</span></div>
      <div><b>Thermosphere</b><span></span></div>
      <div><b>Mesosphere</b><span></span></div>
      <div class="atm-highlight-warm"><b>Stratosphere</b><span>Phần lớn ozone (O₃) hấp thụ tia UV</span></div>
      <div class="atm-highlight"><b>Troposphere</b><span>Phần lớn hơi nước. Mây, mưa và gió thường gặp ở đây.</span></div>
      <div class="atm-ground"><b>Mặt đất</b><span></span></div>
    </div>
    <figcaption>Độ cao tăng từ dưới lên. Sơ đồ thứ tự tầng, bề dày không theo tỉ lệ.</figcaption>
  </figure>`);

  register({
    id: 'greenhouse-effect', title: 'Greenhouse effect', titleVi: 'Bức xạ nhiệt và hiệu ứng nhà kính',
    conceptIds: ['atm.greenhouse-infrared', 'atm.greenhouse-gases', 'atm.greenhouse-glass-trap'],
    questionIds: ['825ffe3d14bc', '2473488da06e', '57ddd2e84178', '6804a086f4f2', '6c80c0abad6f',
      '110cc1d108c5', '4defb5669d61', 'ebac28303cdc', '2c824d4b98f8', '7d6ddd745787', 'e08e42dec98d', 'f833155bf992'],
    type: 'model', estimatedStudySeconds: 33
  }, {
    prompt: 'Số tòa nhà kính giữ nguyên, nhưng CO₂ trong khí quyển tăng. Cơ chế nào giải thích tác động lên cân bằng nhiệt?',
    choices: ['Kính ở các tòa nhà phản xạ nhiệt lên khí quyển', 'CO₂ chủ yếu chặn ánh sáng Mặt Trời đến mặt đất', 'CO₂ hấp thụ một phần bức xạ nhiệt hồng ngoại từ mặt đất'],
    answer: 2,
    detail: 'Hiệu ứng nhà kính trong khí quyển liên quan đến hấp thụ và phát xạ hồng ngoại.'
  }, (tab) => tab === 0 ? `<figure class="atm-board">
    <svg class="atm-plot" viewBox="0 0 360 190" aria-hidden="true">
      <rect x="0" y="67" width="360" height="47" fill="var(--v-a)" opacity=".13"/>
      <rect x="0" y="152" width="360" height="38" fill="var(--v-b)" opacity=".19"/>
      <text x="12" y="23">Sunlight</text>
      <text x="224" y="23">Ra không gian</text>
      <text x="93" y="94">Khí hấp thụ IR</text>
      <text x="12" y="176">Mặt đất hấp thụ ánh sáng và ấm lên</text>
      <path class="atm-heat" d="M47 33V140m-7-8 7 8 7-8" stroke-width="3"/>
      <path class="atm-cool" d="M215 147V106m-7 8 7-8 7 8M245 75V34m-7 8 7-8 7 8M304 104v40m-7-8 7 8 7-8" stroke-width="3"/>
    </svg>
    <p>Mặt đất phát <b>thermal infrared (IR)</b>. CO₂, CH₄ và hơi nước hấp thụ một phần IR rồi phát xạ theo nhiều hướng, kể cả về mặt đất. Khi lượng khí nhà kính tăng, nhiệt thoát ra không gian giảm lúc đầu.</p>
    <figcaption>Mô hình định tính. Các mũi tên chỉ hướng truyền năng lượng.</figcaption>
  </figure>` : `<div class="atm-board atm-grid">
    <div class="atm-panel"><b>Atmosphere</b><span>Khí nhà kính hấp thụ và phát xạ IR. Hiệu ứng tự nhiên có từ trước khi có công trình kính.</span></div>
    <div class="atm-panel atm-warm"><b>Glass greenhouse</b><span>Mái và vách chủ yếu hạn chế trao đổi không khí với bên ngoài. Kính của các tòa nhà không tạo ra cơ chế nhà kính trong khí quyển.</span></div>
  </div>`, { label: 'So sánh hai cơ chế giữ nhiệt', values: ['Khí quyển', 'Nhà kính thật'] });

  function cycloneCard(south) {
    return `<div class="atm-panel ${south ? 'atm-warm' : ''}">
      <b>${south ? 'Southern' : 'Northern'} Hemisphere</b>
      <svg class="atm-plot" viewBox="0 0 150 84" aria-hidden="true">
        <circle cx="75" cy="42" r="12" fill="var(--v-bg)" stroke="var(--v-line)"/>
        <text x="75" y="47" text-anchor="middle">L</text>
        <g ${south ? 'transform="translate(150 0) scale(-1 1)"' : ''} class="${south ? 'atm-heat' : 'atm-cool'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="M106 65 C129 46 100 10 74 14 C60 16 51 24 48 34 m-2-8 2 8 7-4"/>
          <path d="M44 19 C21 38 50 74 76 70 C90 68 99 60 102 50 m2 8-2-8-7 4"/>
        </g>
      </svg>
      <span>Lệch <b>${south ? 'trái' : 'phải'}</b> theo hướng chuyển động → <b>${south ? 'clockwise' : 'counterclockwise'}</b>.</span>
    </div>`;
  }

  register({
    id: 'atmospheric-circulation-coriolis', title: 'Atmospheric circulation & Coriolis', titleVi: 'Hoàn lưu và chiều xoáy bão',
    conceptIds: ['atm.circulation-driver', 'atm.coriolis-storm-rotation'],
    questionIds: ['a66cce290c06', '3e5b8418e709', '07d11336f04c', '1f75d37ac98b', '1e94c7002845', 'af9ceb597a93', 'cf4313cf2183'],
    type: 'model', estimatedStudySeconds: 30
  }, {
    prompt: 'Điều gì đẩy không khí chuyển động, và bão nhiệt đới ở Nam bán cầu xoáy theo chiều nào khi nhìn từ trên xuống?',
    choices: ['Chênh lệch áp suất · clockwise', 'Chênh lệch áp suất · counterclockwise', 'Coriolis tự tạo gió · clockwise'],
    answer: 0,
    detail: 'Chênh lệch áp suất đẩy không khí chuyển động. Ở Nam bán cầu, dòng khí lệch trái và xoáy cùng chiều kim đồng hồ quanh tâm áp thấp.'
  }, () => `<figure class="atm-board">
    ${path('Nắng phân bố không đều', 'Chênh lệch nhiệt độ', 'Chênh lệch áp suất', 'Không khí chuyển động')}
    <p>Trung bình vùng gần xích đạo nhận nhiều bức xạ Mặt Trời hơn vùng cực. Khi khí đã chuyển động, sự quay của Trái Đất làm đường đi lệch qua <b>Coriolis effect</b>.</p>
    <div class="atm-grid">${cycloneCard(false)}${cycloneCard(true)}</div>
    <figcaption>Mô hình định tính của dòng khí gần mặt đất xoáy vào tâm áp thấp (L), nhìn từ trên xuống.</figcaption>
  </figure>`);

  register({
    id: 'clouds-water-cycle', title: 'Cloud types & water cycle', titleVi: 'Các nhóm mây và chu trình nước',
    conceptIds: ['atm.cloud-altitudes', 'atm.cloud-condensation', 'atm.water-cycle'],
    questionIds: ['0132dc3edb3f', '1c02da7b4084', '3a5be57c1908', 'de816fda309b', 'e72f9a61b4bf', 'dda5e772375e', '270232106924'],
    type: 'model', estimatedStudySeconds: 34
  }, {
    prompt: 'Không khí ẩm bốc lên và lạnh đi. Cặp nào mô tả đúng cách mây hình thành và một loại mây tầng cao?',
    choices: ['Evaporation · Cirrus', 'Condensation · Cirrus', 'Condensation · Nimbostratus', 'Infiltration · Stratus'],
    answer: 1,
    detail: 'Hơi nước ngưng tụ tạo giọt mây. Cirrus thường cao, trắng, mảnh như sợi.'
  }, (tab) => tab === 0 ? `<figure class="atm-board">
    <div class="atm-sky">
      <div class="atm-highlight"><b>High</b><span><b>Cirrus</b> mảnh, trắng như sợi. <b>Cirrostratus</b> phủ như màn mỏng.</span></div>
      <div class="atm-highlight-warm"><b>Middle</b><span><b>Nimbostratus</b> dày, tối, thường gây mưa kéo dài. Mây có thể trải qua nhiều tầng.</span></div>
      <div><b>Low</b><span><b>Stratus</b> thành lớp thấp. <b>Stratocumulus</b> thành mảng lổn nhổn.</span></div>
    </div>
    <figcaption>Các nhóm độ cao tương đối. Ranh giới thay đổi theo vĩ độ, còn một đám mây có thể vươn qua nhiều nhóm.</figcaption>
  </figure>` : `<div class="atm-board">
    ${path('Evaporation', 'Khí ẩm dâng và nguội', 'Condensation', 'Mây', 'Precipitation')}
    <p><b>Condensation</b> biến hơi nước thành giọt nhỏ. Giọt nước hoặc tinh thể băng lớn lên và có thể rơi thành mưa hoặc tuyết.</p>
    <div class="atm-grid">
      <div class="atm-panel"><b>Infiltration</b><span>Một phần nước thấm xuống và có thể bổ cập groundwater.</span></div>
      <div class="atm-panel"><b>Runoff</b><span>Nước chảy về sông và biển, rồi có thể bốc hơi tiếp. Nước ngầm và băng tuyết tan cũng có thể cấp nước cho sông.</span></div>
    </div>
  </div>`, { label: 'Mây và nước', values: ['Nhóm độ cao', 'Chu trình nước'] });

  register({
    id: 'plant-gas-exchange', title: 'Plant–atmosphere gas exchange', titleVi: 'Cây trao đổi khí với khí quyển',
    conceptIds: ['atm.photosynthesis-oxygen', 'atm.plant-respiration-decomposition'],
    questionIds: ['0da4c219c103', 'c171bdf4203e'],
    type: 'comparison', estimatedStudySeconds: 15
  }, {
    prompt: 'Quá trình nào giải thích O₂ do lá xanh giải phóng, và vì sao xác lá vẫn có thể trả CO₂ về khí quyển?',
    choices: ['Respiration giải phóng O₂ · evaporation trả CO₂', 'Photosynthesis giải phóng O₂ · decomposition trả CO₂', 'Decomposition giải phóng O₂ · photosynthesis trả CO₂'],
    answer: 1,
    detail: 'Lá quang hợp giải phóng O₂. Sinh vật phân giải xác lá có thể thải CO₂ qua hô hấp.'
  }, () => `<div class="atm-board">
    <div class="atm-strip">
      <b>Photosynthesis</b>
      ${path('CO₂ + H₂O', 'Đường + O₂')}
      <p>Ánh sáng cung cấp năng lượng cho quá trình này.</p>
    </div>
    <div class="atm-strip atm-warm">
      <b>Respiration &amp; decomposition</b>
      <p>Cây sống hô hấp và thải CO₂. Khi lá rụng, sinh vật phân giải chất hữu cơ cũng có thể thải CO₂.</p>
    </div>
  </div>`);

  register({
    id: 'resource-renewability', topic: 'other', title: 'Renewable vs non-renewable resources', titleVi: 'Tốc độ tái tạo của tài nguyên',
    conceptIds: ['atm.renewable-energy-sources', 'atm.nonrenewable-petroleum'],
    questionIds: ['845a37a251c7', 'af7b9695edb4', '531bca0b9a9e', 'b396a143f39f', '484d8bb6e9fd', '89c50700958c',
      '1aeaefeee496', '10abe419a453', '1debdbb74e8d', '77b279a6443f', '5d7dc0aa6efd', '686e0253d514',
      '82b5b25e11c5', 'd4dd7bb9daf6', '7061210dba98', '181275ac7aa5', '853ced666730', '92cf1f014ba6',
      'd58353e0ba7b', '35dbc29c2ece', '95cecf47d821', 'b95b2ed0fe90', 'df5e2645cdc5', '10f15a54ce81', 'ade779d76936'],
    type: 'comparison', estimatedStudySeconds: 18
  }, {
    prompt: 'Một địa phương dùng gió và dầu mỏ để tạo điện. Nguồn nào được tự nhiên bổ sung theo thang thời gian con người sử dụng?',
    choices: ['Cả hai, vì đều có nguồn gốc tự nhiên', 'Chỉ dầu mỏ, vì có thể lưu trữ', 'Chỉ gió, vì dầu mỏ hình thành trên thang thời gian địa chất'],
    answer: 2,
    detail: 'Tính tái tạo phụ thuộc vào tốc độ tự nhiên bổ sung tài nguyên so với tốc độ sử dụng.'
  }, () => `<div class="atm-board">
    <div class="atm-grid">
      <div class="atm-panel"><b>Renewable</b><span><b>Solar, wind, waves.</b> Nguồn được tự nhiên bổ sung trên thang thời gian sử dụng.</span></div>
      <div class="atm-panel atm-warm"><b>Non-renewable</b><span><b>Petroleum, natural gas, coal.</b> Kho hữu hạn, hình thành qua thời gian địa chất và bị khai thác nhanh hơn nhiều.</span></div>
    </div>
    <p>Kinh tế tuần hoàn ưu tiên năng lượng tái tạo. Khi thay điện từ nhiên liệu hóa thạch, điện gió và Mặt Trời thường giúp giảm phát thải khí nhà kính.</p>
  </div>`);

  register({
    id: 'circular-lifecycle-design', topic: 'other', title: 'Linear vs circular product lifecycle', titleVi: 'Thiết kế quyết định vòng đời sản phẩm',
    conceptIds: ['atm.linear-vs-circular', 'atm.circular-design', 'atm.vietnam-environmental-law-2020'],
    questionIds: ['aeea0de196c3', 'b4cfcb6f8911', 'a538ab0cb494', 'f9e2f7f9f9ec', '26a6d29e0d8e', '5423c6da7938',
      '9fed0de7bfed', '169ddddfa8fd', '21410c655830', '34a9bf2ce741', '5751d37e8f47', '5846334ed8ea',
      '727adf7d9701', '786cb58b37f0', 'a4b64ea501d7', 'be9d2c5e024c', 'c4ce9983d09a', 'd07d7baae588',
      'e7d3b67e0180', 'ea4a61dfa6e9', 'fce2b7c7c78f', '0e732f0c233f', '1a880596bc5e', '1e5694370233',
      '2279333f4a62', '3610af104723', '4de6ba520551', '602825908488', '7a8781e72f80', '7b1bbd6e49fe',
      '8aee0399f5f8', '99464458a7c2', '9c7edfa0f790', 'a99ef15b0b33', 'c01d9788a2cb', 'c306ce8dfc4c',
      'ce1267c7e44e', 'f8388f7b26a9', '0e04de4b6c6b', '3445037f9ad1', '5ec033656a0e', '725f4db5012e',
      '8ee8f403e325', '9adb475db270', 'ac88eec05509', '847e235dcc1e', 'f012977d61c5'],
    type: 'comparison', estimatedStudySeconds: 38
  }, {
    prompt: 'Một hãng muốn giảm khai thác nguyên liệu và kéo dài vòng đời pin thiết bị. Lựa chọn nào tác động sớm nhất lên khả năng sửa và tái sử dụng?',
    choices: ['Thiết kế pin dễ tháo, có linh kiện thay thế', 'Giảm giá để người dùng thay cả thiết bị thường xuyên', 'Chỉ lập kế hoạch xử lý rác sau khi sản phẩm đã bán'],
    answer: 0,
    detail: 'Design quyết định người dùng hoặc nhà sản xuất có thể thay linh kiện, sửa, tái sử dụng hay thu hồi vật liệu dễ đến đâu.'
  }, (tab) => tab === 0 ? `<div class="atm-board">
    <div class="atm-strip atm-warm">
      <b>Linear economy</b>
      ${path('Take', 'Make', 'Use', 'Dispose')}
      <p>Pin hỏng → bỏ cả thiết bị → dùng thêm nguyên liệu để sản xuất máy mới. Chỉ tối ưu giá ngắn hạn có thể bỏ qua chi phí tài nguyên và chất thải.</p>
    </div>
    <div class="atm-strip">
      <b>Circular economy</b>
      ${path('Design for repair', 'Use', 'Replace battery', 'Use again')}
      <p>Pin tháo được → giữ thiết bị lâu hơn. Bảo trì, cho thuê hoặc thu hồi theo dịch vụ giúp sản phẩm quay lại sử dụng. Cuối vòng đời, vật liệu phù hợp có thể được tái chế.</p>
    </div>
  </div>` : `<div class="atm-board">
    <p><b>Vietnam Law on Environmental Protection 2020 · Điều 142</b></p>
    <p>Áp dụng tư duy tuần hoàn trong thiết kế, sản xuất, tiêu dùng và dịch vụ.</p>
    <div class="atm-grid">
      <div class="atm-panel"><b>Giảm khai thác</b><span>Dùng ít nguyên liệu mới hơn.</span></div>
      <div class="atm-panel"><b>Kéo dài vòng đời</b><span>Giữ sản phẩm và vật liệu trong sử dụng lâu hơn.</span></div>
      <div class="atm-panel"><b>Hạn chế chất thải</b><span>Giảm chất thải phát sinh trong chuỗi hoạt động.</span></div>
      <div class="atm-panel"><b>Giảm tác động xấu</b><span>Giảm tác động đến môi trường.</span></div>
    </div>
  </div>`, { label: 'Xem vòng đời hoặc mục tiêu theo luật', values: ['Vòng đời', 'Luật 2020'] });

  register({
    id: 'circular-material-cycles', topic: 'other', title: 'Biological & technical cycles', titleVi: 'Hai dòng vật liệu và ví dụ VAC',
    conceptIds: ['atm.biological-technical-cycles', 'atm.vac-agricultural-loop'],
    questionIds: ['0d4cfebac07e', '7fa99c02a0fd', '35faab65f453', '6f30bd45ddf9', '25f539d37b04', '49823feb4880',
      '4cc476aaf8bd', '7163216001be', '9313b29c030d', '9677cc3a5a2a', 'bbea92c2a3b6', 'cd6532e7e231',
      '046391e84c34', '32bcfb453e19', '7e79b3032672', 'ad12ac8eface', 'e0d1e87cd01a', 'e18b1aabdf8a',
      'f4a097f35f92', 'f82f1ea799da', 'fdfa274a863c', '27785ad14a2f', '58b2efd2ec1d', '92e016be19ad', '9e2e3c8d8424'],
    type: 'model', estimatedStudySeconds: 30
  }, {
    prompt: 'Trang trại ủ phụ phẩm hữu cơ sạch để bón vườn và sửa máy bơm cũ để dùng tiếp. Hai hoạt động lần lượt thuộc chu trình nào?',
    choices: ['Technical · Biological', 'Technical · Technical', 'Biological · Technical'],
    answer: 2,
    detail: 'Ủ phụ phẩm đưa chất dinh dưỡng về đất. Sửa máy bơm giữ một sản phẩm kỹ thuật trong sử dụng.'
  }, () => `<figure class="atm-board">
    <div class="atm-grid">
      <div class="atm-panel"><b>Biological cycle</b><p>Hữu cơ phân hủy phù hợp → chất dinh dưỡng về đất → sinh khối mới.</p></div>
      <div class="atm-panel atm-warm"><b>Technical cycle</b><p>Sản phẩm được sửa, tái sử dụng hoặc tái chế tạo (<i>remanufacture</i>). Khi cần, tái chế (<i>recycle</i>) để thu hồi vật liệu.</p></div>
    </div>
    <div class="atm-strip">
      <b>VAC · Garden–Pond–Livestock</b>
      ${path('Chuồng: phụ phẩm hữu cơ', 'Xử lý phù hợp', 'Vườn: bổ sung dinh dưỡng')}
      <p>Trong mô hình Vườn–Ao–Chuồng, nước và phụ phẩm có thể được xử lý trước khi dùng làm đầu vào cho phần khác. VAC là mô hình nông nghiệp tuần hoàn sớm ở Việt Nam và là ví dụ mà ngân hàng câu hỏi gọi là mô hình đầu tiên.</p>
    </div>
    <figcaption>Sơ đồ định tính về dòng vật liệu. Cách xử lý phụ thuộc vào chất lượng nước và phụ phẩm.</figcaption>
  </figure>`);

  function cards(entries) {
    return `<dl class="atm-card-list">${entries.map(([name, value]) =>
      `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <small>Theo ngân hàng Mock Test của môn.</small>`;
  }

  register({
    id: 'earth-science-grade-recall', topic: 'other', title: 'Earth Science grading', titleVi: 'Tỷ trọng điểm trong đề ôn',
    conceptIds: ['atm.course-grade-weights'],
    questionIds: ['8ae54cacfdf5', 'dc1ab796cce2', 'afd3207cd7d1', '0fe93a7451ef', '1f640251f53d',
      '7cc88499d300', '14b9e7e5043b', '921e373c2a56', 'b2bbf744ca36', '01a8a8fec41b', '4c5322f1a571',
      '85ac0d1b1ad6', '780366f61e62'],
    type: 'recall', estimatedStudySeconds: 12
  }, {
    prompt: 'Theo đề ôn, tỷ trọng lần lượt của LMS quiz, Field Practice và Final Exam là bao nhiêu?',
    choices: ['12.5% · 30% · 30%', '12% · 30% · 30%', '15% · 30% · 40%', '12% · 50% · 30%'],
    answer: 1,
    detail: 'LMS quiz 12%, Field Practice 30% và Final Exam 30%.'
  }, () => cards([['LMS quiz', '12%'], ['Field Practice / Field Trip', '30%'], ['Final Exam', '30%']]));

  register({
    id: 'earth-science-course-recall', topic: 'other', title: 'Earth Science course facts', titleVi: 'Mã học phần, chuẩn đầu ra và quy định lớp',
    conceptIds: ['atm.course-code', 'atm.course-lab-facts', 'atm.course-outcomes-assessment'],
    questionIds: ['bae509046542', 'dec20fc5f02d', 'e01cfa21af04', '7f7a84cee577',
      '194cc9adfc02', 'd2a85c2b56d2', '449e89d99df9', '7ebcca5103ca', 'c1f95041a388',
      '15bb2af9abec', '0a0a64a1c6e6', '7731dde02039',
      'e2e6c0bfef21', '545924735523', 'a65900393c50', '16039e2fac8d', 'f9a37f30b1aa', '0dac43559fa0',
      '436257dae9aa', 'c4cea37de5fb', 'eaa94b936932', '92eeeac4fb2a'],
    type: 'recall', estimatedStudySeconds: 19
  }, {
    prompt: 'Theo đề ôn, đâu là mã học phần, số chuẩn đầu ra tối đa và số buổi lab tối thiểu?',
    choices: ['GE1069 · 7 · 3', 'GE1013 · 6 · 5', 'GE1013 · 7 · 3', 'CI1013 · 8 · 1'],
    answer: 2,
    detail: 'GE1013 · 7 chuẩn đầu ra tối đa · ít nhất 3 buổi lab.'
  }, () => cards([
    ['Course code', 'GE1013'], ['Learning outcomes', 'Tối đa 7'],
    ['Lab attendance', 'Ít nhất 3 buổi · điểm danh qua QR'], ['Lab assessments', 'Bắt buộc'],
    ['Thay điểm Midterm Test', 'Continuous assessment / Coursework']
  ]));
})();
