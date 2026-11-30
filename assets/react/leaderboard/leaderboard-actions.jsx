export function LeaderboardActions({ onShare, onAdd, onRestore }) {
  return (
    <>
      <div className="lb-bar">
        <button type="button" className="prim" id="lbshare" onClick={onShare}>📤 Copy My Friend Code</button>
        <button type="button" id="lbaddf" onClick={onAdd}>➕ Add Friend Code</button>
      </div>
      <button type="button" className="ubtn sec" id="lbreset"
        style={{ width: "100%", marginTop: 8 }} onClick={onRestore}>
        🔄 Restore All Hidden Accounts
      </button>
    </>
  );
}
