// Level-Boost: je 10 Level 2 % mehr auf Missionsbelohnungen.
// Gutgeschrieben wird er auf dem Server (functions/index.js, mitLevelBoost) - hier wird nur angezeigt.
(function () {
    const STUFE = 40; // Pixel je 10 Level auf der Leiste
    const prozent = level => Math.floor((level || 1) / 10) * 2;
    window.levelBoostPct = prozent;

    const ton = () => { const f = window.playBeepBase || window.playBeep; if (typeof f === 'function') f(1200, 0.05); };

    function baue() {
        let huelle = document.getElementById('levelboost-overlay');
        if (huelle) return huelle;
        huelle = document.createElement('div');
        huelle.id = 'levelboost-overlay';
        huelle.className = 'top-level';
        huelle.style.cssText = 'display:none; position:fixed; inset:0; z-index:100000; background:rgba(0,0,0,0.88); align-items:center; justify-content:center; font-family:monospace;';
        huelle.innerHTML = '<div style="background:#05100c; border:1px solid #0f8; box-shadow:0 0 30px rgba(0,255,136,0.4); border-radius:6px; padding:18px; width:min(340px, 90vw); max-height:82vh; box-sizing:border-box; display:flex; flex-direction:column; text-align:center; color:#ddd;">'
            + '<h3 style="color:#0f8; text-shadow:0 0 10px #0f8; margin:0 0 8px;">[ LEVEL-BOOST ]</h3>'
            + '<div data-teil="stand" style="font-size:0.85em; line-height:1.6;"></div>'
            + '<div data-teil="rolle" style="overflow-y:auto; margin:12px 0; border-top:1px solid rgba(0,255,136,0.25); border-bottom:1px solid rgba(0,255,136,0.25); min-height:120px;"></div>'
            + '<button type="button" class="btn-back" style="width:100%; flex-shrink:0;">SCHLIESSEN</button></div>';
        huelle.querySelector('button').onclick = () => window.schliesseLevelBoost();
        document.body.appendChild(huelle);
        return huelle;
    }

    // Leiste von oben (Level 0) nach unten, gefüllt bis zum eigenen Level.
    function leiste(level) {
        const ende = Math.max(100, (Math.floor(level / 10) + 4) * 10); // immer ein paar Stufen voraus
        const y = l => 16 + l / 10 * STUFE;
        const mitte = 'position:absolute; transform:translateY(-50%); white-space:nowrap;';
        let html = '<div style="position:relative; height:' + (y(ende) + 16) + 'px; font-size:12px;">'
            + '<div style="position:absolute; left:84px; top:' + y(0) + 'px; width:12px; height:' + (y(ende) - y(0)) + 'px; background:rgba(0,255,136,0.08); border:1px solid rgba(0,255,136,0.4); border-radius:7px;"></div>'
            + '<div style="position:absolute; left:85px; top:' + y(0) + 'px; width:12px; height:' + (y(level) - y(0)) + 'px; background:#0f8; box-shadow:0 0 10px #0f8; border-radius:7px;"></div>';
        for (let l = 0; l <= ende; l += 10) {
            const da = level >= l;
            html += '<div style="' + mitte + 'right:calc(100% - 74px); top:' + y(l) + 'px; color:' + (da ? '#0f8' : '#678') + ';">Level ' + l + '</div>'
                + '<div style="position:absolute; left:80px; top:' + (y(l) - 1) + 'px; width:22px; height:2px; background:' + (da ? '#cfe' : '#466') + ';"></div>'
                + '<div style="' + mitte + 'left:112px; top:' + y(l) + 'px; color:' + (da ? '#fff' : '#678') + '; font-weight:bold;">+' + prozent(l) + ' %</div>';
        }
        html += '<div data-teil="du" style="' + mitte + 'left:170px; top:' + y(level) + 'px; color:#000; background:#ffcc00; box-shadow:0 0 10px #ffcc00; border-radius:4px; padding:3px 7px; font-weight:bold;">◀ DU: ' + level + '</div>';
        return html + '</div>';
    }

    window.oeffneLevelBoost = function (level) {
        level = Math.max(1, Math.floor(level || 1));
        ton();
        const huelle = baue();
        const naechste = (Math.floor(level / 10) + 1) * 10;
        huelle.querySelector('[data-teil="stand"]').innerHTML = 'Level ' + level + ' · <b style="color:#0f8;">+' + prozent(level) + ' %</b> auf Missionsbelohnungen'
            + '<br><span style="color:#9ab;">Nächste Stufe: Level ' + naechste + ' · +' + prozent(naechste) + ' %</span>';
        const rolle = huelle.querySelector('[data-teil="rolle"]');
        rolle.innerHTML = leiste(level);
        huelle.style.display = 'flex';
        rolle.scrollTop = rolle.querySelector('[data-teil="du"]').offsetTop - rolle.clientHeight / 2; // eigene Stelle in die Mitte
    };

    window.schliesseLevelBoost = function () {
        const huelle = document.getElementById('levelboost-overlay');
        if (huelle) huelle.style.display = 'none';
    };
})();
