import type { ITerminalAddon, Terminal } from '@xterm/xterm';

export interface TerminalDimensions {
  cols: number;
  rows: number;
}

/** The existing fit behavior needs measured cells, which xterm exposes internally. */
interface MeasuredTerminal extends Terminal {
  _core: {
    _renderService: {
      dimensions: { css: { cell: { width: number; height: number } } };
      clear(): void;
    };
  };
}

/** Keep the captured terminal's sizing behavior without a second runtime addon. */
export class PreservedFit implements ITerminalAddon {
  private terminal: MeasuredTerminal | undefined;

  activate(terminal: Terminal): void {
    this.terminal = terminal as MeasuredTerminal;
  }

  dispose(): void { this.terminal = undefined; }

  fit(): void {
    const dimensions = this.proposeDimensions();
    const terminal = this.terminal;
    if (!dimensions || !terminal || Number.isNaN(dimensions.cols) || Number.isNaN(dimensions.rows)) return;
    if (terminal.rows !== dimensions.rows || terminal.cols !== dimensions.cols) {
      terminal._core._renderService.clear();
      terminal.resize(dimensions.cols, dimensions.rows);
    }
  }

  proposeDimensions(): TerminalDimensions | undefined {
    const terminal = this.terminal;
    if (!terminal?.element?.parentElement) return undefined;
    const cell = terminal._core._renderService.dimensions.css.cell;
    if (cell.width === 0 || cell.height === 0) return undefined;

    const scrollbarWidth = terminal.options.scrollback === 0 ? 0 : terminal.options.overviewRuler?.width || 14;
    const parentStyle = window.getComputedStyle(terminal.element.parentElement);
    const parentHeight = Number.parseInt(parentStyle.getPropertyValue('height'));
    const parentWidth = Math.max(0, Number.parseInt(parentStyle.getPropertyValue('width')));
    const style = window.getComputedStyle(terminal.element);
    const verticalPadding = Number.parseInt(style.getPropertyValue('padding-top'))
      + Number.parseInt(style.getPropertyValue('padding-bottom'));
    const horizontalPadding = Number.parseInt(style.getPropertyValue('padding-right'))
      + Number.parseInt(style.getPropertyValue('padding-left'));
    return {
      cols: Math.max(2, Math.floor((parentWidth - horizontalPadding - scrollbarWidth) / cell.width)),
      rows: Math.max(1, Math.floor((parentHeight - verticalPadding) / cell.height)),
    };
  }
}
