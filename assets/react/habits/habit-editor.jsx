import { memo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

function HabitEditorContents({ groups, groupIcons, icons, icon, iconTextParts, onAdd, rerun }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [group, setGroup] = useState(groups.some((item) => item.id === "more") ? "more" : groups[0].id);
  const [selectedIcon, setSelectedIcon] = useState("star");
  const nameInput = useRef(null);
  const selectedGroup = groups.find((item) => item.id === group);

  function addHabit() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      rerun(nameInput.current, "bad");
      nameInput.current.focus();
      return;
    }
    onAdd({
      name: trimmedName,
      description: description.trim(),
      group,
      icon: selectedIcon,
    });
  }

  return (
    <div className="sheet" role="dialog" aria-label="New habit">
      <div className="grab" />
      <h3 className="vt">New habit</h3>
      <div className="hprev" id="hprev" style={{ "--gc": selectedGroup.c }}>
        <span className="hi" dangerouslySetInnerHTML={{ __html: icon(selectedIcon) }} />
        <div>
          <b><IconText text={name.trim() || "Your new habit"} icon={icon} iconTextParts={iconTextParts} /></b>
          <small><IconText text={description.trim() || selectedGroup.n} icon={icon} iconTextParts={iconTextParts} /></small>
        </div>
      </div>
      <label className="fl">
        What do you want to do?
        <input id="hn" ref={nameInput} maxLength={40} placeholder="e.g. Read 10 pages"
          value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <div className="fl">
        Group
        <div className="gtiles" id="hg">
          {groups.map((item) => (
            <button type="button" className={"gt" + (item.id === group ? " on" : "")}
              style={{ "--gc": item.c }} key={item.id} onClick={() => setGroup(item.id)}>
              <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: icon(groupIcons[item.id] || item.e) }} />
              <span><IconText text={item.n} icon={icon} iconTextParts={iconTextParts} /></span>
            </button>
          ))}
        </div>
      </div>
      <div className="fl">
        Pick an icon
        <div className="itiles" id="hi">
          {icons.map((name) => (
            <button type="button" className={"it" + (name === selectedIcon ? " on" : "")}
              aria-label={name} key={name} onClick={() => setSelectedIcon(name)}
              dangerouslySetInnerHTML={{ __html: icon(name) }} />
          ))}
        </div>
      </div>
      <label className="fl">
        Why it matters (optional)
        <input id="hw" maxLength={50} placeholder="e.g. Fill my mind with good things"
          value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <button className="done" id="hadd" type="button" onClick={addHabit}>Add habit</button>
    </div>
  );
}

export const HabitEditor = memo(function HabitEditor() {
  const editor = useStore(appStore, (state) => state.habitEditor);
  const open = useStore(appStore, (state) => state.habitEditorOpen);
  return <div className={"modal" + (open ? " show" : "")} id="hm"
    onClick={(event) => { if (event.target === event.currentTarget) setHabitEditorOpen(false); }}>
    {editor && <HabitEditorContents key={editor.revision} {...editor.props} />}
  </div>;
});

export function setHabitEditorOpen(open) {
  if (appStore.getState().habitEditorOpen === open) return;
  flushSync(() => appStore.setState({ habitEditorOpen: open }));
}

export function renderHabitEditor(props) {
  flushSync(() => appStore.setState((state) => ({
    habitEditor: { props, revision: (state.habitEditor?.revision ?? 0) + 1 },
  })));
}
