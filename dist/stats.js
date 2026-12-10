// 赛事中心：分类浏览 CS2 / 无畏契约 / 英雄联盟 / 体育 / 电影演出
//
// ┌─ 数据格式约定（以后新增赛事照此添加即可）──────────────────────────────┐
// │ 每个分类是一个 { key, name, icon }，事件列表放在 EVENTS[key] 里。        │
// │ 每个「事件条目」结构：                                                   │
// │ {                                                                       │
// │   title,     // 标题（赛事/活动名）                                      │
// │   date,      // 数据日期，用于「来源与日期」标注                          │
// │   source,    // 来源名称（如 HLTV / Liquipedia / TheSportsDB）           │
// │   sourceUrl, // 来源链接                                                 │
// │   summary,   // 一句话简介（可选）                                       │
// │   sections: [ // 内容区块，每块是「表格」或「纯文本」二选一               │
// │     { heading: '赛程', table: { header: ['日期','对阵'], rows: [...] } }, │
// │     { heading: '赛果', text: '...' },                                    │
// │   ],                                                                    │
// │ }                                                                       │
// └────────────────────────────────────────────────────────────────────────┘

const CATEGORIES = [
  { key: 'cs2',    name: 'CS2',       icon: '🎯' },
  { key: 'val',    name: '无畏契约',  icon: '🔫' },
  { key: 'lol',    name: '英雄联盟',  icon: '⚔️' },
  { key: 'sports', name: '体育',      icon: '⚽' },
  { key: 'movies', name: '电影演出',  icon: '🎬' },
];

const EVENTS = {
  cs2: [
    {
      title: 'PGL 新加坡 Major · 四分之一决赛',
      date: '2026-12-09',
      source: 'HLTV',
      sourceUrl: 'https://www.hltv.org/news/46196/pgl-major-singapore-playoff-bracket-set',
      summary: 'CS2 顶级赛事，季后赛对阵已出。',
      sections: [
        { heading: '赛程', table: { header: ['日期', '对阵'], rows: [
          ['12 月 10 日', 'G2 vs Ninjas in Pyjamas'],
          ['12 月 10 日', 'FUT vs Natus Vincere'],
          ['12 月 11 日', 'Vitality vs 1win'],
          ['12 月 11 日', 'FURIA vs Spirit'],
        ] } },
      ],
    },
    {
      title: '奥斯汀 Major 决赛',
      date: '2025-06-22',
      source: 'HLTV',
      sourceUrl: 'https://www.hltv.org/matches/2382619/vitality-vs-the-mongolz-blasttv-austin-major-2025',
      summary: 'Vitality 2:1 The MongolZ，经典决赛。',
      sections: [
        { heading: '赛果', text: 'Vitality　2 : 1　The MongolZ\nMirage 5–13 · Dust2 13–4 · Inferno 13–6' },
        { heading: 'Vitality 选手数据', table: { header: ['选手', '击杀–死亡', '每回合平均伤害'], rows: [
          ['apEX', '43–33', '94.1'],
          ['flameZ', '44–33', '75.5'],
          ['mezii', '47–33', '88.3'],
          ['ZywOo', '37–34', '78.3'],
          ['ropz', '41–38', '81.0'],
        ] } },
        { heading: 'The MongolZ 选手数据', table: { header: ['选手', '击杀–死亡', '每回合平均伤害'], rows: [
          ['Senzu', '45–41', '95.3'],
          ['Techno', '31–37', '61.3'],
          ['bLitz', '35–46', '72.5'],
          ['mzinho', '26–42', '55.1'],
          ['910', '33–47', '72.0'],
        ] } },
      ],
    },
  ],
  val: [
    {
      title: '无畏契约冠军巡回赛 (VCT) 大师赛',
      date: '2026-12-01',
      source: 'VLR.gg',
      sourceUrl: 'https://www.vlr.gg/',
      summary: '示例数据：Valorant 国际赛阶段对阵。',
      sections: [
        { heading: '赛程', table: { header: ['日期', '对阵'], rows: [
          ['12 月 13 日', 'EDG vs Paper Rex'],
          ['12 月 13 日', 'Fnatic vs Sentinels'],
          ['12 月 14 日', 'DRX vs Gen.G'],
        ] } },
        { heading: '赛果', text: '示例：EDG 2:0 Paper Rex（接入真实数据后替换）' },
      ],
    },
  ],
  lol: [
    {
      title: '英雄联盟 S16 全球总决赛',
      date: '2026-11-20',
      source: 'Liquipedia',
      sourceUrl: 'https://liquipedia.net/leagueoflegends/Main_Page',
      summary: '示例数据：全球总决赛小组赛。',
      sections: [
        { heading: '赛程', table: { header: ['日期', '对阵'], rows: [
          ['12 月 15 日', 'T1 vs BLG'],
          ['12 月 15 日', 'Gen.G vs TES'],
        ] } },
        { heading: '战队排名（示例）', table: { header: ['排名', '战队', '胜-负'], rows: [
          ['1', 'T1', '4-0'],
          ['2', 'BLG', '3-1'],
          ['3', 'Gen.G', '2-2'],
        ] } },
      ],
    },
  ],
  sports: [
    {
      title: '英超联赛 · 第 20 轮',
      date: '2026-12-07',
      source: 'TheSportsDB',
      sourceUrl: 'https://www.thesportsdb.com/',
      summary: '示例数据：本轮焦点战。',
      sections: [
        { heading: '赛果', table: { header: ['对阵', '比分'], rows: [
          ['阿森纳 vs 切尔西', '2 : 1'],
          ['曼城 vs 利物浦', '1 : 1'],
        ] } },
        { heading: '积分榜（示例）', table: { header: ['排名', '球队', '积分'], rows: [
          ['1', '曼城', '47'],
          ['2', '阿森纳', '45'],
          ['3', '利物浦', '44'],
        ] } },
      ],
    },
  ],
  movies: [
    {
      title: '本周院线新片',
      date: '2026-12-08',
      source: 'TheMovieDB (TMDB)',
      sourceUrl: 'https://www.themoviedb.org/',
      summary: '示例数据：本周上映电影与排片。',
      sections: [
        { heading: '上映', table: { header: ['片名', '上映日期', '类型'], rows: [
          ['《星际漫游》', '12 月 11 日', '科幻'],
          ['《冬夜》', '12 月 12 日', '剧情'],
        ] } },
        { heading: '简介', text: '示例：接入 TMDB 免费 API 后可展示真实片单、海报与评分。' },
      ],
    },
  ],
};

export function initStats(container) {
  container.innerHTML = '';
  const tabs = document.createElement('nav');
  tabs.className = 'event-tabs';
  const content = document.createElement('div');
  content.className = 'event-content';
  container.append(tabs, content);

  let active = CATEGORIES[0].key;

  function renderTabs() {
    tabs.replaceChildren();
    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${cat.icon} ${cat.name}`;
      btn.setAttribute('aria-pressed', String(cat.key === active));
      btn.className = cat.key === active ? 'active' : '';
      btn.onclick = () => { active = cat.key; renderTabs(); renderContent(); };
      tabs.append(btn);
    }
  }

  function renderContent() {
    content.replaceChildren();
    const items = EVENTS[active] || [];
    if (!items.length) {
      const p = document.createElement('p');
      p.className = 'event-empty';
      p.textContent = '该分类暂无数据。';
      content.append(p);
      return;
    }
    for (const ev of items) {
      const card = document.createElement('article');
      card.className = 'event-card';

      const head = document.createElement('header');
      const h3 = document.createElement('h3');
      h3.textContent = ev.title;
      const meta = document.createElement('p');
      meta.className = 'event-meta';
      meta.textContent = `数据日期 ${ev.date} · 来源 ${ev.source}`;
      const link = document.createElement('a');
      link.href = ev.sourceUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '查看来源 ↗';
      head.append(h3, meta, link);

      card.append(head);

      if (ev.summary) {
        const s = document.createElement('p');
        s.className = 'event-summary';
        s.textContent = ev.summary;
        card.append(s);
      }

      for (const sec of ev.sections) {
        const h4 = document.createElement('h4');
        h4.textContent = sec.heading;
        card.append(h4);
        if (sec.table) {
          const table = document.createElement('table');
          const thead = document.createElement('thead');
          const tr = document.createElement('tr');
          for (const h of sec.table.header) {
            const th = document.createElement('th');
            th.textContent = h;
            tr.append(th);
          }
          thead.append(tr);
          const tbody = document.createElement('tbody');
          for (const row of sec.table.rows) {
            const r = document.createElement('tr');
            for (const cell of row) {
              const td = document.createElement('td');
              td.textContent = cell;
              r.append(td);
            }
            tbody.append(r);
          }
          table.append(thead, tbody);
          card.append(table);
        } else if (sec.text) {
          const p = document.createElement('p');
          p.className = 'event-text';
          p.textContent = sec.text;
          card.append(p);
        }
      }
      content.append(card);
    }
  }

  renderTabs();
  renderContent();
}
