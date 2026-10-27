// White-box harness for the console "new account" modal (account creation dialog).
// It evaluates the shipped bundle parts lazily inside one shared scope, drives the
// component with fake React hooks, and exposes the same helpers the tests used
// against the previous build.
import {createHooks, reactModule} from './react.mjs';
import {createBundle} from './bundle.mjs';

export const elements = v => !v || typeof v !== 'object' ? [] : [...(v.type ? [v] : []), ...Object.values(v).flatMap(elements)];

export const button = (tree, label) => elements(tree).find(n => n.props?.onClick && (n.props.children === label || (Array.isArray(n.props.children) && n.props.children.length === 1 && n.props.children[0] === label)));

const tick = () => new Promise(resolve => setImmediate(resolve));

export async function consoleForm(V, options = {}) {
    const hooks = createHooks();
    const jsx = (type, props) => ({type, props});
    const requests = [], pendingRequests = new Set(), dialogs = [];
    const context = await createBundle({overrides: {...options.overrides,
        p: reactModule(hooks.hooks),
        n: {jsx, jsxs: jsx, Fragment: 'Fragment'},
        Q: (route, init = {}) => {
            requests.push({route, method: init?.method ?? 'GET', body: init?.body ?? null});
            const p = Promise.resolve().then(() => V(route, init)).catch(err => {
                if (typeof err?.status === 'number' && err?.name === 'ApiError') throw err;
                throw new Ia(err?.status ?? 0, err?.code ?? 'unknown', err?.message ?? 'request failed', err?.detail);
            });
            pendingRequests.add(p);
            p.finally(() => pendingRequests.delete(p)).catch(() => {});
            return p;
        },
    }});
    const Ia = context.resolve('Ia'), defaultOptions = context.resolve('La'), defaultPolicy = context.resolve('Qr');
    const dialogQueue = context.resolve('hy'), answerDialog = context.resolve('rl');
    const fee = context.resolve('fee');
    const props = {open: true, onClose() {}, onSuccess() {}, groups: [], canSwitchBackend: false, groupSelectionRequired: false, vendorLimitedPolicy: false, ...options.props};
    const render = () => hooks.render(() => fee(props), {maxPasses: options.maxPasses ?? 40});
    const answerDialogs = accept => {
        let answered = 0;
        while (dialogQueue.length && answered++ < 20) {
            const dialog = dialogQueue.shift();
            dialogs.push({kind: dialog.kind, title: dialog.title, okLabel: dialog.okLabel, danger: dialog.danger});
            dialog.resolve(accept);
        }
        return answered;
    };
    const settle = async () => {
        for (let i = 0; i < (options.settlePasses ?? 5); i++) {
            await Promise.allSettled([...pendingRequests]);
            await tick();
            render();
            if (options.autoConfirm !== false) answerDialogs(true);
        }
        await tick();
        return render();
    };
    const click = async label => {
        const node = button(render(), label);
        if (!node) throw Error(`Button unavailable: ${label}`);
        if (node.props.disabled) throw Error(`Button disabled: ${label}`);
        // Some shipped handlers await a confirmation dialog after an API
        // rejection. Drive the action and dialog queue together; awaiting the
        // action first would deadlock because the confirmation cannot resolve
        // until the action resumes.
        let finished = false;
        let failure;
        const action = Promise.resolve()
            .then(() => node.props.onClick())
            .catch(error => { failure = error; })
            .finally(() => { finished = true; });
        for (let pass = 0; !finished && pass < 100; pass++) {
            await Promise.allSettled([...pendingRequests]);
            await tick();
            if (options.autoConfirm !== false) answerDialogs(true);
        }
        await action;
        if (failure) throw failure;
        return settle();
    };
    const field = label => {
        const found = elements(render()).find(n => n.props?.label === label);
        if (!found) throw Error(`Field missing: ${label}`);
        return found;
    };
    const fill = (label, value) => {
        const input = elements(field(label)).find(n => n.props?.onChange && 'value' in n.props);
        if (!input) throw Error(`Input missing: ${label}`);
        input.props.onChange({target: {value}, currentTarget: {value}});
        return render();
    };
    const check = (label, value = true) => {
        const input = elements(field(label)).find(n => n.props?.onChange && 'checked' in n.props);
        if (!input) throw Error(`Checkbox missing: ${label}`);
        input.props.onChange({target: {checked: value}, currentTarget: {checked: value}});
        return render();
    };
    const choose = value => {
        const nodes = elements(render());
        const node = nodes.find(n => n.props?.options?.some(o => o.value === value));
        if (!node) throw Error(`Selector missing: ${value}`);
        node.props.onChange(value);
        return render();
    };
    const select = mode => choose(mode);
    return {render, settle, click, fill, check, select, choose, field, button: label => button(render(), label), context, requests, dialogs, props, hooks, defaults: {options: defaultOptions, policy: defaultPolicy}};
}
