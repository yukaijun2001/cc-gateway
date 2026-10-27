/**
 * Minimal hook scheduler for white-box component tests.
 *
 * The console is rendered by a single shipped component per screen and the tests
 * only need its data flow: state cells, memo/callback caches, refs and effects.
 * Children stay element descriptors, so no DOM is involved.
 */
export function createHooks() {
  const cells = [];
  let cursor = 0;
  let dirty = false;
  let pending = [];
  let idSeed = 0;

  const changed = (a, b) =>
    !a || !b || a.length !== b.length || a.some((value, index) => !Object.is(value, b[index]));

  const slot = () => cursor++;

  const hooks = {
    useState(initial) {
      const index = slot();
      if (!cells[index]) cells[index] = { value: typeof initial === 'function' ? initial() : initial };
      const cell = cells[index];
      return [
        cell.value,
        next => {
          const value = typeof next === 'function' ? next(cell.value) : next;
          if (Object.is(value, cell.value)) return;
          cell.value = value;
          dirty = true;
        }
      ];
    },
    useReducer(reducer, initial) {
      const index = slot();
      if (!cells[index]) {
        cells[index] = { value: typeof initial === 'function' ? initial() : initial };
        cells[index].state = cells[index].value;
      }
      const cell = cells[index];
      return [
        cell.state,
        action => {
          const value = reducer(cell.state, action);
          if (Object.is(value, cell.state)) return;
          cell.state = value;
          dirty = true;
        }
      ];
    },
    useMemo(factory, deps) {
      const index = slot();
      if (!cells[index] || changed(cells[index].deps, deps)) cells[index] = { value: factory(), deps };
      return cells[index].value;
    },
    useCallback(fn, deps) {
      return hooks.useMemo(() => fn, deps);
    },
    useRef(initial) {
      const index = slot();
      if (!cells[index]) cells[index] = { value: { current: initial } };
      return cells[index].value;
    },
    useEffect(fn, deps) {
      requestEffect(fn, deps);
    },
    useLayoutEffect(fn, deps) {
      requestEffect(fn, deps);
    },
    useInsertionEffect() {},
    useDeferredValue(value) {
      return value;
    },
    useTransition() {
      return [false, fn => (typeof fn === 'function' ? fn() : undefined)];
    },
    useId() {
      return `test-${++idSeed}`;
    },
    useContext(context) {
      return context?._currentValue ?? {};
    },
    useSyncExternalStore(_subscribe, getSnapshot) {
      return getSnapshot();
    },
    useImperativeHandle() {},
    useDebugValue() {}
  };

  function requestEffect(fn, deps) {
    const index = slot();
    if (cells[index] && !changed(cells[index].deps, deps)) return;
    const previous = cells[index];
    cells[index] = { deps };
    pending.push(() => {
      previous?.cleanup?.();
      cells[index].cleanup = fn();
    });
  }

  /**
   * Render `component` until no state change or new effect remains. Effects run
   * after every committed pass, mirroring React's commit-then-rerender order.
   */
  function render(component, { maxPasses = 40 } = {}) {
    let tree;
    for (let pass = 0; pass < maxPasses; pass++) {
      cursor = 0;
      dirty = false;
      pending = [];
      tree = component();
      for (const effect of pending) effect();
      if (!dirty) return tree;
    }
    throw Error('render did not settle');
  }

  /** Run queued effect cleanups; used between test phases. */
  function unmount() {
    for (const cell of cells) {
      cell?.cleanup?.();
      if (cell) cell.cleanup = undefined;
    }
  }

  return { hooks, render, unmount, cells };
}

/** Fake React module surface used by the shipped parts (`p` in the bundle). */
export function reactModule(hooks) {
  const createElement = (type, props, ...children) => ({
    type,
    props: { ...(props ?? {}), ...(children.length ? { children: children.length === 1 ? children[0] : children } : {}) }
  });
  const context = value => ({ _currentValue: value, Provider: 'Provider', Consumer: 'Consumer' });
  return {
    ...hooks,
    createElement,
    Fragment: 'Fragment',
    StrictMode: 'StrictMode',
    Suspense: 'Suspense',
    memo: component => component,
    forwardRef: component => component,
    lazy: factory => factory,
    createContext: context,
    isValidElement: value => Boolean(value && typeof value === 'object' && 'type' in value),
    cloneElement: (element, props) => ({ ...element, props: { ...element.props, ...props } }),
    Children: {
      map: (children, fn) => (Array.isArray(children) ? children : children == null ? [] : [children]).map(fn),
      forEach: (children, fn) => (Array.isArray(children) ? children : [children]).forEach(fn),
      toArray: children => (Array.isArray(children) ? children : children == null ? [] : [children]),
      count: children => (Array.isArray(children) ? children.length : children == null ? 0 : 1)
    },
    Component: class Component {},
    PureComponent: class PureComponent {},
    version: '19.0.0'
  };
}
