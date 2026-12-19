import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function ActionIcon({ name, color = '#6F5246', size = 17 }: { name: 'draft' | 'edit' | 'mic' | 'image' | 'unlock'; color?: string; size?: number }) {
  const common = { fill: 'none', stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel={name === 'unlock' ? '잠금 해제' : undefined}>
    {name === 'draft' && <><Path d="M6 2.8h8l4 4V21H6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z" {...common} /><Path d="M14 2.8v4h4M8 12h6M8 16h7" {...common} /></>}
    {name === 'edit' && <><Path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7M10 15l2.8-.5L21 6.3 17.7 3 9.5 11.2 9 14Z" {...common} /></>}
    {name === 'mic' && <><Rect x={9} y={2} width={6} height={13} rx={3} {...common} /><Path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" {...common} /></>}
    {name === 'image' && <><Rect x={2.5} y={3.5} width={19} height={17} rx={2.5} {...common} /><Circle cx={8} cy={9} r={1.5} {...common} /><Path d="m3.5 17 5.1-5.1 3.6 3.6 3.2-3.2 5.1 5.1" {...common} /></>}
    {name === 'unlock' && <><Rect x={5} y={10} width={14} height={11} rx={2} {...common} /><Path d="M8 10V7a4 4 0 0 1 7.5-2M12 14v3" {...common} /></>}
  </Svg>;
}
