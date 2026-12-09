const lineups = {
  Vitality: [['apEX','43–33','94.1'],['flameZ','44–33','75.5'],['mezii','47–33','88.3'],['ZywOo','37–34','78.3'],['ropz','41–38','81.0']],
  'The MongolZ': [['Senzu','45–41','95.3'],['Techno','31–37','61.3'],['bLitz','35–46','72.5'],['mzinho','26–42','55.1'],['910','33–47','72.0']]
};
export function initStats(container) {
  container.innerHTML = `<section class="match-stats"><small>赛程快照 · 2026 年 12 月 9 日</small><h3>PGL 新加坡 Major · 四分之一决赛</h3>
<table><thead><tr><th>日期</th><th>对阵</th></tr></thead><tbody><tr><td>12 月 10 日</td><td>G2 vs Ninjas in Pyjamas</td></tr><tr><td>12 月 10 日</td><td>FUT vs Natus Vincere</td></tr><tr><td>12 月 11 日</td><td>Vitality vs 1win</td></tr><tr><td>12 月 11 日</td><td>FURIA vs Spirit</td></tr></tbody></table><p><a href="https://www.hltv.org/news/46196/pgl-major-singapore-playoff-bracket-set" target="_blank" rel="noopener noreferrer">HLTV 对阵公告</a></p><hr><small>经典赛果 · 2025 年 6 月 22 日</small>
    <h3>奥斯汀 Major 决赛</h3><p><b>Vitality　2 : 1　The MongolZ</b></p>
    <p>Mirage　5–13<br>Dust2　13–4<br>Inferno　13–6</p>
    <label>全场选手数据　<select aria-label="选择查看的战队"><option>Vitality</option><option>The MongolZ</option></select></label>
    <table style="margin:14px 0;width:100%;text-align:left"><thead><tr><th>选手</th><th>击杀–死亡</th><th>每回合平均伤害</th></tr></thead><tbody></tbody></table>
    <p><a style="color:#aacbff" href="https://www.hltv.org/matches/2382619/vitality-vs-the-mongolz-blasttv-austin-major-2025" target="_blank" rel="noopener noreferrer">本场 HLTV 数据来源</a></p>
    <a style="color:#aacbff" href="https://www.hltv.org/matches" target="_blank" rel="noopener noreferrer">在 HLTV 查看今日对阵</a></section>`;
  const team = container.querySelector('select');
  function renderTeam() {
    const rows = lineups[team.value].map(player => {
      const row = document.createElement('tr');
      for (const stat of player) row.insertCell().textContent = stat;
      return row;
    });
    container.querySelector('table:last-of-type tbody').replaceChildren(...rows);
  }
  team.addEventListener('change',renderTeam);
  renderTeam();
}
