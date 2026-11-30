import {
  BrandCodeCandidate,
  DeviceType,
  IrProtocol,
  RemoteButton,
  TransportMode,
} from '../types/remote';

let btnSeq = 1;
const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${(btnSeq++).toString(36)}`;

export function generateTemplateButtons(
  deviceType: DeviceType,
  transport: TransportMode,
  protocol: IrProtocol = 'NEC',
  carrierHz = 38000,
  candidate?: BrandCodeCandidate
): RemoteButton[] {
  const isWifi = transport === 'WIFI';
  const proto: IrProtocol = isWifi ? 'WIFI_CMD' : protocol;
  const freq = isWifi ? 0 : carrierHz;
  const code = (irHex: string, wifiPath: string) => (isWifi ? wifiPath : irHex);

  const pwr = candidate?.powerHex ?? '00FF807F';
  const mute = candidate?.muteHex ?? '00FF40BF';
  const volUp = candidate?.volUpHex ?? '00FF20DF';
  const volDown = candidate?.volDownHex ?? '00FFA05F';
  const chUp = candidate?.chUpHex ?? '00FF00FF';
  const chDown = candidate?.chDownHex ?? '00FF8877';
  const ok = candidate?.okHex ?? '00FF50AF';
  const menu = candidate?.menuHex ?? '00FF52AD';

  if (deviceType === 'Air Conditioner') {
    return [
      { id: uid('b'), label: 'OFF', icon: 'power', finish: 'red', protocol: proto, carrierHz: freq, hexCode: code(pwr, 'POST /ac/off'), role: 'power_off', section: 'top' },
      { id: uid('b'), label: 'ON', icon: 'power', finish: 'emerald', protocol: proto, carrierHz: freq, hexCode: code(ok, 'POST /ac/on'), role: 'power_on', section: 'top' },
      { id: uid('b'), label: 'Temp +', icon: 'plus', finish: 'amber', protocol: proto, carrierHz: freq, hexCode: code(volUp, 'POST /ac/temp/up'), role: 'temp_up', section: 'rocker' },
      { id: uid('b'), label: 'Temp -', icon: 'minus', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(volDown, 'POST /ac/temp/down'), role: 'temp_down', section: 'rocker' },
      { id: uid('b'), label: 'Timer', icon: 'clock', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2780', 'POST /ac/timer'), role: 'standard', section: 'grid' },
      { id: uid('b'), label: 'Fan Med', icon: 'fan', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2721', 'POST /ac/fan/med'), role: 'ac_fan', section: 'grid' },
      { id: uid('b'), label: 'Fan Speed', icon: 'wind', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2720', 'POST /ac/fan/cycle'), role: 'ac_fan', section: 'grid' },
      { id: uid('b'), label: 'Swing', icon: 'move-vertical', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2740', 'POST /ac/swing'), role: 'ac_swing', section: 'grid' },
      { id: uid('b'), label: 'Mode Auto', icon: 'sparkles', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2711', 'POST /ac/mode/auto'), role: 'ac_mode', section: 'grid' },
      { id: uid('b'), label: 'Mode', icon: 'snowflake', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('11DA2710', 'POST /ac/mode/cycle'), role: 'ac_mode', section: 'grid' },
      { id: uid('b'), label: 'Eco', icon: 'leaf', finish: 'teal', protocol: proto, carrierHz: freq, hexCode: code('11DA2750', 'POST /ac/eco'), role: 'standard', section: 'grid' },
      { id: uid('b'), label: 'Sleep', icon: 'moon', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2770', 'POST /ac/sleep'), role: 'standard', section: 'grid' },
      { id: uid('b'), label: 'Turbo', icon: 'zap', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('11DA2760', 'POST /ac/turbo'), role: 'standard', section: 'grid' },
    ];
  }

  // Specialty appliances (Fan, Camera, Lamp, Air Cleaner, Heaters, Vacuum, Curtains)
  if (
    deviceType === 'Electric Fan' ||
    deviceType === 'SLR Camera' ||
    deviceType === 'Lamp' ||
    deviceType === 'Air Cleaner' ||
    deviceType === 'Water Heater' ||
    deviceType === 'Electric Heater' ||
    deviceType === 'Robot Vacuum' ||
    deviceType === 'Motorized Curtains'
  ) {
    const presets: Record<string, { label: string; icon: string; finish?: RemoteButton['finish']; hex: string }[]> = {
      'Electric Fan': [
        { label: 'Power', icon: 'power', finish: 'red', hex: pwr },
        { label: 'Speed +', icon: 'plus', finish: 'amber', hex: volUp },
        { label: 'Speed -', icon: 'minus', finish: 'charcoal', hex: volDown },
        { label: 'Oscillate', icon: 'move-vertical', hex: '00FF18E7' },
        { label: 'Timer', icon: 'clock', hex: '00FF38C7' },
        { label: 'Breeze', icon: 'wind', hex: '00FF5AA5' },
        { label: 'Sleep', icon: 'moon', hex: '00FF42BD' },
        { label: 'LED Off', icon: 'sun', hex: '00FF4AB5' },
        { label: 'Ionizer', icon: 'leaf', hex: '00FF52AD' },
      ],
      'SLR Camera': [
        { label: 'Shutter', icon: 'camera', finish: 'red', hex: pwr },
        { label: '2s Delay', icon: 'clock', finish: 'amber', hex: ok },
        { label: 'Record', icon: 'circle', finish: 'red', hex: mute },
        { label: 'Zoom +', icon: 'plus', hex: volUp },
        { label: 'Zoom -', icon: 'minus', hex: volDown },
        { label: 'Focus', icon: 'focus', hex: menu },
      ],
      Lamp: [
        { label: 'Power', icon: 'power', finish: 'red', hex: pwr },
        { label: 'Bright +', icon: 'sun', finish: 'amber', hex: volUp },
        { label: 'Bright -', icon: 'moon', hex: volDown },
        { label: 'Warm', icon: 'flame', finish: 'amber', hex: '00FF10EF' },
        { label: 'Neutral', icon: 'sun', finish: 'slate', hex: '00FF30CF' },
        { label: 'Cool', icon: 'snowflake', finish: 'cobalt', hex: '00FF50AF' },
        { label: 'Night', icon: 'moon', hex: '00FF708F' },
        { label: 'Timer 30m', icon: 'clock', hex: '00FF906F' },
        { label: 'Scene', icon: 'sparkles', hex: '00FFB04F' },
      ],
      'Air Cleaner': [
        { label: 'Power', icon: 'power', finish: 'red', hex: pwr },
        { label: 'Auto', icon: 'sparkles', finish: 'amber', hex: ok },
        { label: 'Fan +', icon: 'plus', hex: volUp },
        { label: 'Fan -', icon: 'minus', hex: volDown },
        { label: 'Sleep', icon: 'moon', hex: mute },
        { label: 'Filter Rst', icon: 'rotate-ccw', hex: menu },
      ],
      'Water Heater': [
        { label: 'Power', icon: 'power', finish: 'red', hex: pwr },
        { label: 'Temp +', icon: 'plus', finish: 'amber', hex: volUp },
        { label: 'Temp -', icon: 'minus', hex: volDown },
        { label: 'Eco Mode', icon: 'leaf', finish: 'teal', hex: ok },
        { label: 'Boost', icon: 'zap', hex: chUp },
        { label: 'Timer', icon: 'clock', hex: menu },
      ],
      'Electric Heater': [
        { label: 'Power', icon: 'power', finish: 'red', hex: pwr },
        { label: 'Heat +', icon: 'plus', finish: 'amber', hex: volUp },
        { label: 'Heat -', icon: 'minus', hex: volDown },
        { label: 'Oscillate', icon: 'move-vertical', hex: ok },
        { label: 'Eco', icon: 'leaf', hex: mute },
        { label: 'Timer', icon: 'clock', hex: menu },
      ],
      'Robot Vacuum': [
        { label: 'Start / Pause', icon: 'play', finish: 'emerald', hex: pwr },
        { label: 'Dock Home', icon: 'home', finish: 'amber', hex: ok },
        { label: 'Spot Clean', icon: 'focus', hex: menu },
        { label: 'Edge Mode', icon: 'maximize', hex: chUp },
        { label: 'Max Suction', icon: 'zap', hex: volUp },
        { label: 'Quiet Mode', icon: 'moon', hex: volDown },
      ],
      'Motorized Curtains': [
        { label: 'Open', icon: 'chevron-up', finish: 'emerald', hex: chUp },
        { label: 'Stop', icon: 'square', finish: 'red', hex: pwr },
        { label: 'Close', icon: 'chevron-down', finish: 'slate', hex: chDown },
        { label: 'Preset 50%', icon: 'sliders', finish: 'amber', hex: ok },
        { label: 'Tilt +', icon: 'plus', hex: volUp },
        { label: 'Tilt -', icon: 'minus', hex: volDown },
      ],
    };

    const items = presets[deviceType] ?? presets['Electric Fan'];
    return items.map((item, idx) => ({
      id: uid('b'),
      label: item.label,
      icon: item.icon,
      finish: item.finish ?? 'charcoal',
      protocol: proto,
      carrierHz: freq,
      hexCode: code(item.hex, `POST /cmd/${item.label.toLowerCase().replace(/\s+/g, '_')}`),
      role: idx === 0 ? 'power' : 'standard',
      section: 'grid',
    }));
  }

  // TV, Set Top Box, TV Box, DVD, Projector, Stereo Amplifier -> Spacious Ergonomic Remote Layout
  const isStb = deviceType === 'Set Top Box' || deviceType === 'TV Box';
  const buttons: RemoteButton[] = [
    // Top 3 spacious buttons (Power · Favorite · TV/AV)
    { id: uid('b'), label: 'Power', icon: 'power', finish: 'red', protocol: proto, carrierHz: freq, hexCode: code(pwr, 'POST /keypress/Power'), role: 'power', section: 'top' },
    { id: uid('b'), label: isStb ? 'EPG' : 'Fav', icon: isStb ? 'calendar' : 'star', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('00FF9867', 'POST /keypress/Home'), role: 'favorite', section: 'top' },
    { id: uid('b'), label: deviceType === 'Stereo Amplifier' ? 'Source' : 'TV/AV', icon: 'log-in', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('00FF629D', 'POST /keypress/Input'), role: 'input', section: 'top' },

    // Side Vertical Rockers (CH Left · VOL Right)
    { id: uid('b'), label: 'CH +', icon: 'chevron-up', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(chUp, 'POST /keypress/ChannelUp'), role: 'ch_up', section: 'rocker' },
    { id: uid('b'), label: 'CH -', icon: 'chevron-down', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(chDown, 'POST /keypress/ChannelDown'), role: 'ch_down', section: 'rocker' },
    { id: uid('b'), label: 'VOL +', icon: 'plus', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(volUp, 'POST /keypress/VolumeUp'), role: 'vol_up', section: 'rocker' },
    { id: uid('b'), label: 'VOL -', icon: 'minus', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(volDown, 'POST /keypress/VolumeDown'), role: 'vol_down', section: 'rocker' },

    // Circular D-Pad Centerpiece
    { id: uid('b'), label: 'Up', icon: 'chevron-up', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF609F', 'POST /keypress/Up'), role: 'up', section: 'dpad' },
    { id: uid('b'), label: 'Down', icon: 'chevron-down', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF6897', 'POST /keypress/Down'), role: 'down', section: 'dpad' },
    { id: uid('b'), label: 'Left', icon: 'chevron-left', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF58A7', 'POST /keypress/Left'), role: 'left', section: 'dpad' },
    { id: uid('b'), label: 'Right', icon: 'chevron-right', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FFD827', 'POST /keypress/Right'), role: 'right', section: 'dpad' },
    { id: uid('b'), label: 'OK', finish: 'amber', protocol: proto, carrierHz: freq, hexCode: code(ok, 'POST /keypress/Select'), role: 'ok', section: 'dpad' },

    // Clean Bottom Utility Rows (Row 1: Back · Info · Mute | Row 2: Menu · Home · Exit)
    { id: uid('b'), label: 'Back', icon: 'corner-up-left', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF42BD', 'POST /keypress/Back'), role: 'back', section: 'utility' },
    { id: uid('b'), label: 'Info', icon: 'info', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF38C7', 'POST /keypress/Info'), role: 'info', section: 'utility' },
    { id: uid('b'), label: 'Mute', icon: 'volume-x', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(mute, 'POST /keypress/VolumeMute'), role: 'mute', section: 'utility' },
    { id: uid('b'), label: 'Menu', icon: 'menu', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(menu, 'POST /keypress/Menu'), role: 'menu', section: 'utility' },
    { id: uid('b'), label: 'Home', icon: 'home', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('00FF7887', 'POST /keypress/Home'), role: 'standard', section: 'utility' },
    { id: uid('b'), label: 'Exit', icon: 'x', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF4AB5', 'POST /keypress/Home'), role: 'exit', section: 'utility' },
  ];

  // Inline 0-9 Number Pad (rendered directly at the bottom of the remote, never in a modal)
  const numHex = [
    '00FF08F7', '00FF827D', '00FF48B7', '00FFC837', '00FF28D7',
    '00FFA857', '00FF629D', '00FFE817', '00FF18E7', '00FF906F',
  ];
  for (let n = 1; n <= 9; n++) {
    buttons.push({
      id: uid('b'),
      label: String(n),
      finish: 'charcoal',
      protocol: proto,
      carrierHz: freq,
      hexCode: code(numHex[n], `POST /keypress/Lit_${n}`),
      role: 'standard',
      section: 'numpad',
    });
  }
  buttons.push(
    { id: uid('b'), label: 'Prev', icon: 'rewind', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('00FF12ED', 'POST /keypress/Rev'), role: 'standard', section: 'numpad' },
    { id: uid('b'), label: '0', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code(numHex[0], 'POST /keypress/Lit_0'), role: 'standard', section: 'numpad' },
    { id: uid('b'), label: 'Play', icon: 'play', finish: 'slate', protocol: proto, carrierHz: freq, hexCode: code('00FF22DD', 'POST /keypress/Play'), role: 'standard', section: 'numpad' }
  );

  // Inline Media & Extra Controls (rendered cleanly underneath the Number Pad, never in a modal)
  buttons.push(
    { id: uid('b'), label: 'Subtitles', icon: 'subtitles', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF30CF', 'POST /keypress/Subtitle'), role: 'standard', section: 'custom' },
    { id: uid('b'), label: 'Audio', icon: 'speaker', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF708F', 'POST /keypress/Audio'), role: 'standard', section: 'custom' },
    { id: uid('b'), label: 'Pause', icon: 'pause', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF20DF', 'POST /keypress/Pause'), role: 'standard', section: 'custom' },
    { id: uid('b'), label: 'Skip Back', icon: 'skip-back', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF10EF', 'POST /keypress/InstantReplay'), role: 'standard', section: 'custom' },
    { id: uid('b'), label: 'Stop', icon: 'square', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF50AF', 'POST /keypress/Stop'), role: 'standard', section: 'custom' },
    { id: uid('b'), label: 'Skip Fwd', icon: 'skip-forward', finish: 'charcoal', protocol: proto, carrierHz: freq, hexCode: code('00FF30CF', 'POST /keypress/Fwd'), role: 'standard', section: 'custom' }
  );

  return buttons;
}
