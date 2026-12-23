const MODULE_ID = "travel-time-ruler";

/** Distance units the module understands, keyed by lowercase scene unit, as kilometres per unit. */
const DISTANCE_UNITS = {
  mi: 1.609344, mile: 1.609344, miles: 1.609344,
  km: 1, kilometer: 1, kilometers: 1, kilometre: 1, kilometres: 1
};

/** Speed units for the pace settings, as kilometres per hour per unit. */
const SPEED_UNITS = {
  mph: { km: 1.609344, label: "mph" },
  kmh: { km: 1, label: "km/h" }
};

const PACE_KEYS = ["fast", "normal", "slow"];

const escape = (text) => foundry.utils.escapeHTML(String(text ?? ""));

/** Kilometres per scene distance unit, or null if the scene isn't in miles or kilometres. */
function sceneUnitKm(scene) {
  return DISTANCE_UNITS[scene?.grid.units?.trim().toLowerCase()] ?? null;
}

/** Whether travel time applies to this scene: measured in mi/km and not switched off by the GM. */
function isTravelScene(scene = canvas.scene) {
  if (!sceneUnitKm(scene)) return false;
  return scene.getFlag(MODULE_ID, "enabled") !== false;
}

function formatDuration(hours) {
  const totalMinutes = Math.round(hours * 60);
  if (totalMinutes < 1) return "<1m";
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** The current pace: key, speed and speed unit from the settings. */
function currentPace() {
  const key = game.settings.get(MODULE_ID, "pace");
  const unit = SPEED_UNITS[game.settings.get(MODULE_ID, "speedUnit")] ?? SPEED_UNITS.mph;
  const speed = game.settings.get(MODULE_ID, `speed.${key}`);
  return { key, speed, unit };
}

/** Travel time for a distance measured in the scene's units, at the current pace and multiplier. */
function computeTravel(distance, scene = canvas.scene) {
  const pace = currentPace();
  const multiplier = game.settings.get(MODULE_ID, "multiplier") || 1;
  const km = distance * sceneUnitKm(scene);
  const hours = pace.speed > 0 ? (km / (pace.speed * pace.unit.km)) * multiplier : 0;
  return {
    distance,
    units: scene.grid.units,
    hours,
    seconds: Math.round(hours * 60) * 60,
    pace: pace.key,
    text: formatDuration(hours)
  };
}

/** Travel-time suffix for a ruler label, or null when not applicable. */
function travelLabel(distance) {
  if (!isTravelScene() || !Number.isFinite(distance) || distance <= 0) return null;
  if (!(currentPace().speed > 0)) return null;
  const t = computeTravel(distance);
  return `~${t.text} (${t.pace})`;
}

/** Append the travel time to whichever units field the label template renders. */
function addTravelToContext(context, waypoint) {
  if (!context) return context;
  const suffix = travelLabel(waypoint.measurement?.distance);
  if (!suffix) return context;
  // Token ruler renders cost.total + cost.units; the plain ruler has no cost and renders units.
  if (typeof context.cost?.units === "string") context.cost.units += ` · ${suffix}`;
  else if (typeof context.units === "string") context.units += ` · ${suffix}`;
  return context;
}

/* -------------------------------------------- */
/*  Settings                                    */
/* -------------------------------------------- */

Hooks.once("init", () => {
  const world = { scope: "world", config: true };
  game.settings.register(MODULE_ID, "speedUnit", {
    ...world,
    name: "Speed unit",
    hint: "Unit of the pace speeds below. Changing it does not convert the numbers: update them too.",
    type: String,
    choices: { mph: "Miles per hour", kmh: "Kilometres per hour" },
    default: "mph"
  });
  const defaults = { fast: 4, normal: 3, slow: 2 };
  for (const key of PACE_KEYS) {
    game.settings.register(MODULE_ID, `speed.${key}`, {
      ...world,
      name: `${key[0].toUpperCase()}${key.slice(1)} pace speed`,
      hint: key === "normal"
        ? "Travel speed per hour, in the speed unit. D&D 5e: fast 4, normal 3, slow 2 mph (≈ 6.5 / 5 / 3 km/h)."
        : "Travel speed per hour, in the speed unit.",
      type: Number,
      default: defaults[key]
    });
  }
  game.settings.register(MODULE_ID, "pace", {
    ...world,
    name: "Travel pace",
    hint: "The pace used for travel times. Also set from the Travel Pace button in the token controls.",
    type: String,
    choices: { fast: "Fast", normal: "Normal", slow: "Slow" },
    default: "normal"
  });
  game.settings.register(MODULE_ID, "multiplier", {
    ...world,
    name: "Terrain / crowd multiplier",
    hint: "Multiplies travel time, e.g. 1.5 for crowded city streets, 2 for difficult terrain.",
    type: Number,
    range: { min: 0.25, max: 4, step: 0.25 },
    default: 1
  });
  game.settings.register(MODULE_ID, "travelCard", {
    ...world,
    name: "GM travel card",
    hint: "After a token moves on a travel scene, whisper the GM a card to advance the world clock.",
    type: Boolean,
    default: true
  });
});

/* -------------------------------------------- */
/*  Rulers                                      */
/* -------------------------------------------- */

// Extend whatever ruler classes are configured (core or system) once systems have set theirs.
/** Subclass a ruler class so its waypoint labels include the travel time. */
function withTravelTime(Base) {
  return class extends Base {
    _getWaypointLabelContext(waypoint, state) {
      return addTravelToContext(super._getWaypointLabelContext(waypoint, state), waypoint);
    }
  };
}

Hooks.once("setup", () => {
  CONFIG.Token.rulerClass = withTravelTime(CONFIG.Token.rulerClass);
  CONFIG.Canvas.rulerClass = withTravelTime(CONFIG.Canvas.rulerClass);
});

/* -------------------------------------------- */
/*  Pace button                                 */
/* -------------------------------------------- */

Hooks.on("getSceneControlButtons", (controls) => {
  const tokens = controls.tokens;
  if (!tokens) return;
  tokens.tools.travelPace = {
    name: "travelPace",
    title: "Travel Pace",
    icon: "fa-solid fa-person-hiking",
    order: Object.keys(tokens.tools).length,
    button: true,
    visible: game.user.isGM,
    onChange: () => openPaceDialog()
  };
});

async function openPaceDialog() {
  const { key: pace, unit } = currentPace();
  const multiplier = game.settings.get(MODULE_ID, "multiplier");
  const scene = canvas.scene;
  const options = PACE_KEYS.map((key) => {
    const speed = game.settings.get(MODULE_ID, `speed.${key}`);
    return `<option value="${key}" ${key === pace ? "selected" : ""}>${key} (${speed} ${unit.label})</option>`;
  }).join("");

  // Per-scene switch, offered only where it can apply.
  const sceneField = sceneUnitKm(scene)
    ? `<div class="form-group">
         <label>Travel time on this scene</label>
         <input type="checkbox" name="enabled" ${isTravelScene(scene) ? "checked" : ""}>
       </div>`
    : `<p class="hint">This scene is measured in "${escape(scene?.grid.units ?? "—")}". Travel time works on scenes in mi or km.</p>`;

  const content = `
    <div class="form-group">
      <label>Pace</label>
      <select name="pace">${options}</select>
    </div>
    <div class="form-group">
      <label>Terrain / crowd multiplier</label>
      <input type="number" name="multiplier" value="${multiplier}" min="0.25" max="4" step="0.25">
    </div>
    ${sceneField}
    <p class="hint">Pace speeds and units are in Configure Settings → Travel Time Ruler.</p>`;

  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: "Travel Pace", icon: "fa-solid fa-person-hiking" },
    content,
    ok: {
      label: "Save",
      callback: (event, button) => {
        const els = button.form.elements;
        return {
          pace: els.pace.value,
          multiplier: Number(els.multiplier.value),
          enabled: els.enabled ? els.enabled.checked : null
        };
      }
    },
    rejectClose: false
  });
  if (!result) return;
  await game.settings.set(MODULE_ID, "pace", result.pace);
  if (Number.isFinite(result.multiplier) && result.multiplier > 0) {
    await game.settings.set(MODULE_ID, "multiplier", result.multiplier);
  }
  if (result.enabled !== null && result.enabled !== isTravelScene(scene)) {
    await scene.setFlag(MODULE_ID, "enabled", result.enabled);
  }
}

/* -------------------------------------------- */
/*  GM travel card                              */
/* -------------------------------------------- */

function samePoint(a, b) {
  if (!a || !b) return false;
  return Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);
}

/** Distance accumulated per token across the legs of one multi-waypoint movement. */
const legTotals = new Map();

Hooks.on("moveToken", (tokenDoc, movement) => {
  // One client creates the card: the active GM.
  if (!game.users.activeGM?.isSelf) return;
  if (!game.settings.get(MODULE_ID, "travelCard")) return;
  const scene = tokenDoc.parent;
  if (!isTravelScene(scene) || !(currentPace().speed > 0)) return;

  // Each leg gets its own movement id. A leg continues the trip when it is chained to the
  // previous leg (which still had pending waypoints) and starts where that leg ended.
  const key = tokenDoc.uuid;
  const prev = legTotals.get(key);
  const continues = prev && movement.chain?.includes(prev.id) && samePoint(prev.end, movement.origin);
  // Teleports (e.g. ring-wrap regions) cover no travel distance.
  const teleported = movement.passed?.waypoints?.some((w) => CONFIG.Token.movement.actions[w.action]?.teleport);
  const legDistance = teleported ? 0 : (movement.passed?.distance ?? 0);
  const distance = (continues ? prev.distance : 0) + legDistance;
  if (movement.pending?.waypoints?.length) {
    legTotals.set(key, { id: movement.id, end: movement.destination, distance });
    return;
  }
  legTotals.delete(key);
  if (!Number.isFinite(distance) || distance < 0.01) return;

  const t = computeTravel(distance, scene);
  ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ token: tokenDoc }),
    whisper: game.users.filter((u) => u.isGM).map((u) => u.id),
    content: travelCardContent(tokenDoc.name, t, false),
    flags: { [MODULE_ID]: { travel: { name: tokenDoc.name, ...t }, done: false } }
  });
});

function distanceText(t) {
  return `${t.distance.toFixed(2)} ${escape(t.units)}`;
}

function travelCardContent(name, t, done) {
  const summary = `<p><strong>${escape(name)}</strong> traveled <strong>${distanceText(t)}</strong>, ~${t.text} at ${t.pace} pace.</p>`;
  if (done) return `<div class="ttr-card">${summary}<p><em>${done}</em></p></div>`;
  return `<div class="ttr-card">${summary}
    <button type="button" data-ttr-action="advance"><i class="fa-solid fa-clock"></i> Advance time</button>
    <button type="button" data-ttr-action="announce"><i class="fa-solid fa-bullhorn"></i> Advance &amp; tell players</button>
  </div>`;
}

Hooks.on("renderChatMessageHTML", (message, html) => {
  const data = message.getFlag(MODULE_ID, "travel");
  if (!data || message.getFlag(MODULE_ID, "done")) return;
  for (const button of html.querySelectorAll("[data-ttr-action]")) {
    if (!game.user.isGM) { button.remove(); continue; }
    button.addEventListener("click", () => resolveTravelCard(message, data, button.dataset.ttrAction === "announce"));
  }
});

/** Ids of travel cards being resolved on this client, so a double-click can't advance twice. */
const resolving = new Set();

async function resolveTravelCard(message, t, announce) {
  if (resolving.has(message.id) || message.getFlag(MODULE_ID, "done")) return;
  resolving.add(message.id);
  try {
    await message.update({
      content: travelCardContent(t.name, t, `Clock advanced ${t.text}${announce ? ", players told" : ""}.`),
      [`flags.${MODULE_ID}.done`]: true
    });
    await game.time.advance(t.seconds);
    if (announce) {
      ChatMessage.create({
        content: `<p>The party travels <strong>${distanceText(t)}</strong>. About <strong>${t.text}</strong> pass.</p>`
      });
    }
  } finally {
    resolving.delete(message.id);
  }
}
