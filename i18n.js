{
const DICT = {
  en: {
    editRatings: "Edit ratings", soundOn: "Sound: on", soundOff: "Sound: off",
    captains: "Captains", capA: "Captain A", capB: "Captain B", starts: "Starts first", coin: "Coin flip",
    clock: "Clock", useClock: "Use clock", turnSecs: "Seconds per turn", reserveSecs: "Reserve per captain (s)",
    clockHint: "When the turn runs out the reserve is spent; with no reserve left, the selected team is confirmed or one is picked at random.",
    poolTitle: "Team pool", poolMax: "Max teams in the pool", poolRandom: "Random draw", poolTop: "Top OVR",
    poolEast: "East", poolWest: "West", clear: "Clear",
    poolCount: "{n} / {max} teams selected",
    poolHint: "Only these teams can be picked or banned. Click a team to add or remove it.",
    poolFull: "The pool is full (max {max}). Remove a team first or raise the max.",
    poolNeed: "The sequence uses {need} teams: select at least {need} (you have {n}).",
    poolMaxLow: "The max is lower than the {need} teams the sequence uses. Raise it.",
    seqTitle: "Ban and pick sequence", p_quick: "Quick 1v1", p_bo3: "Best of 3", p_bo5: "Best of 5", p_custom: "Custom",
    bansPer: "Bans per captain", picksPer: "Picks per captain", generate: "Generate",
    addStep: "Add step:", step1ban: "1st ban", step2ban: "2nd ban", step1pick: "1st pick", step2pick: "2nd pick",
    seqHint: "\"1st\" is the captain who starts and \"2nd\" the other. Click a step to remove it.",
    seqEmpty: "No steps yet.", seqDel: "Remove step", stF: "1st", stS: "2nd",
    seqInfo: "Picks: {pf} / {ps} · Bans: {bf} / {bs} · {total} steps (max 30).",
    resume: "Resume saved draft", start: "Start draft", reserve: "Reserve",
    all: "All", east: "East", west: "West", byOvr: "By OVR", byName: "By name",
    undo: "Undo", restart: "Restart", pause: "Pause", unpause: "Resume", confirmBan: "Ban", confirmPick: "Pick", paused: "Paused",
    turnBan: "bans", turnPick: "picks", coinToast: "Coin flip: {name} starts",
    titlePicks: "Picks", titleBans: "Bans", slotPick: "Pick {n}", avgOvr: "Avg OVR", auto: "random",
    detailEmpty: "Hover or tap a team to see its OVR and starting five.",
    detailMeta: "OVR {ovr} · {conf} Conference · Starters avg {avg}", confE: "East", confW: "West", unavailable: "unavailable",
    count1: "{n} team", countN: "{n} teams", sumAvg: "Avg OVR {v}",
    series: "Series", seriesHint: "Each captain uses a different team per game.", game: "Game", winner: "Winner",
    teamOf: "{name}'s team, game {n}", winnerOf: "Game {n} winner", winsSeries: "{name} wins!",
    bans: "Bans", noBans: "No bans.", banOf: "{team} (ban by {name})",
    newDraft: "New draft", changeSetup: "Change setup",
    ratingsTitle: "Team ratings", ratingsHint: "Approximate values: adjust them to your 2K version. Saved in this browser.",
    close: "Close", resetTeam: "Restore this team", resetAll: "Restore all",
    ovrTeam: "Team OVR", avgStarters: "Starters avg", starter: "Starter", pos: "Pos.", ovr: "OVR",
    starterName: "Starter {n} name", starterPos: "Starter {n} position", starterOvr: "Starter {n} OVR",
    exportImport: "Export / import JSON", showMine: "Show my ratings", copy: "Copy", importBtn: "Import pasted text",
    ioShown: "Copy this text to save or share it.", copied: "Copied.", selected: "Selected: press Ctrl+C to copy.",
    imported: "Imported {n} teams.", badJson: "That text is not valid JSON.",
    catsLabel: "Teams to include", cat_current: "Current", cat_classic: "Classic", cat_allTime: "All-Time",
    randomize: "Randomize matchups", clearMatchups: "Clear matchups",
    detailMetaCat: "{cat} · OVR {ovr} · {conf} Conference · Starters avg {avg}",
    logosTitle: "Team logos", logosHint: "Choose or drop image files named by team code (ATL.png, BOS.png…) or by id for one specific team (CHI96.png). They stay in this browser only.",
    logosPick: "Choose images", logosClear: "Remove my logos", logosCount: "{n} logos loaded", logosAdded: "Added {n}, skipped {s} (name not recognised, not an image, or over 2 MB).", logosNoSave: "Logos work for this visit but could not be saved in this browser.",
    cancel: "Cancel", yes: "Yes",
    askRestart: "Restart the draft? All picks and bans will be lost.",
    askResetAll: "Restore the ratings of all 30 teams to factory values?"
  },
  es: {
    editRatings: "Editar ratings", soundOn: "Sonido: sí", soundOff: "Sonido: no",
    captains: "Capitanes", capA: "Capitán A", capB: "Capitán B", starts: "Empieza", coin: "Moneda al aire",
    clock: "Reloj", useClock: "Usar reloj", turnSecs: "Segundos por turno", reserveSecs: "Reserva por capitán (s)",
    clockHint: "Si se acaba el turno se gasta la reserva; si no queda reserva, se confirma el equipo seleccionado o se elige uno al azar.",
    poolTitle: "Pool de equipos", poolMax: "Máximo de equipos en el pool", poolRandom: "Sortear al azar", poolTop: "Mejores OVR",
    poolEast: "Este", poolWest: "Oeste", clear: "Vaciar",
    poolCount: "{n} / {max} equipos elegidos",
    poolHint: "Solo estos equipos se pueden pickear o banear. Tocá un equipo para agregarlo o sacarlo.",
    poolFull: "El pool está lleno (máx. {max}). Sacá un equipo o subí el máximo.",
    poolNeed: "La secuencia usa {need} equipos: elegí al menos {need} (tenés {n}).",
    poolMaxLow: "El máximo es menor que los {need} equipos que usa la secuencia. Subilo.",
    seqTitle: "Secuencia de bans y picks", p_quick: "1v1 rápido", p_bo3: "Serie Bo3", p_bo5: "Serie Bo5", p_custom: "Personalizado",
    bansPer: "Bans por capitán", picksPer: "Picks por capitán", generate: "Generar",
    addStep: "Agregar paso:", step1ban: "1º ban", step2ban: "2º ban", step1pick: "1º pick", step2pick: "2º pick",
    seqHint: "\"1º\" es el capitán que empieza y \"2º\" el otro. Tocá un paso para borrarlo.",
    seqEmpty: "Sin pasos todavía.", seqDel: "Borrar paso", stF: "1º", stS: "2º",
    seqInfo: "Picks: {pf} / {ps} · Bans: {bf} / {bs} · {total} pasos (máx. 30).",
    resume: "Continuar draft guardado", start: "Empezar draft", reserve: "Reserva",
    all: "Todos", east: "Este", west: "Oeste", byOvr: "Por OVR", byName: "Por nombre",
    undo: "Deshacer", restart: "Reiniciar", pause: "Pausar", unpause: "Reanudar", confirmBan: "Banear", confirmPick: "Elegir", paused: "Pausa",
    turnBan: "banea", turnPick: "elige", coinToast: "Moneda al aire: empieza {name}",
    titlePicks: "Picks", titleBans: "Bans", slotPick: "Pick {n}", avgOvr: "OVR promedio", auto: "al azar",
    detailEmpty: "Pasá el mouse o tocá un equipo para ver su OVR y sus 5 titulares.",
    detailMeta: "OVR {ovr} · Conferencia {conf} · Promedio titulares {avg}", confE: "Este", confW: "Oeste", unavailable: "no disponible",
    count1: "{n} equipo", countN: "{n} equipos", sumAvg: "OVR promedio {v}",
    series: "Serie", seriesHint: "Cada capitán usa un equipo distinto por partido.", game: "Partido", winner: "Ganador",
    teamOf: "Equipo de {name}, partido {n}", winnerOf: "Ganador del partido {n}", winsSeries: "¡Gana {name}!",
    bans: "Bans", noBans: "Sin bans.", banOf: "{team} (ban de {name})",
    newDraft: "Nuevo draft", changeSetup: "Cambiar configuración",
    ratingsTitle: "Ratings de equipos", ratingsHint: "Valores aproximados: ajustalos a tu versión de 2K. Se guardan en este navegador.",
    close: "Cerrar", resetTeam: "Restaurar este equipo", resetAll: "Restaurar todos",
    ovrTeam: "OVR equipo", avgStarters: "Promedio titulares", starter: "Titular", pos: "Pos.", ovr: "OVR",
    starterName: "Nombre titular {n}", starterPos: "Posición titular {n}", starterOvr: "OVR titular {n}",
    exportImport: "Exportar / importar JSON", showMine: "Mostrar mis ratings", copy: "Copiar", importBtn: "Importar lo pegado",
    ioShown: "Copiá este texto para guardarlo o compartirlo.", copied: "Copiado.", selected: "Seleccionado: copialo con Ctrl+C.",
    imported: "Importados {n} equipos.", badJson: "El texto no es un JSON válido.",
    catsLabel: "Equipos a incluir", cat_current: "Actuales", cat_classic: "Clásicos", cat_allTime: "All-Time",
    randomize: "Sortear enfrentamientos", clearMatchups: "Limpiar enfrentamientos",
    detailMetaCat: "{cat} · OVR {ovr} · Conferencia {conf} · Promedio titulares {avg}",
    logosTitle: "Logos de equipos", logosHint: "Elegí o arrastrá imágenes con el código del equipo como nombre (ATL.png, BOS.png…) o con el id para un equipo puntual (CHI96.png). Quedan solo en este navegador.",
    logosPick: "Elegir imágenes", logosClear: "Quitar mis logos", logosCount: "{n} logos cargados", logosAdded: "Agregados {n}, omitidos {s} (nombre no reconocido, no es imagen o pesa más de 2 MB).", logosNoSave: "Los logos funcionan en esta visita pero no se pudieron guardar en este navegador.",
    cancel: "Cancelar", yes: "Sí",
    askRestart: "¿Reiniciar el draft? Se pierden todos los picks y bans.",
    askResetAll: "¿Restaurar los ratings de los 30 equipos a los valores de fábrica?"
  }
};
window.I18N_DICT = DICT; // exposed for tests
let lang = "en";
try { const v = JSON.parse(localStorage.getItem("cd2k.lang")); if (DICT[v]) lang = v; } catch {}
window.getLang = () => lang;
window.t = (k, v) => {
  let s = DICT[lang][k] ?? DICT.en[k] ?? k;
  if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
  return s;
};
window.applyStatic = () => {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(e => e.textContent = t(e.dataset.i18n));
  document.querySelectorAll("[data-i18n-ph]").forEach(e => e.placeholder = t(e.dataset.i18nPh));
  document.querySelectorAll("#langSeg button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
};
window.setLang = l => {
  if (!DICT[l]) return;
  lang = l;
  try { localStorage.setItem("cd2k.lang", JSON.stringify(l)); } catch {}
  applyStatic();
};
}
