const WARRIOR_GEAR = [
  ["topStyle", "tunic", ITEM_NAMES.topStyle.tunic, 2],
  ["ex", "sword", ITEM_NAMES.ex.sword, 3],
  ["ex", "shield", ITEM_NAMES.ex.shield, 5],
  ["topStyle", "armor", ITEM_NAMES.topStyle.armor, 7],
  ["hat", "knight", ITEM_NAMES.hat.knight, 9],
];
const LOCKS = [
  ["hat", "cowboy", ITEM_NAMES.hat.cowboy, 2],
  ["ex", "backpack", ITEM_NAMES.ex.backpack, 2],
  ["ex", "scarf", ITEM_NAMES.ex.scarf, 2],
  ["topStyle", "jacket", ITEM_NAMES.topStyle.jacket, 2],
  ["hat", "tophat", ITEM_NAMES.hat.tophat, 3],
  ["glasses", "shades", ITEM_NAMES.glasses.shades, 3],
  ["topStyle", "stripes", ITEM_NAMES.topStyle.stripes, 3],
  ["ex", "cape", ITEM_NAMES.ex.cape, 4],
  ["ex", "bowtie", ITEM_NAMES.ex.bowtie, 4],
  ["hat", "wizard", ITEM_NAMES.hat.wizard, 5],
  ["hat", "crown", ITEM_NAMES.hat.crown, 6],
  ...WARRIOR_GEAR,
];
const lockLv = (c, k) => {
  if (
    Object.values(TOWN_GEAR).some(
      (gear) => gear.slot === c && gear.value === k && gearEarned(gear),
    )
  )
    return 0;
  const e = LOCKS.find((x) => x[0] === c && x[1] === k);
  return e ? e[3] : 0;
};
const TITLES = [
  "Noob",
  "Castle Page",
  "Squire-At-Arms",
  "Armored Squire",
  "Vanguard Shield-Bearer",
  "Realm Defender",
  "Sworn Knight",
  "Realm Champion",
  "Royal Paladin",
  "Legendary Grandmaster",
];
const LV_START = (n) => 40 * n * (n - 1);
function lvOf(xp) {
  let n = 1;
  while (n < 10 && xp >= LV_START(n + 1)) n++;
  return n;
}
const ttl = (n) => TITLES[Math.min(n, TITLES.length) - 1];
function lvInfo() {
  const n = lvOf(S.xp),
    a = LV_START(n);
  if (n >= 10) return { n, a, b: a, need: 1, into: 1, pct: 100, max: true };
  const b = LV_START(n + 1);
  return {
    n,
    a,
    b,
    need: b - a,
    into: S.xp - a,
    pct: ((S.xp - a) / (b - a)) * 100,
  };
}
function award(k, amt) {
  if (S.aw.d !== today()) S.aw = { d: today(), k: {} };
  if (S.aw.k[k]) return 0;
  S.aw.k[k] = 1;
  S.xp += amt;
  S.life = (S.life || 0) + amt;
  S.nb.xp[S.nb.cur] = (S.nb.xp[S.nb.cur] || 0) + amt;
  save();
  return amt;
}
function drawHero() {
  const info = lvInfo();
  DailyWalkReact.renderLevelHero({
    level: info.n,
    title: ttl(info.n),
    into: info.into,
    need: info.need,
    percent: info.pct,
    max: info.max,
    icon: icoSvg,
    iconTextParts,
  });
}
let toastTimer;
function toast(t) {
  const props = { message: t, icon: icoSvg, iconTextParts };
  DailyWalkReact.renderToast({ ...props, visible: false });
  // Force the animation to restart, including for repeated messages.
  $("toast").getBoundingClientRect();
  DailyWalkReact.renderToast({ ...props, visible: true });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => DailyWalkReact.renderToast({ ...props, visible: false }), 2700);
}
let floatingXP = [];
let floatingXPId = 0;
function renderFloatingXP() {
  DailyWalkReact.renderFloatingXP({ items: floatingXP, icon: icoSvg, iconTextParts });
}
function floatXP(x, y, t) {
  const id = ++floatingXPId;
  floatingXP.push({ id, x, y, text: t });
  renderFloatingXP();
  setTimeout(() => {
    floatingXP = floatingXP.filter((item) => item.id !== id);
    renderFloatingXP();
  }, 1000);
}
function levelUp(n) {
  DailyWalkReact.renderLevelUp({
    level: n,
    title: ttl(n),
    unlocks: LOCKS.filter((x) => x[3] === n).map((x) => x[2]),
    icon: icoSvg,
    iconTextParts,
  });
  setTimeout(() => {
    $("lu").classList.add("show");
    burst(innerWidth / 2, innerHeight / 3, 44, CONF);
  }, 700);
}
let wTab = "gear";
let wGearGroup = "Hats";
let colorEditor = null;
const TABS = [
  ["gear:Hats", "Hats"],
  ["gear:Tops", "Tops"],
  ["gear:Pants", "Pants"],
  ["gear:Shoes", "Shoes"],
  ["gear:Accessories", "Accessories"],
  ["person", "Appearance"],
  ["warrior", "Warrior gear"],
  ["pets", "Pets"],
  ["face", "Face"],
  ["extras", "Extras"],
];
const APPEARANCE_OPTIONS = {
  gender: [["female", "Female"], ["male", "Male"]],
  skin: cn(SKIN),
  hair: [["none", "Bald"], ["short", "Short"], ["long", "Long"], ["curly", "Curly"], ["ponytail", "Ponytail"]],
  hairColor: cn(HAIR_COLOR),
  eyeColor: cn(EYE_COLOR),
};
const TOP_STYLES = Object.entries(ITEM_NAMES.topStyle);
function optionCards(list, cur, pick, cat) {
  return list.map(([value, name]) => {
    const selected = value === cur;
    const need = cat ? lockLv(cat, value) : 0;
    const locked = need > lvOf(S.xp);
    return {
      id: value, name, selected, locked,
      description: selected ? "Equipped ✓" : locked ? "Unlocks at level " + need : "Equip",
      onSelect: () => pick(value),
    };
  });
}
function topSections(p) {
  const cards = optionCards(TOP_STYLES, p.topStyle, (v) => {
    colorEditor = "top";
    setP("topStyle", v);
  }, "topStyle");
  const blocks = [{ type: "grid", cards }];
  if (colorEditor === "top")
    blocks.push({ type: "choice", section: wardrobeChoice("Color", "topColor", cn(COL)) });
  return blocks;
}
function townGearCards(items, p) {
  return items.map((gear) => {
    const earned = gearEarned(gear);
    const unlocked = earned || (gear.slot === "hat" && lockLv("hat", gear.value) <= lvOf(S.xp));
    const equipped = gear.slot === "ex"
      ? !!p.ex[gear.value]
      : p[gear.slot] === gear.value &&
        (gear.slot !== "pantsStyle" || p.pants !== "none") &&
        (gear.slot !== "shoeStyle" || p.shoes !== "none");
    const sources = NBK.filter((id) => townRewards(id).includes(gear));
    return {
      id: gear.slot + ":" + gear.value,
      name: gear.name,
      selected: equipped,
      locked: !unlocked,
      description: equipped
        ? "Equipped ✓ · Tap to remove"
        : unlocked ? "Equip" : "Help " + sources.map((id) => NB[id].n).join(" or "),
      onSelect: () => {
        if (gear.slot === "ex") {
          colorEditor = null;
          p.ex[gear.value] = !p.ex[gear.value];
          save();
          paint();
          buildWd();
          if (PG === "t") townInit();
        } else {
          colorEditor = !equipped && gear.slot === "pantsStyle" ? "pants" :
            !equipped && gear.slot === "shoeStyle" ? "shoes" : null;
          if (!equipped && gear.slot === "pantsStyle" && p.pants === "none") p.pants = "black";
          if (!equipped && gear.slot === "shoeStyle" && p.shoes === "none") p.shoes = "black";
          const fallback = gear.slot === "pantsStyle" || gear.slot === "shoeStyle" ? "classic" : "none";
          setP(gear.slot, equipped ? fallback : gear.value);
        }
      },
    };
  });
}
function pantsSections(p) {
  const cards = optionCards([["classic", ITEM_NAMES.pantsStyle.classic]], p.pantsStyle, () => {
    colorEditor = "pants";
    if (p.pants === "none") p.pants = "black";
    setP("pantsStyle", "classic");
  });
  cards.push(...townGearCards(TOWN_CLOTHING.filter((gear) => gear.slot === "pantsStyle"), p));
  const blocks = [{ type: "grid", cards }];
  if (colorEditor === "pants")
    blocks.push({ type: "choice", section: wardrobeChoice("Pants color", "pants", cn(PANTS)) });
  return blocks;
}
function shoeSections(p) {
  const cards = optionCards([["classic", ITEM_NAMES.shoeStyle.classic], ["none", "No shoes"]],
    p.shoes === "none" ? "none" : p.shoeStyle, (v) => {
      colorEditor = v === "none" ? null : "shoes";
      if (v === "none") setP("shoes", "none");
      else {
        if (p.shoes === "none") p.shoes = "black";
        setP("shoeStyle", "classic");
      }
    });
  cards.push(...townGearCards(TOWN_CLOTHING.filter((gear) => gear.slot === "shoeStyle"), p));
  const blocks = [{ type: "grid", cards }];
  if (colorEditor === "shoes" && p.shoes !== "none")
    blocks.push({ type: "choice", section: wardrobeChoice("Shoe color", "shoes", cn(SHOES)) });
  return blocks;
}
function setP(k, v) {
  S.p[k] = v;
  save();
  paint();
  buildWd();
  if (PG === "t") townInit();
}
function wardrobeChoice(title, field, options) {
  return {
    title,
    options,
    value: S.p[field],
    popping: popTok && popTok.startsWith(title + ":") ? popTok.slice(title.length + 1) : null,
    onSelect: (value) => {
      popTok = title + ":" + value;
      setP(field, value);
      const selected = [...document.querySelectorAll("#wbody .chips")].find(
        (group) => group.dataset.k === title,
      );
      selected?.querySelector(".chip.on")?.focus({ preventScroll: true });
    },
  };
}
function wardrobePanelProps(tab, p) {
  const props = { tab, icon: icoSvg, iconTextParts };
  if (tab === "person") {
    props.sections = [
      wardrobeChoice("Gender", "gender", APPEARANCE_OPTIONS.gender),
      wardrobeChoice("Skin color", "skin", APPEARANCE_OPTIONS.skin),
      wardrobeChoice("Hair type", "hair", APPEARANCE_OPTIONS.hair),
      wardrobeChoice("Hair color", "hairColor", APPEARANCE_OPTIONS.hairColor),
      wardrobeChoice("Eye color", "eyeColor", APPEARANCE_OPTIONS.eyeColor),
    ];
  } else if (tab === "face") {
    props.sections = [
      wardrobeChoice("Eyes", "eyes", [
        ["normal", "Normal"], ["round", "Round"], ["happy", "Happy"], ["wink", "Wink"],
      ]),
      wardrobeChoice("Mouth", "mouth", [
        ["none", "None"], ["smile", "Smile"], ["open", "Open"],
      ]),
    ];
    props.glasses = [
      ["none", "No glasses"],
      ["square", ITEM_NAMES.glasses.square],
      ["round", ITEM_NAMES.glasses.round],
      ["shades", ITEM_NAMES.glasses.shades],
    ].map(([id, name]) => {
      const selected = id === p.glasses;
      const need = lockLv("glasses", id);
      const locked = need > lvOf(S.xp);
      return {
        id, name, selected, locked,
        description: selected ? "Equipped ✓" : locked ? "Unlocks at level " + need : "Equip",
        onSelect: () => setP("glasses", id),
      };
    });
  } else if (tab === "warrior" || tab === "extras") {
    props.sections = tab === "warrior" && colorEditor === "top"
      ? [wardrobeChoice("Color", "topColor", cn(COL))]
      : [];
    const items = tab === "warrior"
      ? WARRIOR_GEAR
      : Object.entries(ITEM_NAMES.ex).map(([id, name]) => ["ex", id, name, lockLv("ex", id)]);
    props.gear = items.map(([slot, id, name, level]) => {
      const selected = slot === "ex" ? !!p.ex[id] : p[slot] === id;
      const locked = level > lvOf(S.xp);
      return {
        id, name, selected, locked,
        description: selected ? "Equipped ✓ · Tap to remove" : locked ? "Unlocks at level " + level : "Equip",
        onSelect: () => {
          if (slot === "ex") {
            if (tab === "warrior") colorEditor = null;
            S.p.ex[id] = !S.p.ex[id];
            save();
            paint();
            buildWd();
            if (PG === "t") townInit();
          } else {
            colorEditor = !selected && slot === "topStyle" ? "top" : null;
            setP(slot, selected ? (slot === "topStyle" ? "tee" : "none") : id);
          }
        },
      };
    });
  } else if (tab === "gear") {
    props.selectedGroup = wGearGroup;
    const rewards = Object.values(TOWN_GEAR);
    props.blocks = [
      ...[
        ["Hats", ["hat"]],
        ["Tops", ["topStyle"]],
        ["Pants", ["pantsStyle"]],
        ["Shoes", ["shoeStyle"]],
        ["Accessories", ["glasses", "ex"]],
      ].map(([title, slots]) => {
        let blocks = [];
        if (title === "Hats") {
          const cards = optionCards(HATS.filter(([value]) =>
            !rewards.some((gear) => gear.slot === "hat" && gear.value === value)).map(([value, name]) =>
            [value, value === "none" ? "No hat" : name]), p.hat, (v) => {
            colorEditor = null;
            setP("hat", v === p.hat ? "none" : v);
          }, "hat");
          blocks = [{ type: "grid", cards }];
        } else if (title === "Tops") blocks = topSections(p);
        else if (title === "Pants") blocks = pantsSections(p);
        else if (title === "Shoes") blocks = shoeSections(p);
        const items = rewards.filter((gear) => slots.includes(gear.slot));
        if (items.length) {
          const cards = townGearCards(items, p);
          if (title === "Hats") blocks[0].cards.push(...cards);
          else blocks.push({ type: "grid", cards });
        }
        return { type: "group", title, blocks };
      }),
    ];
  } else if (tab === "pets") {
    props.best = Math.max(curStreak, streakBest());
    props.pets = {
      noneSelected: !p.pet || p.pet === "none",
      items: PETS.map((pt) => {
        const unlocked = isPetUnlocked(pt, props.best);
        const selected = p.pet === pt.id;
        return {
          id: pt.id,
          name: pt.n,
          selected,
          unlocked,
          art: petSvg(pt.id, 34, 32),
          description: selected ? "Equipped ✓" : unlocked ? pt.d :
            pt.nb ? "🔒 Travel to " + NB[pt.nb].n : "🔒 " + pt.st + "-day streak",
        };
      }),
    };
    props.onPet = (pet, button) => {
      if (!pet) {
        setP("pet", "none");
      } else if (!pet.unlocked) {
        const pt = petById(pet.id);
        toast(pt.nb
          ? "🌍 Travel to " + NB[pt.nb].n + " on the world map to unlock " + pt.n + "!"
          : "🔥 Reach a " + pt.st + "-day streak to unlock " + pt.n + "!");
        rerun(button, "shake");
      } else {
        setP("pet", pet.selected ? "none" : pet.id);
      }
    };
  }
  return props;
}
function wardrobeViewProps() {
  const tabs = {
    tabs: TABS,
    selected: wTab === "gear" ? "gear:" + wGearGroup : wTab,
    onSelect: (v) => {
      const gear = v.startsWith("gear:");
      const nextTab = gear ? "gear" : v;
      if (nextTab !== wTab) colorEditor = null;
      if (gear) wGearGroup = v.slice(5);
      wTab = nextTab;
      rerun($("wbody"), "fx");
      buildWd();
    },
  };
  return {
    tabs,
    panels: wardrobePanelProps(wTab, S.p),
  };
}
function levelListProps() {
  return {
    currentLevel: lvInfo().n,
    levels: Array.from({ length: 10 }, (_, index) => {
      const number = index + 1;
      return {
        number,
        title: ttl(number),
        start: LV_START(number),
        unlocks: LOCKS.filter((item) => item[3] === number).map((item) => item[2]),
      };
    }),
    icon: icoSvg,
    iconTextParts,
  };
}
const profileBridge = {
  getSnapshot() {
    let total = 0;
    Object.values(S.checks).forEach((checks) => {
      Object.values(checks).forEach((checked) => {
        if (checked) total++;
      });
    });
    return {
      name: S.p.name,
      buddy: S.p.buddy,
      xp: S.xp,
      streak: curStreak,
      best: Math.max(streakBest(), curStreak),
      total,
      level: lvInfo(),
    };
  },
  getViewUpdate(v, animate) {
    if (v === "wd") return wardrobeViewProps();
    if (v === "lv") return { levels: levelListProps() };
    const snapshot = this.getSnapshot();
    if (v === "info") return { info: profileInfoProps(snapshot, animate) };
    if (v === "menu") return { banner: profileBannerProps(snapshot) };
    throw new Error("Unknown profile view: " + v);
  },
  actions: {
    setName(value) {
      S.p.name = value.trim();
      save();
      render();
    },
    setBuddy(value) {
      S.p.buddy = value.trim();
      save();
      fillInfo();
    },
    openWardrobe() {
      wTab = "gear";
      colorEditor = null;
      view("wd");
    },
    openLevels: () => view("lv"),
    openInfo: () => view("info"),
    openIndex: () => openIndexFromProfile(),
    openTour: () => startTourFromProfile(),
    openGraduation: () => openGraduationFromProfile(),
  },
};
function profileInfoProps({ name, buddy, streak, best, total }, animate) {
  return {
    name,
    buddy,
    streak,
    best,
    total,
    animate: !!animate,
    icon: icoSvg,
    iconTextParts,
    onName: profileBridge.actions.setName,
    onBuddy: profileBridge.actions.setBuddy,
  };
}
function profileBannerProps(snapshot) {
  const I = snapshot.level;
  return {
    buddy: snapshot.buddy || "Buddy",
    level: I.n,
    title: ttl(I.n),
    progress: I.max ? "Max level reached! 🎉" : I.into + " / " + I.need + " XP to level " + (I.n + 1),
    percent: I.pct,
    streak: snapshot.streak,
    xp: snapshot.xp,
    name: snapshot.name || "Friend",
    icon: icoSvg,
    iconTextParts,
  };
}
function recordWardrobePetUnlocks() {
  const best = Math.max(curStreak, streakBest());
  PETS.forEach((pt) => {
    if (isPetUnlocked(pt, best) && !S.pets[pt.id]) {
      S.pets[pt.id] = 1;
      save();
    }
  });
}
function refreshProfile(v, animate = false, navigate = false) {
  if (v === "wd" && wTab === "pets") recordWardrobePetUnlocks();
  const update = profileBridge.getViewUpdate(v, animate);
  if (navigate) update.view = v;
  DailyWalkReact.renderProfile(update);
  if (v === "wd") {
    popTok = null;
  }
  if (v === "info") renderUsers();
}
function buildWd() {
  refreshProfile("wd");
}
function fillInfo(animate) {
  refreshProfile("info", animate);
}
function view(v) {
  refreshProfile(v, v === "info", true);
  $("pm").querySelector(".sheet").scrollTop = 0;
  rerun($("v-" + v), "fx");
}
function openProfile() {
  view("menu");
  $("pm").classList.add("show");
}
function closeProfile() {
  $("pm").classList.remove("show");
  hop();
}
function initProfile() {
  const actions = profileBridge.actions;
  DailyWalkReact.renderToast({ message: "", visible: false, icon: icoSvg, iconTextParts });
  DailyWalkReact.renderLevelUp({
    level: 2,
    title: ttl(2),
    unlocks: [],
    portrait: "",
    icon: icoSvg,
    iconTextParts,
    onDone: () => {
      $("lu").classList.remove("show");
      hop();
    },
  });
  DailyWalkReact.renderProfile({
    onClose: closeProfile,
    onBackToMenu: () => view("menu"),
    menu: {
      icon: icoSvg,
      actions: {
        "go-wd": actions.openWardrobe,
        "go-lv": actions.openLevels,
        "go-info": actions.openInfo,
        "go-ix": actions.openIndex,
        "go-tour": actions.openTour,
        "go-grad": actions.openGraduation,
      },
    },
  });
  $("hero").onclick = () => $("prof").click();
  $("pdone").onclick = closeProfile;
}
