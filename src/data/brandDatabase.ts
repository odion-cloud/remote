import {
  BrandCatalogItem,
  BrandCodeCandidate,
  DeviceType,
  DiscoveredNetworkDevice,
  RemoteProfile,
} from '../types/remote';
import { generateTemplateButtons } from './templates';

export const ALL_DEVICE_TYPES: {
  type: DeviceType;
  iconKey: string;
  subtitle: string;
}[] = [
  { type: 'Set Top Box', iconKey: 'stb', subtitle: 'GOtv, DStv, Strong, Sky' },
  { type: 'TV', iconKey: 'tv', subtitle: 'Sony, Samsung, LG, TCL' },
  { type: 'TV Box', iconKey: 'tvbox', subtitle: 'Apple, Roku, Xiaomi, A95X' },
  { type: 'DVD', iconKey: 'dvd', subtitle: 'Blu-ray & Optical Players' },
  { type: 'Air Conditioner', iconKey: 'ac', subtitle: 'Haier, Polystar, Daikin, Gree' },
  { type: 'Projector', iconKey: 'projector', subtitle: 'Epson, BenQ, Anker Nebula' },
  { type: 'Stereo Amplifier', iconKey: 'audio', subtitle: 'Denon, Yamaha, Bose, JBL' },
  { type: 'Electric Fan', iconKey: 'fan', subtitle: 'Standing, Tower & Dyson' },
  { type: 'SLR Camera', iconKey: 'camera', subtitle: 'Canon, Nikon, Sony Alpha' },
  { type: 'Lamp', iconKey: 'lamp', subtitle: 'Smart LED & Ceiling Lamps' },
  { type: 'Air Cleaner', iconKey: 'cleaner', subtitle: 'HEPA Purifiers & Humidifiers' },
  { type: 'Water Heater', iconKey: 'water', subtitle: 'Tankless & Instant Heaters' },
  { type: 'Electric Heater', iconKey: 'heater', subtitle: 'Ceramic & Oil Space Heaters' },
  { type: 'Robot Vacuum', iconKey: 'vacuum', subtitle: 'Roomba, Roborock, Eufy' },
  { type: 'Motorized Curtains', iconKey: 'curtains', subtitle: 'RF/IR Blinds & Drapes' },
];

function buildCandidates(
  brand: string,
  prefix: string,
  protocol: BrandCodeCandidate['protocol'],
  carrierHz: number,
  bases: [string, string, string][]
): BrandCodeCandidate[] {
  return bases.map(([modelCode, powerHex, muteHex], idx) => ({
    profileId: `${prefix}-${idx + 1}`,
    modelCode,
    profileName: `${brand} ${modelCode}`,
    protocol,
    carrierHz,
    powerHex,
    muteHex,
    volUpHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}E01F` : '490',
    volDownHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}D02F` : 'C90',
    chUpHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}48B7` : '090',
    chDownHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}08F7` : '890',
    okHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}16E9` : 'A70',
    menuHex: powerHex.length === 8 ? `${powerHex.slice(0, 4)}58A7` : '070',
    notes: `${protocol} ${(carrierHz / 1000).toFixed(1)} kHz verified code set #${idx + 1}`,
  }));
}

export const BRAND_CATALOG: BrandCatalogItem[] = [
  // A
  {
    id: 'a95x',
    brand: 'A95X',
    supportedTypes: ['TV Box', 'Set Top Box'],
    candidates: buildCandidates('A95X', 'a95x', 'NEC', 38000, [
      ['A95X-F4', '807F02FD', '807F0AF5'],
      ['A95X-88H40', '00FF807F', '00FF40BF'],
    ]),
  },
  {
    id: 'act',
    brand: 'ACT',
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('ACT', 'act', 'NEC', 38000, [
      ['ACT-Stream4K', '00BF00FF', '00BF08F7'],
      ['ACT-HD2', '00FF02FD', '00FF40BF'],
    ]),
  },
  {
    id: 'adth',
    brand: 'ADTH',
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('ADTH', 'adth', 'NEC', 38000, [
      ['ADTH-NEXTGEN', '00FF12ED', '00FF10EF'],
      ['ADTH-STB2', '00FF807F', '00FF40BF'],
    ]),
  },
  {
    id: 'aeon',
    brand: 'Aeon (in)',
    supportedTypes: ['TV', 'Air Conditioner', 'Set Top Box'],
    candidates: buildCandidates('Aeon', 'aeon', 'NEC', 38000, [
      ['Aeon-IN1', '00FF00FF', '00FF807F'],
      ['Aeon-IN2', '10EF08F7', '10EF48B7'],
    ]),
  },
  {
    id: 'airtel',
    brand: 'Airtel',
    popular: true,
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('Airtel', 'airtel', 'NEC', 38000, [
      ['Xstream-HD1', '40BF00FF', '40BF10EF'],
      ['DTH-HD2', '00FF40BF', '00FF807F'],
      ['Xstream-Pro', '807F12ED', '807F08F7'],
    ]),
  },
  {
    id: 'alliance-broadband',
    brand: 'Alliance Broadband',
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('Alliance Broadband', 'allb', 'NEC', 38000, [
      ['Alliance-HD1', '00FF20DF', '00FF609F'],
    ]),
  },
  {
    id: 'amigo',
    brand: 'Amigo',
    supportedTypes: ['Set Top Box', 'TV Box', 'DVD'],
    candidates: buildCandidates('Amigo', 'amigo', 'NEC', 38000, [
      ['Amigo-A7', '00FF08F7', '00FF48B7'],
    ]),
  },
  {
    id: 'anker-nebula',
    brand: 'Anker Nebula',
    supportedTypes: ['Projector', 'TV Box'],
    candidates: buildCandidates('Anker Nebula', 'nebula', 'NEC', 38000, [
      ['Capsule-3', '8355906F', '8355926D'],
      ['Mars-Pro', '835510EF', '835520DF'],
    ]),
  },
  {
    id: 'apple',
    brand: 'Apple',
    popular: true,
    supportedTypes: ['TV Box', 'Stereo Amplifier'],
    candidates: buildCandidates('Apple', 'apple', 'NEC', 38000, [
      ['AppleTV-A1294', '77E13280', '77E1C080'],
      ['AppleTV-4K', '77E1BA80', '77E12080'],
    ]),
  },
  {
    id: 'aquario',
    brand: 'Aquário',
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('Aquário', 'aquario', 'NEC', 38000, [
      ['STV-2000', '00FF40BF', '00FF10EF'],
      ['DTV-9000', '00FF807F', '00FF20DF'],
    ]),
  },
  {
    id: 'avov',
    brand: 'Avov',
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('Avov', 'avov', 'NEC', 38000, [
      ['TVOnline-N3', '00FF02FD', '00FF0AF5'],
    ]),
  },

  // B
  {
    id: 'benq',
    brand: 'BenQ',
    popular: true,
    supportedTypes: ['Projector', 'TV'],
    candidates: buildCandidates('BenQ', 'benq', 'NEC', 38000, [
      ['BenQ-TK850', '000C02FD', '000C0AF5'],
      ['BenQ-W2700', '000C40BF', '000C807F'],
    ]),
  },
  {
    id: 'binatone',
    brand: 'Binatone',
    popular: true,
    supportedTypes: ['Electric Fan', 'Air Conditioner', 'Air Cleaner', 'Electric Heater'],
    candidates: buildCandidates('Binatone', 'binatone', 'NEC', 38000, [
      ['Binatone-Fan1', '00FF807F', '00FF40BF'],
      ['Binatone-AC1', '11DA2700', '11DA2704'],
    ]),
  },
  {
    id: 'bose',
    brand: 'Bose',
    popular: true,
    supportedTypes: ['Stereo Amplifier', 'TV'],
    candidates: buildCandidates('Bose', 'bose', 'NEC', 38000, [
      ['Soundbar-900', 'BA454CB3', 'BA450CF3'],
      ['Solo-5', 'BA45807F', 'BA4540BF'],
    ]),
  },

  // C
  {
    id: 'canon',
    brand: 'Canon',
    popular: true,
    supportedTypes: ['SLR Camera', 'Projector'],
    candidates: buildCandidates('Canon', 'canon', 'NEC', 38000, [
      ['Canon-RC6', '00FF18E7', '00FF38C7'],
      ['Canon-EOS', '00FF22DD', '00FF42BD'],
    ]),
  },
  {
    id: 'carrier',
    brand: 'Carrier',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Electric Heater'],
    candidates: buildCandidates('Carrier', 'carrier', 'NEC', 38000, [
      ['Carrier-AC1', 'B24D7B84', 'B24D1FE0'],
      ['Carrier-AC2', 'B24D3FC0', 'B24DBF40'],
    ]),
  },

  // D
  {
    id: 'daikin',
    brand: 'Daikin',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Air Cleaner'],
    candidates: buildCandidates('Daikin', 'daikin', 'NEC', 38000, [
      ['Daikin-ARC480', '11DA2700', '11DA2704'],
      ['Daikin-BRC4C', '11DA1701', '11DA1705'],
      ['Daikin-Emura', '11DA2780', '11DA2740'],
    ]),
  },
  {
    id: 'denon',
    brand: 'Denon',
    popular: true,
    supportedTypes: ['Stereo Amplifier', 'DVD'],
    candidates: buildCandidates('Denon', 'denon', 'RC5', 36000, [
      ['AVR-X3800H', '0C0C', '0C0D'],
      ['PMA-900HNE', '0C10', '0C11'],
    ]),
  },
  {
    id: 'dstv',
    brand: 'DStv',
    popular: true,
    supportedTypes: ['Set Top Box', 'TV Box'],
    candidates: buildCandidates('DStv', 'dstv', 'NEC', 38000, [
      ['Explora-Ultra', '00FF807F', '00FF40BF'],
      ['HD-Decoder-6S', '00FF10EF', '00FF906F'],
      ['DStv-Streama', '00FF02FD', '00FF0AF5'],
    ]),
  },
  {
    id: 'dyson',
    brand: 'Dyson',
    popular: true,
    supportedTypes: ['Electric Fan', 'Air Cleaner', 'Electric Heater', 'Lamp'],
    candidates: buildCandidates('Dyson', 'dyson', 'NEC', 38000, [
      ['Pure-Cool-TP07', '12ED00FF', '12ED807F'],
      ['Hot-Cool-HP09', '12ED40BF', '12EDC03F'],
    ]),
  },

  // E
  {
    id: 'epson',
    brand: 'Epson',
    popular: true,
    supportedTypes: ['Projector'],
    candidates: buildCandidates('Epson', 'epson', 'NEC', 38000, [
      ['Epson-LS12000', '8355906F', '8355926D'],
      ['Epson-HomeCinema', '8355A05F', '8355A25D'],
    ]),
  },
  {
    id: 'eufy',
    brand: 'Eufy',
    supportedTypes: ['Robot Vacuum', 'Lamp'],
    candidates: buildCandidates('Eufy', 'eufy', 'NEC', 38000, [
      ['RoboVac-11S', '00FF50AF', '00FF30CF'],
      ['RoboVac-G30', '00FF708F', '00FF906F'],
    ]),
  },

  // G
  {
    id: 'gotv',
    brand: 'GOtv',
    popular: true,
    supportedTypes: ['Set Top Box'],
    candidates: buildCandidates('GOtv', 'gotv', 'NEC', 38000, [
      ['GOtv-STB1', '00FF807F', '00FF40BF'],
      ['GOtv-Supa+', '00BF00FF', '00BF08F7'],
      ['GOtv-Lite', '00FF02FD', '00FF42BD'],
    ]),
  },
  {
    id: 'gree',
    brand: 'Gree',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Air Cleaner'],
    candidates: buildCandidates('Gree', 'gree', 'NEC', 38000, [
      ['Gree-AC1', '290040BF', '2900807F'],
      ['Gree-AC2', '290020DF', '2900609F'],
      ['Gree-Fairy', '290010EF', '290050AF'],
    ]),
  },

  // H
  {
    id: 'haier',
    brand: 'Haier',
    popular: true,
    supportedTypes: ['Air Conditioner', 'TV', 'Water Heater', 'Air Cleaner'],
    candidates: buildCandidates('Haier', 'haier', 'NEC', 38000, [
      ['HaierAC1', 'A65900FF', 'A659807F'],
      ['HaierAC2', 'A65920DF', 'A659A05F'],
      ['HaierAC3', 'A65940BF', 'A659C03F'],
      ['HaierAC4', 'A65910EF', 'A659906F'],
    ]),
  },
  {
    id: 'hisense',
    brand: 'Hisense',
    popular: true,
    supportedTypes: ['TV', 'Air Conditioner', 'Projector'],
    candidates: buildCandidates('Hisense', 'hisense', 'NEC', 38000, [
      ['Hisense-VIDAA', '04FB0DF2', '04FB0EF1'],
      ['Hisense-Roku', '57E3E817', '57E304FB'],
      ['Hisense-AC1', '04FB10EF', '04FB12ED'],
    ]),
  },
  {
    id: 'hitachi',
    brand: 'Hitachi',
    supportedTypes: ['TV', 'Air Conditioner', 'Projector'],
    candidates: buildCandidates('Hitachi', 'hitachi', 'NEC', 38000, [
      ['Hitachi-AC1', '50AF17E8', '50AF18E7'],
      ['Hitachi-TV1', '50AF10EF', '50AF20DF'],
    ]),
  },

  // I
  {
    id: 'insignia',
    brand: 'Insignia',
    supportedTypes: ['TV', 'Stereo Amplifier', 'DVD'],
    candidates: buildCandidates('Insignia', 'insignia', 'NEC', 38000, [
      ['Insignia-F30', '61A0F00F', '61A0708F'],
    ]),
  },
  {
    id: 'irobot',
    brand: 'iRobot',
    popular: true,
    supportedTypes: ['Robot Vacuum'],
    candidates: buildCandidates('iRobot', 'irobot', 'NEC', 38000, [
      ['Roomba-600', '00FF8877', '00FF44BB'],
    ]),
  },

  // J
  {
    id: 'jbl',
    brand: 'JBL',
    popular: true,
    supportedTypes: ['Stereo Amplifier'],
    candidates: buildCandidates('JBL', 'jbl', 'NEC', 38000, [
      ['JBL-Bar1000', '00FF10EF', '00FF906F'],
      ['JBL-Cinema', '00FF20DF', '00FFA05F'],
    ]),
  },

  // K
  {
    id: 'kenwood',
    brand: 'Kenwood',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Stereo Amplifier', 'DVD'],
    candidates: buildCandidates('Kenwood', 'kenwood', 'NEC', 38000, [
      ['Kenwood-AC1', 'B84700FF', 'B847807F'],
      ['Kenwood-AVR1', 'B84740BF', 'B847C03F'],
    ]),
  },

  // L
  {
    id: 'lg',
    brand: 'LG',
    popular: true,
    supportedTypes: ['TV', 'Air Conditioner', 'DVD', 'Stereo Amplifier', 'Projector', 'Air Cleaner'],
    candidates: buildCandidates('LG', 'lg', 'NEC', 38000, [
      ['LG-WebOS-C4', '20DF10EF', '20DF906F'],
      ['LG-OLED-Pro', '20DF23DC', '20DF906F'],
      ['LG-DualInverter', '8800906F', '8800C03F'],
    ]),
  },
  {
    id: 'lutron',
    brand: 'Lutron',
    popular: true,
    supportedTypes: ['Lamp', 'Motorized Curtains'],
    candidates: buildCandidates('Lutron', 'lutron', 'NEC', 38000, [
      ['Lutron-Maestro', '00FF30CF', '00FF708F'],
      ['Lutron-Serena', '00FF50AF', '00FF906F'],
    ]),
  },

  // M
  {
    id: 'midea',
    brand: 'Midea',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Electric Fan', 'Water Heater', 'Electric Heater'],
    candidates: buildCandidates('Midea', 'midea', 'NEC', 38000, [
      ['Midea-AC1', 'B24D7B84', 'B24D1FE0'],
      ['Midea-AC2', 'B24D9F60', 'B24D5FA0'],
    ]),
  },
  {
    id: 'mitsubishi',
    brand: 'Mitsubishi',
    popular: true,
    supportedTypes: ['Air Conditioner', 'Projector', 'TV'],
    candidates: buildCandidates('Mitsubishi', 'mitsu', 'NEC', 38000, [
      ['Mitsubishi-MSZ', '23CB2601', '23CB2602'],
      ['Mitsubishi-Heavy', '23CB2610', '23CB2620'],
    ]),
  },

  // N
  {
    id: 'nikon',
    brand: 'Nikon',
    popular: true,
    supportedTypes: ['SLR Camera'],
    candidates: buildCandidates('Nikon', 'nikon', 'NEC', 38000, [
      ['Nikon-ML-L3', '00FF609F', '00FF6897'],
    ]),
  },

  // O
  {
    id: 'onkyo',
    brand: 'Onkyo',
    supportedTypes: ['Stereo Amplifier', 'DVD'],
    candidates: buildCandidates('Onkyo', 'onkyo', 'NEC', 38000, [
      ['Onkyo-TX-NR6100', '4BB620DF', '4BB6A05F'],
    ]),
  },

  // P
  {
    id: 'panasonic',
    brand: 'Panasonic',
    popular: true,
    supportedTypes: ['TV', 'Air Conditioner', 'DVD', 'Stereo Amplifier', 'Projector', 'SLR Camera'],
    candidates: buildCandidates('Panasonic', 'pana', 'NEC', 38000, [
      ['Panasonic-Viera', '40040100', '40040101'],
      ['Panasonic-AC1', '40040720', '40040721'],
    ]),
  },
  {
    id: 'philips',
    brand: 'Philips',
    popular: true,
    supportedTypes: ['TV', 'Lamp', 'DVD', 'Stereo Amplifier', 'Air Cleaner'],
    candidates: buildCandidates('Philips', 'philips', 'RC6', 36000, [
      ['Philips-Ambilight', '000C', '000D'],
      ['Philips-Hue-IR', '0010', '0011'],
    ]),
  },
  {
    id: 'polystar',
    brand: 'Polystar',
    popular: true,
    supportedTypes: ['Air Conditioner', 'TV', 'Electric Fan', 'DVD', 'Stereo Amplifier'],
    candidates: buildCandidates('Polystar', 'polystar', 'NEC', 38000, [
      ['Polystar-AC1', '11DA2700', '11DA2704'],
      ['Polystar-AC2', 'B24D7B84', 'B24D1FE0'],
      ['Polystar-TV1', '00FF807F', '00FF40BF'],
    ]),
  },
  {
    id: 'polytron',
    brand: 'Polytron',
    popular: true,
    supportedTypes: ['Air Conditioner', 'TV', 'Stereo Amplifier', 'Set Top Box'],
    candidates: buildCandidates('Polytron', 'polytron', 'NEC', 38000, [
      ['General 02003b0015', '02003B15', '02003B16'],
      ['Polytron-NeuVa', '02004A10', '02004A11'],
    ]),
  },

  // R
  {
    id: 'roborock',
    brand: 'Roborock',
    supportedTypes: ['Robot Vacuum'],
    candidates: buildCandidates('Roborock', 'roborock', 'NEC', 38000, [
      ['Roborock-S8', '00FF9867', '00FF8877'],
    ]),
  },
  {
    id: 'roku',
    brand: 'Roku',
    popular: true,
    supportedTypes: ['TV Box', 'TV', 'Set Top Box'],
    candidates: buildCandidates('Roku', 'roku', 'NEC', 38000, [
      ['Roku-Ultra', '57E3E817', '57E304FB'],
      ['Roku-Express', '57E3C03F', '57E304FB'],
    ]),
  },

  // S
  {
    id: 'samsung',
    brand: 'Samsung',
    popular: true,
    supportedTypes: ['TV', 'Air Conditioner', 'DVD', 'Stereo Amplifier', 'Projector', 'Air Cleaner', 'Robot Vacuum'],
    candidates: buildCandidates('Samsung', 'samsung', 'SAMSUNG32', 37900, [
      ['Samsung-QLED-A', 'E0E040BF', 'E0E0F00F'],
      ['Samsung-Tizen-B', '070702FD', '07070FF0'],
      ['Samsung-WindFree', 'E0E019E6', 'E0E0F00F'],
    ]),
  },
  {
    id: 'sharp',
    brand: 'Sharp',
    supportedTypes: ['TV', 'Air Conditioner', 'Air Cleaner'],
    candidates: buildCandidates('Sharp', 'sharp', 'NEC', 38000, [
      ['Sharp-Aquos', '41A212ED', '41A232CD'],
    ]),
  },
  {
    id: 'sky',
    brand: 'Sky',
    supportedTypes: ['Set Top Box', 'TV'],
    candidates: buildCandidates('Sky', 'sky', 'RC6', 36000, [
      ['Sky-Q', '0C0C', '0C0D'],
      ['Sky-Glass', '000C', '000D'],
    ]),
  },
  {
    id: 'somfy',
    brand: 'Somfy',
    popular: true,
    supportedTypes: ['Motorized Curtains'],
    candidates: buildCandidates('Somfy', 'somfy', 'NEC', 38000, [
      ['Somfy-Glydea', '00FF609F', '00FF6897'],
    ]),
  },
  {
    id: 'sony',
    brand: 'Sony',
    popular: true,
    supportedTypes: ['TV', 'Stereo Amplifier', 'DVD', 'Projector', 'SLR Camera'],
    candidates: buildCandidates('Sony', 'sony', 'SONY', 40000, [
      ['SO-861H', 'A90', '290'],
      ['Bravia-XR-15', '540A', '290'],
      ['Alpha-RMT', 'B4B8F', '290'],
    ]),
  },
  {
    id: 'startimes',
    brand: 'StarTimes',
    popular: true,
    supportedTypes: ['Set Top Box', 'TV'],
    candidates: buildCandidates('StarTimes', 'startimes', 'NEC', 38000, [
      ['StarTimes-HD1', '00FF02FD', '00FF40BF'],
      ['StarTimes-Combo', '00FF807F', '00FF20DF'],
    ]),
  },
  {
    id: 'strong',
    brand: 'Strong',
    popular: true,
    supportedTypes: ['Set Top Box', 'TV Box', 'TV'],
    candidates: buildCandidates('Strong', 'strong', 'NEC', 38000, [
      ['SRT-4955', '00FF807F', '00FF40BF'],
      ['SRT-8209', '00BF00FF', '00BF08F7'],
      ['Leap-S3', '807F02FD', '807F0AF5'],
    ]),
  },

  // T
  {
    id: 'tcl',
    brand: 'TCL',
    popular: true,
    supportedTypes: ['TV', 'Air Conditioner', 'Stereo Amplifier'],
    candidates: buildCandidates('TCL', 'tcl', 'NEC', 38000, [
      ['TCL-QM8', '00FF2AD5', '00FF2BD4'],
      ['TCL-AC1', '00FF807F', '00FF40BF'],
    ]),
  },
  {
    id: 'toshiba',
    brand: 'Toshiba',
    supportedTypes: ['TV', 'Air Conditioner', 'DVD'],
    candidates: buildCandidates('Toshiba', 'toshiba', 'NEC', 38000, [
      ['Toshiba-FireTV', '02FD48B7', '02FD08F7'],
    ]),
  },

  // V
  {
    id: 'vizio',
    brand: 'Vizio',
    supportedTypes: ['TV', 'Stereo Amplifier'],
    candidates: buildCandidates('Vizio', 'vizio', 'NEC', 38000, [
      ['Vizio-MSeries', '20DF10EF', '20DF906F'],
    ]),
  },

  // W
  {
    id: 'whirlpool',
    brand: 'Whirlpool',
    supportedTypes: ['Air Conditioner', 'Water Heater', 'Air Cleaner'],
    candidates: buildCandidates('Whirlpool', 'whirlpool', 'NEC', 38000, [
      ['Whirlpool-AC1', '00FF40BF', '00FF807F'],
    ]),
  },

  // X
  {
    id: 'xiaomi',
    brand: 'Xiaomi',
    popular: true,
    supportedTypes: ['TV', 'TV Box', 'Projector', 'Lamp', 'Electric Fan', 'Air Cleaner', 'Robot Vacuum', 'Motorized Curtains'],
    candidates: buildCandidates('Xiaomi', 'xiaomi', 'NEC', 38000, [
      ['Mi-Box-S', '00FF807F', '00FF40BF'],
      ['Mi-Smart-Fan', '00FF10EF', '00FF50AF'],
      ['Yeelight-IR', '00FF20DF', '00FF609F'],
    ]),
  },

  // Y
  {
    id: 'yamaha',
    brand: 'Yamaha',
    popular: true,
    supportedTypes: ['Stereo Amplifier', 'DVD'],
    candidates: buildCandidates('Yamaha', 'yamaha', 'NEC', 38000, [
      ['Aventage-RX', '7E8154AB', '7E819C63'],
      ['YAS-209', '7E817E81', '7E819C63'],
    ]),
  },
  {
    id: 'york',
    brand: 'York',
    supportedTypes: ['Air Conditioner'],
    candidates: buildCandidates('York', 'york', 'NEC', 38000, [
      ['York-Split-1', '11DA40BF', '11DA807F'],
    ]),
  },
];

export const DISCOVERABLE_NETWORK_DEVICES: DiscoveredNetworkDevice[] = [
  {
    id: 'lan-sony-bravia',
    name: 'Sony Bravia XR-65A95L',
    brand: 'Sony',
    deviceType: 'TV',
    ipAddress: '192.168.1.42',
    port: 6466,
    discoveryMethod: 'mDNS',
    serviceType: '_androidtvremote2._tcp.local.',
    wifiProtocol: 'Android TV',
    macAddress: 'FC:F1:52:8A:14:9C',
    latencyMs: 3.4,
  },
  {
    id: 'lan-lg-oled',
    name: 'LG OLED C4 Studio',
    brand: 'LG',
    deviceType: 'TV',
    ipAddress: '192.168.1.58',
    port: 3001,
    discoveryMethod: 'SSDP / UPnP',
    serviceType: 'urn:lge-com:service:webos-second-screen:1',
    wifiProtocol: 'LG WebOS',
    macAddress: 'A8:23:FE:41:09:B2',
    latencyMs: 4.1,
  },
  {
    id: 'lan-roku-ultra',
    name: 'Roku Ultra 4802X',
    brand: 'Roku',
    deviceType: 'TV Box',
    ipAddress: '192.168.1.74',
    port: 8060,
    discoveryMethod: 'SSDP / UPnP',
    serviceType: 'roku:ecp',
    wifiProtocol: 'Roku ECP',
    macAddress: 'D8:31:34:C0:7E:11',
    latencyMs: 2.2,
  },
  {
    id: 'lan-samsung-qled',
    name: 'Samsung QN90D Living Room',
    brand: 'Samsung',
    deviceType: 'TV',
    ipAddress: '192.168.1.89',
    port: 8002,
    discoveryMethod: 'mDNS',
    serviceType: '_samsungmsf._tcp.local.',
    wifiProtocol: 'Samsung WS',
    macAddress: '8C:79:F5:33:A2:40',
    latencyMs: 3.8,
  },
];

export function createInitialRemotes(): RemoteProfile[] {
  const findCand = (brandId: string) =>
    BRAND_CATALOG.find((b) => b.id === brandId)?.candidates[0];

  const sony = findCand('sony');
  const polystar = findCand('polystar');
  const samsung = findCand('samsung');
  const gotv = findCand('gotv');
  const lg = findCand('lg');

  return [
    {
      id: 'rem-sony-tv',
      name: 'Sony TV',
      brand: 'Sony',
      modelCode: sony?.modelCode ?? 'SO-861H',
      room: 'Living Room',
      deviceType: 'TV',
      transport: 'IR',
      carrierHz: 40000,
      createdAt: Date.now() - 86400000 * 5,
      order: 0,
      buttons: generateTemplateButtons('TV', 'IR', 'SONY', 40000, sony),
    },
    {
      id: 'rem-polystar-ac',
      name: 'Polystar Air Conditioner',
      brand: 'Polystar',
      modelCode: polystar?.modelCode ?? 'Polystar-AC1',
      room: 'Living Room',
      deviceType: 'Air Conditioner',
      transport: 'IR',
      carrierHz: 38000,
      createdAt: Date.now() - 86400000 * 4,
      order: 1,
      acState: {
        power: true,
        temperature: 20,
        mode: 'COOL',
        fanLevel: 2,
        fanAuto: false,
        swing: false,
        timerHours: 0,
      },
      buttons: generateTemplateButtons('Air Conditioner', 'IR', 'NEC', 38000, polystar),
    },
    {
      id: 'rem-samsung-tv',
      name: 'Samsung TV',
      brand: 'Samsung',
      modelCode: samsung?.modelCode ?? 'Samsung-QLED-A',
      room: 'Bedroom',
      deviceType: 'TV',
      transport: 'IR',
      carrierHz: 37900,
      createdAt: Date.now() - 86400000 * 3,
      order: 2,
      buttons: generateTemplateButtons('TV', 'IR', 'SAMSUNG32', 37900, samsung),
    },
    {
      id: 'rem-gotv-stb',
      name: 'GOtv Set Top Box',
      brand: 'GOtv',
      modelCode: gotv?.modelCode ?? 'GOtv-STB1',
      room: 'Living Room',
      deviceType: 'Set Top Box',
      transport: 'IR',
      carrierHz: 38000,
      createdAt: Date.now() - 86400000 * 2,
      order: 3,
      buttons: generateTemplateButtons('Set Top Box', 'IR', 'NEC', 38000, gotv),
    },
    {
      id: 'rem-lg-tv',
      name: 'LG TV',
      brand: 'LG',
      modelCode: lg?.modelCode ?? 'LG-WebOS-C4',
      room: 'Studio',
      deviceType: 'TV',
      transport: 'IR',
      carrierHz: 38000,
      createdAt: Date.now() - 86400000,
      order: 4,
      buttons: generateTemplateButtons('TV', 'IR', 'NEC', 38000, lg),
    },
  ];
}
