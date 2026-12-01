import { memo, useState } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

export function GraduationCard({ icon, iconTextParts, onGraduate }) {
  return <div className="gcard" id="gcard" hidden>
    <div>
      <b>{icon && <IconText text="🎓 Your buddy reached max level!" icon={icon} iconTextParts={iconTextParts} />}</b>
      <span>Move them into town and start a new buddy.</span>
    </div>
    <button className="done" id="gbtn" type="button" onClick={onGraduate}>Graduate</button>
  </div>;
}

function GraduationName({ kind, onFinish, icon, iconTextParts }) {
  const [name, setName] = useState("");
  return <div className="csf">
    <p className="cssub"><IconText text={"Name your new " + kind.name + " buddy:"} icon={icon} iconTextParts={iconTextParts} /></p>
    <input id="csn" maxLength={20} placeholder="Buddy" value={name} onChange={(event) => setName(event.target.value)} />
    <button className="done" type="button" onClick={() => onFinish(name)}>
      <IconText text={"Welcome, " + kind.name + " Buddy! ›"} icon={icon} iconTextParts={iconTextParts} />
    </button>
  </div>;
}

function GraduationContents({ stage, name, portrait, pool, chests, selected, revealed, showName,
  kind, onContinue, onCancel, onFinish, icon, iconTextParts }) {
  const text = (value) => <IconText text={value} icon={icon} iconTextParts={iconTextParts} />;
  if (stage === "intro") return <>
    <div className="cstitle">{text("🎓 " + name + " reached Level 10!")}</div>
    <div className="csbud" dangerouslySetInnerHTML={{ __html: portrait }} />
    <p className="cssub">{text(name + " is ready to move into Faith Town. Time to meet your next buddy!")}</p>
    <button className="done" type="button" onClick={onContinue}>Continue ›</button>
    <button className="back" type="button" onClick={onCancel}>Not yet</button>
  </>;

  return <>
    <div className="cstitle">Pick a chest!</div>
    <p className="cssub">Which buddy will join you next?</p>
    <div className="leg2">
      {pool.map((entry, index) => <span className="stag" style={{ background: entry.color }} key={index}>
        {text(entry.name + " · " + entry.rarity)}
      </span>)}
    </div>
    <div className="crow">
      {chests.map((chest, index) => {
        const chosen = selected === index;
        const open = chest.portrait != null;
        return <div key={index} className={"cw" + (selected != null && !chosen && !open ? " fade" : "") +
          (open ? " open" : "") + (open && !chosen ? " dimc" : "")} style={{ "--d": -index * 0.7 + "s" }}>
          <div className="light" />
          <div className="slot">{open &&
            <div className={"bud" + (chosen ? "" : " dim")} dangerouslySetInnerHTML={{ __html: chest.portrait }} />}</div>
          <button type="button" className={"chest" + (chosen && !revealed ? " shake" : "")}
            onClick={() => pickGraduationChest(index)}>
            <svg viewBox="0 0 80 70" width="92" height="80" aria-hidden="true">
              <rect x="8" y="32" width="64" height="34" rx="4" fill="#8b5a2b" />
              <rect x="8" y="42" width="64" height="6" fill="#f0c14b" />
              <rect x="33" y="40" width="14" height="14" rx="2" fill="#f0c14b" />
              <circle cx="40" cy="46" r="2.2" fill="#6b4423" />
              <g className="lid"><path d="M8 32Q8 8 40 8Q72 8 72 32Z" fill="#a0692f" />
                <rect x="34" y="9" width="12" height="23" fill="#f0c14b" /></g>
            </svg>
          </button>
          <div className="clbl" style={open ? { color: chest.color } : undefined}>
            {open ? text(chest.name + " · " + chest.rarity) : "?"}
          </div>
        </div>;
      })}
    </div>
    {selected == null && <div className="cshint">Tap a chest to open it</div>}
    {revealed && <div className={"rar" + (kind.id === "duck" ? " gold" : "")} style={{ color: kind.color }}>
      {text(kind.id === "duck" ? "✨ LEGENDARY! ✨" : kind.rarity.toUpperCase() + "!")}
    </div>}
    {showName && <GraduationName kind={kind} onFinish={onFinish} icon={icon} iconTextParts={iconTextParts} />}
  </>;
}

export const Graduation = memo(function Graduation() {
  const graduation = useStore(appStore, (state) => state.graduation);
  const open = useStore(appStore, (state) => state.graduationOpen);
  const legendary = open && graduation?.legendary;
  return <div className={"cs" + (open ? " show" : "") + (legendary ? " leg flash" : "")} id="cs">
    <div className="csb" id="csb">{graduation && <GraduationContents {...graduation} />}</div>
  </div>;
});

const graduationTimers = new Set();

function cancelGraduationTimers() {
  graduationTimers.forEach(clearTimeout);
  graduationTimers.clear();
}

function scheduleGraduation(callback, delay) {
  const timer = setTimeout(() => {
    graduationTimers.delete(timer);
    callback();
  }, delay);
  graduationTimers.add(timer);
}

function updateGraduation(update) {
  flushSync(() => appStore.setState((state) => ({ graduation: { ...state.graduation, ...update } })));
}

function pickGraduationChest(index) {
  const graduation = appStore.getState().graduation;
  if (graduation.selected !== null) return;
  const result = graduation.onPick(index);
  updateGraduation({ selected: index, kind: result.kind, onFinish: result.onFinish });
  scheduleGraduation(() => {
    const chests = appStore.getState().graduation.chests.slice();
    chests[index] = result.reveal();
    updateGraduation({ chests, revealed: true, legendary: result.kind.id === "duck" });
    result.onRevealed();
    scheduleGraduation(() => {
      const chests = appStore.getState().graduation.chests.slice();
      result.revealOthers().forEach((chest, i) => {
        if (i !== index) chests[i] = chest;
      });
      updateGraduation({ chests });
    }, 700);
    scheduleGraduation(() => updateGraduation({ showName: true }), 1500);
  }, 1000);
}

export function renderGraduation(props, open = false) {
  if (props.stage === "intro") cancelGraduationTimers();
  flushSync(() => appStore.setState({ graduation: props, ...(open ? { graduationOpen: true } : {}) }));
}

export function startGraduationChests(props) {
  cancelGraduationTimers();
  renderGraduation({
    ...props, stage: "chests", chests: [{}, {}, {}], selected: null, revealed: false, showName: false,
  });
}

export function closeGraduation() {
  cancelGraduationTimers();
  flushSync(() => appStore.setState({ graduationOpen: false }));
}
