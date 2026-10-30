/** Swap the bundled terminal implementation, not the existing terminal UI or protocol. */
export function replaceTerminal(source) {
  const startMarker = 'var uY = 2,';
  const endMarker = 'const bZ = {';
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  if (start === -1 || end <= start
    || source.indexOf(startMarker, start + 1) !== -1
    || source.indexOf(endMarker, end + 1) !== -1) {
    throw new Error('Preserved terminal implementation boundaries changed');
  }
  return "import { Terminal as yZ } from '@xterm/xterm';\n"
    + "import { PreservedFit as hY } from '/src/terminal/fit.ts';\n"
    + source.slice(0, start) + source.slice(end);
}
