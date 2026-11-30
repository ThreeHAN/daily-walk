import { useStore } from "zustand";
import { appStore } from "../app-store.js";

export function DashboardControls({ portrait, pet, onIndex, onProfile, icon }) {
  return (
    <>
      <button id="ixh" className="pbtn" type="button" aria-label="People index" onClick={onIndex}>
        <i className="ic" data-i="book" dangerouslySetInnerHTML={{ __html: icon("book") }} />
      </button>
      <button id="prof" className="pbtn profile-avatar" type="button" aria-label="Profile" onClick={onProfile}>
        <svg id="profile-buddy" viewBox="0 -8 56 70" aria-hidden="true" dangerouslySetInnerHTML={{ __html: portrait }} />
        <span className="profile-pet" id="profile-avatar-pet" aria-hidden="true">
          {pet && <img src={pet.art + "?v=pixel-pets-1"} alt="" />}
        </span>
      </button>
    </>
  );
}

export function ResetControl({ onReset }) {
  return <button className="reset" id="reset" onClick={onReset}>Uncheck everything</button>;
}

export function AddHabitControl() {
  const currentPage = useStore(appStore, (state) => state.currentPage);
  const controls = useStore(appStore, (state) => state.dashboard.controls);
  if (!controls) return null;
  const { onAdd, icon } = controls;
  return (
    <button className="fab" id="fab" type="button" aria-label="Add a new habit"
      hidden={currentPage !== "h"} onClick={onAdd}>
      <i className="ic" data-i="plus" dangerouslySetInnerHTML={{ __html: icon("plus") }} /><span>New habit</span>
    </button>
  );
}
