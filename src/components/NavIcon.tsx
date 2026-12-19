import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type NavIconName = 'home' | 'photo' | 'sheet' | 'user' | 'bell';

export function NavIcon({ name, active = false, size = 22 }: { name: NavIconName; active?: boolean; size?: number }) {
  const color = active ? '#F26F51' : '#735347';
  const common = { fill: 'none' as const, stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    {name === 'home' && <><Path {...common} d="M3 10.2 12 3l9 7.2" /><Path {...common} d="M5.5 9.2V21h13V9.2M9.4 21v-7h5.2v7" /></>}
    {name === 'photo' && <><Rect {...common} x="3" y="4" width="18" height="16" rx="2.5" /><Circle {...common} cx="8.5" cy="9" r="1.5" /><Path {...common} d="m4 17 5.5-5 3.4 3 2.4-2 4.7 4" /></>}
    {name === 'sheet' && <><Rect {...common} x="5" y="2.5" width="14" height="19" rx="2" /><Path {...common} d="M8.5 7h7M8.5 11h7M8.5 15h4.5" /></>}
    {name === 'user' && <><Circle {...common} cx="12" cy="7" r="3.4" /><Path {...common} d="M5.5 20v-2.2a6.5 6.5 0 0 1 13 0V20" /></>}
    {name === 'bell' && <><Path {...common} d="M18 9a6 6 0 0 0-12 0c0 6-2.5 7-2.5 8h17C20.5 16 18 15 18 9Z" /><Path {...common} d="M10 20a2 2 0 0 0 4 0" /></>}
  </Svg>;
}
