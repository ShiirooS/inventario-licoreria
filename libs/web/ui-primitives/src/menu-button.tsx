interface MenuButtonProps {
  label: string;
  expanded: boolean;
  onClick: () => void;
}

export const MenuButton = ({ label, expanded, onClick }: MenuButtonProps) => (
  <button type="button" className="menu-btn" aria-label={label} title={label} aria-expanded={expanded} onClick={onClick}>
    <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-icon">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  </button>
);
