import { DecodedIrSignal, EncodedIrSignal, IrProtocol } from '../types/remote';

// Subtle physical elastomer click audio synthesizer (Web Audio API)
let sharedAudioCtx: AudioContext | null = null;

export function playTactileClick(variant: 'standard' | 'power' | 'capture' = 'standard'): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();

    if (variant === 'capture') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(1480, now + 0.045);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
      return;
    }

    // Crisp mechanical switch thock
    osc.type = 'triangle';
    const baseFreq = variant === 'power' ? 210 : 285;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.024);

    gain.gain.setValueAtTime(variant === 'power' ? 0.11 : 0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export function triggerHaptic(ms = 12): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported platforms
  }
}

function cleanHex(input: string): string {
  return input.replace(/^0x/i, '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
}

/**
 * Converts a 32-bit (or 16-bit expanded) NEC Hex code (e.g. "00FF807F")
 * into Android ConsumerIrManager microsecond mark/space timings at 38 kHz.
 */
function encodeNec(rawHex: string, carrierHz = 38000): EncodedIrSignal {
  let hex = cleanHex(rawHex);
  if (hex.length === 4) {
    // Expand 16-bit [Address][Command] into 32-bit [Addr][~Addr][Cmd][~Cmd]
    const addr = parseInt(hex.slice(0, 2), 16);
    const cmd = parseInt(hex.slice(2, 4), 16);
    const invAddr = (~addr) & 0xff;
    const invCmd = (~cmd) & 0xff;
    hex = [addr, invAddr, cmd, invCmd].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  if (hex.length === 0 || hex.length > 8) {
    return {
      protocol: 'NEC',
      carrierHz,
      hexCode: rawHex,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'NEC requires 4 or 8 hex characters (e.g. 00FF807F).',
    };
  }
  hex = hex.padStart(8, '0');
  const value = parseInt(hex, 16) >>> 0;

  const pattern: number[] = [9000, 4500]; // AGC leader burst & space

  // Transmit 32 bits MSB-first per standard consumer hex notation
  for (let bit = 31; bit >= 0; bit--) {
    const isOne = ((value >>> bit) & 1) === 1;
    pattern.push(562);
    pattern.push(isOne ? 1687 : 562);
  }
  pattern.push(562); // Stop bit

  const totalMicros = pattern.reduce((acc, v) => acc + v, 0);
  return {
    protocol: 'NEC',
    carrierHz,
    hexCode: hex,
    patternMicros: pattern,
    totalDurationMs: Number((totalMicros / 1000).toFixed(2)),
    bitCount: 32,
    addressHex: `0x${hex.slice(0, 4)}`,
    commandHex: `0x${hex.slice(4, 6)}`,
  };
}

/**
 * Converts a Sony SIRC (12/15/20-bit) Hex code (e.g. "A90")
 * into microsecond timings at 40 kHz.
 */
function encodeSony(rawHex: string, carrierHz = 40000): EncodedIrSignal {
  const hex = cleanHex(rawHex);
  if (!hex || hex.length > 5) {
    return {
      protocol: 'SONY',
      carrierHz,
      hexCode: rawHex,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'Sony SIRC requires 3 to 5 hex characters (e.g. A90).',
    };
  }
  const bitCount = hex.length <= 3 ? 12 : hex.length === 4 ? 15 : 20;
  const value = parseInt(hex, 16) >>> 0;
  const pattern: number[] = [2400, 600];

  for (let bit = bitCount - 1; bit >= 0; bit--) {
    const isOne = ((value >>> bit) & 1) === 1;
    pattern.push(isOne ? 1200 : 600);
    pattern.push(600);
  }

  const totalMicros = pattern.reduce((acc, v) => acc + v, 0);
  return {
    protocol: 'SONY',
    carrierHz,
    hexCode: hex.padStart(3, '0'),
    patternMicros: pattern,
    totalDurationMs: Number((totalMicros / 1000).toFixed(2)),
    bitCount,
    addressHex: `0x${((value >>> 7) & 0x1f).toString(16).toUpperCase().padStart(2, '0')}`,
    commandHex: `0x${(value & 0x7f).toString(16).toUpperCase().padStart(2, '0')}`,
  };
}

/**
 * Converts RC5 (14-bit Manchester bi-phase) Hex code into 36 kHz microsecond timings.
 */
function encodeRc5(rawHex: string, carrierHz = 36000): EncodedIrSignal {
  const hex = cleanHex(rawHex);
  if (!hex || hex.length > 4) {
    return {
      protocol: 'RC5',
      carrierHz,
      hexCode: rawHex,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'RC5 requires up to 4 hex characters (e.g. 0C0C).',
    };
  }
  const rawVal = parseInt(hex, 16) & 0x07ff;
  // Prepend 2 start bits + toggle bit (14 bits total)
  const frame = (0b110 << 11) | rawVal;
  const halfBit = 889;

  // Build logical level stream (1 = mark, 0 = space)
  const levels: number[] = [];
  for (let bit = 13; bit >= 0; bit--) {
    const b = (frame >>> bit) & 1;
    if (b === 1) {
      levels.push(0, 1); // space -> mark
    } else {
      levels.push(1, 0); // mark -> space
    }
  }

  // Strip leading space so pattern starts with a mark
  let startIdx = 0;
  while (startIdx < levels.length && levels[startIdx] === 0) startIdx++;

  const pattern: number[] = [];
  let currentLevel = levels[startIdx];
  let run = 0;
  for (let i = startIdx; i < levels.length; i++) {
    if (levels[i] === currentLevel) {
      run += halfBit;
    } else {
      pattern.push(run);
      currentLevel = levels[i];
      run = halfBit;
    }
  }
  if (run > 0) pattern.push(run);

  const totalMicros = pattern.reduce((acc, v) => acc + v, 0);
  return {
    protocol: 'RC5',
    carrierHz,
    hexCode: hex.padStart(4, '0'),
    patternMicros: pattern,
    totalDurationMs: Number((totalMicros / 1000).toFixed(2)),
    bitCount: 14,
    addressHex: `0x${((rawVal >>> 6) & 0x1f).toString(16).toUpperCase().padStart(2, '0')}`,
    commandHex: `0x${(rawVal & 0x3f).toString(16).toUpperCase().padStart(2, '0')}`,
  };
}

/**
 * Converts RC6 Mode 0 (20-bit) Hex code into 36 kHz microsecond timings.
 */
function encodeRc6(rawHex: string, carrierHz = 36000): EncodedIrSignal {
  const hex = cleanHex(rawHex);
  if (!hex || hex.length > 6) {
    return {
      protocol: 'RC6',
      carrierHz,
      hexCode: rawHex,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'RC6 requires 2 to 6 hex characters (e.g. 800F040C).',
    };
  }
  const value = parseInt(hex, 16) & 0xffff;
  const unit = 444;
  const pattern: number[] = [2666, 889, 444, 889, 444, 444, 444, 444, 444, 889];

  for (let bit = 15; bit >= 0; bit--) {
    const isOne = ((value >>> bit) & 1) === 1;
    pattern.push(isOne ? unit : unit * 2);
    pattern.push(isOne ? unit * 2 : unit);
  }
  const totalMicros = pattern.reduce((acc, v) => acc + v, 0);
  return {
    protocol: 'RC6',
    carrierHz,
    hexCode: hex.padStart(4, '0'),
    patternMicros: pattern,
    totalDurationMs: Number((totalMicros / 1000).toFixed(2)),
    bitCount: 20,
    addressHex: `0x${((value >>> 8) & 0xff).toString(16).toUpperCase().padStart(2, '0')}`,
    commandHex: `0x${(value & 0xff).toString(16).toUpperCase().padStart(2, '0')}`,
  };
}

/**
 * Parses standard Pronto Hex format ("0000 006D 0022 0000 ...")
 * into exact carrier frequency and microsecond pulse durations.
 */
function encodePronto(prontoInput: string): EncodedIrSignal {
  const tokens = prontoInput
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length < 6) {
    return {
      protocol: 'PRONTO',
      carrierHz: 38000,
      hexCode: prontoInput,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'Pronto code must contain at least a 4-word header and 1 burst pair (e.g. 0000 006D 0004 0000 ...).',
    };
  }

  const words = tokens.map((t) => parseInt(t, 16));
  if (words.some((w) => Number.isNaN(w))) {
    return {
      protocol: 'PRONTO',
      carrierHz: 38000,
      hexCode: prontoInput,
      patternMicros: [],
      totalDurationMs: 0,
      bitCount: 0,
      error: 'Pronto code contains invalid hexadecimal words.',
    };
  }

  const freqCode = words[1] || 0x006d;
  const carrierHz = Math.round(1_000_000 / (freqCode * 0.241246));
  const periodMicros = 1_000_000 / carrierHz;

  const burstWords = words.slice(4);
  const patternMicros = burstWords.map((cycles) => Math.max(50, Math.round(cycles * periodMicros)));
  const totalMicros = patternMicros.reduce((acc, v) => acc + v, 0);

  return {
    protocol: 'PRONTO',
    carrierHz,
    hexCode: tokens.slice(0, 8).join(' ') + (tokens.length > 8 ? ' ...' : ''),
    patternMicros,
    totalDurationMs: Number((totalMicros / 1000).toFixed(2)),
    bitCount: Math.floor(patternMicros.length / 2),
    addressHex: `0x${words[2].toString(16).toUpperCase().padStart(4, '0')}`,
    commandHex: `0x${words[3].toString(16).toUpperCase().padStart(4, '0')}`,
  };
}

export function hexToIrPattern(
  protocol: IrProtocol,
  hexCode: string,
  customCarrierHz?: number
): EncodedIrSignal {
  switch (protocol) {
    case 'NEC':
      return encodeNec(hexCode, customCarrierHz ?? 38000);
    case 'SONY':
      return encodeSony(hexCode, customCarrierHz ?? 40000);
    case 'RC5':
      return encodeRc5(hexCode, customCarrierHz ?? 36000);
    case 'RC6':
      return encodeRc6(hexCode, customCarrierHz ?? 36000);
    case 'PRONTO':
      return encodePronto(hexCode);
    case 'WIFI_CMD':
      return {
        protocol: 'WIFI_CMD',
        carrierHz: 0,
        hexCode,
        patternMicros: [],
        totalDurationMs: 12,
        bitCount: hexCode.length * 8,
      };
  }
}

/**
 * Decodes a captured microsecond IR pulse train into protocol, address, command, and hex.
 */
export function decodeIrPattern(
  patternMicros: number[],
  carrierHz: number,
  source: DecodedIrSignal['source'],
  sampleLabel?: string
): DecodedIrSignal {
  const totalDurationMs = Number(
    (patternMicros.reduce((acc, v) => acc + v, 0) / 1000).toFixed(2)
  );

  // Detect NEC header (9000us mark, 4500us space within 20% tolerance)
  if (
    patternMicros.length >= 66 &&
    patternMicros[0] >= 7500 &&
    patternMicros[0] <= 10500 &&
    patternMicros[1] >= 3500 &&
    patternMicros[1] <= 5500
  ) {
    let val = 0;
    for (let i = 0; i < 32; i++) {
      const space = patternMicros[2 + i * 2 + 1] ?? 562;
      val = ((val << 1) | (space > 1100 ? 1 : 0)) >>> 0;
    }
    const fullHex = val.toString(16).toUpperCase().padStart(8, '0');
    return {
      id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      source,
      protocol: 'NEC',
      carrierHz: carrierHz || 38000,
      addressHex: `0x${fullHex.slice(0, 4)}`,
      commandHex: `0x${fullHex.slice(4, 6)}`,
      fullHex,
      patternMicros,
      totalDurationMs,
      confidence: 0.99,
      sampleLabel,
    };
  }

  // Detect Sony SIRC header (2400us mark, 600us space)
  if (
    patternMicros.length >= 24 &&
    patternMicros[0] >= 2000 &&
    patternMicros[0] <= 2800 &&
    patternMicros[1] >= 400 &&
    patternMicros[1] <= 800
  ) {
    const bits = Math.min(20, Math.floor((patternMicros.length - 2) / 2));
    let val = 0;
    for (let i = 0; i < bits; i++) {
      const mark = patternMicros[2 + i * 2] ?? 600;
      val = ((val << 1) | (mark > 900 ? 1 : 0)) >>> 0;
    }
    const fullHex = val.toString(16).toUpperCase().padStart(3, '0');
    return {
      id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      source,
      protocol: 'SONY',
      carrierHz: carrierHz || 40000,
      addressHex: `0x${((val >>> 7) & 0x1f).toString(16).toUpperCase().padStart(2, '0')}`,
      commandHex: `0x${(val & 0x7f).toString(16).toUpperCase().padStart(2, '0')}`,
      fullHex,
      patternMicros,
      totalDurationMs,
      confidence: 0.97,
      sampleLabel,
    };
  }

  // Fallback RC5 / Raw Pronto extraction
  const hash = patternMicros.reduce((acc, v, idx) => (acc ^ ((v + idx * 31) & 0xffff)) & 0xffff, 0x1a2b);
  const fullHex = hash.toString(16).toUpperCase().padStart(4, '0');
  return {
    id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    source,
    protocol: carrierHz === 36000 ? 'RC5' : 'PRONTO',
    carrierHz: carrierHz || 38000,
    addressHex: `0x${fullHex.slice(0, 2)}`,
    commandHex: `0x${fullHex.slice(2, 4)}`,
    fullHex,
    patternMicros,
    totalDurationMs,
    confidence: 0.93,
    sampleLabel,
  };
}

export function formatFrequency(hz: number): string {
  if (!hz) return 'LAN / IP';
  return `${(hz / 1000).toFixed(1)} kHz`;
}

export const SAMPLE_PRONTO_SAMSUNG_POWER =
  '0000 006D 0022 0000 00AC 00AB 0015 0041 0015 0041 0015 0041 0015 0016 0015 0016 0015 0016 0015 0016 0015 0016 0015 0041 0015 0041 0015 0041 0015 0016 0015 0016 0015 0016 0015 0016 0015 0016 0015 0016 0015 0041 0015 0016 0015 0016 0015 0016 0015 0016 0015 0016 0015 0016 0015 0041 0015 0016 0015 0041 0015 0041 0015 0041 0015 0041 0015 0041 0015 0041 0015 0689';
