import type { MenuIconName } from '../game/menus'

interface MenuIconProps {
  name: MenuIconName
}

export function MenuIcon({ name }: MenuIconProps) {
  return (
    <svg className="menu-icon" viewBox="0 0 32 32" aria-hidden="true">
      {paths(name)}
    </svg>
  )
}

function paths(name: MenuIconName) {
  switch (name) {
    case 'miner':
      return (
        <>
          <rect x="13" y="6" width="6" height="16" rx="1.5" fill="#8d98a3" />
          <path d="M8 20h16l-2 6H10l-2-6z" fill="#d7dee6" />
          <path d="M10 22h12" stroke="#5d6974" strokeWidth="1.2" />
          <circle cx="16" cy="8" r="2" fill="#f2b544" />
        </>
      )
    case 'powered-miner':
      return (
        <>
          <rect x="13" y="6" width="6" height="16" rx="1.5" fill="#8d98a3" />
          <path d="M8 20h16l-2 6H10l-2-6z" fill="#d7dee6" />
          <path d="M10 22h12" stroke="#5d6974" strokeWidth="1.2" />
          <circle cx="16" cy="8" r="2" fill="#7ec8e3" />
        </>
      )
    case 'pipe':
      return (
        <>
          <rect x="2" y="12" width="28" height="8" rx="3" fill="#2f6f9a" />
          <rect x="12" y="2" width="8" height="28" rx="3" fill="#3f8fd2" />
          <circle cx="16" cy="16" r="2.4" fill="#d7eef8" />
        </>
      )
    case 'power-line':
      return (
        <>
          <rect x="4" y="14" width="24" height="4" rx="1" fill="#8a6238" />
          <circle cx="16" cy="16" r="5" fill="#f2b544" />
          <circle cx="16" cy="16" r="1.8" fill="#2a333b" />
        </>
      )
    case 'water-wheel':
      return (
        <>
          <circle cx="16" cy="16" r="10" fill="#6a4a2e" />
          <circle cx="16" cy="16" r="6" fill="#c48645" />
          <path d="M16 7v18M7 16h18" stroke="#f2e2c4" strokeWidth="1.6" />
        </>
      )
    case 'pump':
      return (
        <>
          <rect x="8" y="14" width="16" height="10" rx="2" fill="#5c6b73" />
          <rect x="13" y="6" width="6" height="9" rx="1" fill="#d7dee6" />
          <circle cx="22" cy="12" r="3" fill="#3f8fd2" />
        </>
      )
    case 'steam-generator':
      return (
        <>
          <rect x="3" y="12" width="16" height="12" rx="2" fill="#5c463c" />
          <path d="M8 22c0-3 2-3 2-5 2 2 4 2 4 5a3 3 0 0 1-6 0z" fill="#f27a3a" />
          <rect x="18" y="8" width="10" height="16" rx="2" fill="#7a6256" />
          <circle cx="23" cy="16" r="2.4" fill="#f2b544" />
        </>
      )
    case 'battery':
      return (
        <>
          <rect x="12" y="5" width="8" height="4" rx="1" fill="#9bb0c2" />
          <rect x="7" y="8" width="18" height="20" rx="2" fill="#243044" />
          <rect x="10" y="16" width="12" height="9" fill="#7ec8e3" />
          <path d="M17 11h3l-4 6h3l-6 8 2-6h-3l5-8z" fill="#f2b544" />
        </>
      )
    case 'furnace':
      return (
        <>
          <rect x="6" y="10" width="20" height="16" rx="2" fill="#5c463c" />
          <rect x="9" y="14" width="14" height="8" rx="1" fill="#1c1412" />
          <path d="M13 20c0-3 2-3 2-5 2 2 4 2 4 5a3 3 0 0 1-6 0z" fill="#f27a3a" />
          <rect x="8" y="7" width="16" height="4" rx="1" fill="#7a6256" />
        </>
      )
    case 'conveyor':
      return (
        <>
          <rect x="4" y="12" width="24" height="8" rx="2" fill="#8a6238" />
          <circle cx="9" cy="16" r="2" fill="#e6d2b5" />
          <circle cx="16" cy="16" r="2" fill="#e6d2b5" />
          <circle cx="23" cy="16" r="2" fill="#e6d2b5" />
          <path d="M7 11h14l-2-3h-8l-4 3z" fill="#c4a574" />
        </>
      )
    case 'assembler':
      return (
        <>
          <rect x="6" y="8" width="20" height="18" rx="2" fill="#1c4f48" />
          <rect x="8" y="11" width="6" height="5" rx="1" fill="#7fd0c2" />
          <rect x="18" y="11" width="6" height="5" rx="1" fill="#7fd0c2" />
          <rect x="12" y="17" width="8" height="6" rx="1" fill="#f2b544" />
          <path d="M14 24h4l-2 3-2-3z" fill="#d7dee6" />
        </>
      )
    case 'lab':
      return (
        <>
          <rect x="5" y="9" width="22" height="17" rx="2" fill="#3a2a55" />
          <path d="M12 8h8v2.2l3.4 6.4a4.6 4.6 0 1 1-14.8 0L12 10.2V8z" fill="#d64545" />
          <rect x="11.4" y="5.4" width="9.2" height="2.8" rx="0.8" fill="#d7dee6" />
        </>
      )
    case 'input':
      return (
        <>
          <rect x="4" y="13" width="24" height="6" rx="2" fill="#8a6238" />
          <circle cx="16" cy="16" r="6" fill="#10211e" />
          <path d="M13 16h6M16 13l3 3-3 3" fill="none" stroke="#7ec8e3" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )
    case 'output':
      return (
        <>
          <rect x="4" y="13" width="24" height="6" rx="2" fill="#8a6238" />
          <circle cx="16" cy="16" r="6" fill="#10211e" />
          <path d="M13 16h6M16 13l3 3-3 3" fill="none" stroke="#f27a3a" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )
    case 'chest':
      return (
        <>
          <path d="M6 12h20v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V12z" fill="#a56b32" />
          <path d="M6 12c0-4 4-6 10-6s10 2 10 6H6z" fill="#c48645" />
          <rect x="14" y="15" width="4" height="4" rx="0.6" fill="#f2b544" />
        </>
      )
    case 'iron-plate':
      return (
        <>
          <rect x="7" y="16" width="18" height="6" rx="1" fill="#9aa3ad" />
          <rect x="8" y="11" width="18" height="6" rx="1" fill="#c5ced6" />
          <rect x="6" y="7" width="18" height="6" rx="1" fill="#e7eef3" />
        </>
      )
    case 'copper-plate':
      return (
        <>
          <rect x="7" y="16" width="18" height="6" rx="1" fill="#a85a32" />
          <rect x="8" y="11" width="18" height="6" rx="1" fill="#d4894e" />
          <rect x="6" y="7" width="18" height="6" rx="1" fill="#f0b07a" />
        </>
      )
    case 'gear':
      return (
        <>
          <g fill="#c5ced6">
            <rect x="14" y="3" width="4" height="6" rx="1" />
            <rect x="14" y="23" width="4" height="6" rx="1" />
            <rect x="3" y="14" width="6" height="4" rx="1" />
            <rect x="23" y="14" width="6" height="4" rx="1" />
            <rect x="6.4" y="5.2" width="4" height="6" rx="1" transform="rotate(-45 8.4 8.2)" />
            <rect x="21.6" y="5.2" width="4" height="6" rx="1" transform="rotate(45 23.6 8.2)" />
            <rect x="6.4" y="20.8" width="4" height="6" rx="1" transform="rotate(45 8.4 23.8)" />
            <rect x="21.6" y="20.8" width="4" height="6" rx="1" transform="rotate(-45 23.6 23.8)" />
          </g>
          <circle cx="16" cy="16" r="6.5" fill="#d7dee6" />
          <circle cx="16" cy="16" r="2.6" fill="#2a333b" />
        </>
      )
    case 'iron-rod':
      return (
        <>
          <rect x="5" y="13.5" width="22" height="5" rx="2.5" fill="#8d98a3" />
          <rect x="7" y="14.6" width="16" height="1.3" rx="0.6" fill="#e7eef3" />
          <circle cx="7.2" cy="16" r="1.3" fill="#c5ced6" />
          <circle cx="24.8" cy="16" r="1.3" fill="#5d6974" />
        </>
      )
    case 'steel':
      return (
        <>
          <rect x="7" y="16" width="18" height="6" rx="1" fill="#4d6274" />
          <rect x="8" y="11" width="18" height="6" rx="1" fill="#6d8498" />
          <rect x="6" y="7" width="18" height="6" rx="1" fill="#9bb0c2" />
        </>
      )
    case 'science-pack':
      return (
        <>
          <path d="M12 6h8v2.6L23.6 20a7 7 0 0 1-15.2 0L12 8.6V6z" fill="#d64545" />
          <path d="M13.2 14h5.6l1.8 5.2a4 4 0 0 1-7.4 1.6 4 4 0 0 1-1.8-1.6l1.8-5.2z" fill="#f07070" />
          <rect x="11.2" y="3.2" width="9.6" height="3.4" rx="1" fill="#d7dee6" />
        </>
      )
  }
}
