import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
import variant from "@jitl/quickjs-singlefile-browser-release-sync";

let quickJSPromise = null;

// Load QuickJS once (WASM is embedded in the variant)
async function getQuickJS() {
    if (!quickJSPromise) {
        quickJSPromise = newQuickJSWASMModuleFromVariant(variant);
    }
    return quickJSPromise;
}

export async function runInQuickJSSandbox(code) {
    const QuickJS = await getQuickJS();
    const vm = QuickJS.newContext();
    const logs = [];

    try {
        // console.log inside the VM -> pushes messages into `logs`
        const logFn = vm.newFunction("log", (...args) => {
            const dumped = args.map((arg) => vm.dump(arg));
            logs.push(dumped.join(" "));
            args.forEach((h) => h.dispose());
            return vm.undefined;
        });

        const consoleObj = vm.newObject();
        vm.setProp(consoleObj, "log", logFn);
        vm.setProp(vm.global, "console", consoleObj);
        logFn.dispose();
        consoleObj.dispose();

        // Evaluate code inside QuickJS
        const result = vm.evalCode(code);

        let finalResult;
        let error = null;

        if (result.error) {
            error = vm.dump(result.error);
            result.error.dispose();
        } else {
            finalResult = vm.dump(result.value);
            result.value.dispose();
        }

        return { logs, result: finalResult, error };
    } finally {
        vm.dispose();
    }
}
