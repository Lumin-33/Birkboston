(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[turbopack]/browser/dev/hmr-client/hmr-client.ts [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/// <reference path="../../../shared/runtime-types.d.ts" />
/// <reference path="../../runtime/base/dev-globals.d.ts" />
/// <reference path="../../runtime/base/dev-protocol.d.ts" />
/// <reference path="../../runtime/base/dev-extensions.ts" />
__turbopack_context__.s([
    "connect",
    ()=>connect,
    "setHooks",
    ()=>setHooks,
    "subscribeToUpdate",
    ()=>subscribeToUpdate
]);
function connect({ addMessageListener, sendMessage, onUpdateError = console.error }) {
    addMessageListener((msg)=>{
        switch(msg.type){
            case 'turbopack-connected':
                handleSocketConnected(sendMessage);
                break;
            default:
                try {
                    if (Array.isArray(msg.data)) {
                        for(let i = 0; i < msg.data.length; i++){
                            handleSocketMessage(msg.data[i]);
                        }
                    } else {
                        handleSocketMessage(msg.data);
                    }
                    applyAggregatedUpdates();
                } catch (e) {
                    console.warn('[Fast Refresh] performing full reload\n\n' + "Fast Refresh will perform a full reload when you edit a file that's imported by modules outside of the React rendering tree.\n" + 'You might have a file which exports a React component but also exports a value that is imported by a non-React component file.\n' + 'Consider migrating the non-React component export to a separate file and importing it into both files.\n\n' + 'It is also possible the parent component of the component you edited is a class component, which disables Fast Refresh.\n' + 'Fast Refresh requires at least one parent function component in your React tree.');
                    onUpdateError(e);
                    location.reload();
                }
                break;
        }
    });
    const queued = globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS;
    if (queued != null && !Array.isArray(queued)) {
        throw new Error('A separate HMR handler was already registered');
    }
    globalThis.TURBOPACK_CHUNK_UPDATE_LISTENERS = {
        push: ([chunkPath, callback])=>{
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    };
    if (Array.isArray(queued)) {
        for (const [chunkPath, callback] of queued){
            subscribeToChunkUpdate(chunkPath, sendMessage, callback);
        }
    }
}
const updateCallbackSets = new Map();
function sendJSON(sendMessage, message) {
    sendMessage(JSON.stringify(message));
}
function resourceKey(resource) {
    return JSON.stringify({
        path: resource.path,
        headers: resource.headers || null
    });
}
function subscribeToUpdates(sendMessage, resource) {
    sendJSON(sendMessage, {
        type: 'turbopack-subscribe',
        ...resource
    });
    return ()=>{
        sendJSON(sendMessage, {
            type: 'turbopack-unsubscribe',
            ...resource
        });
    };
}
function handleSocketConnected(sendMessage) {
    for (const key of updateCallbackSets.keys()){
        subscribeToUpdates(sendMessage, JSON.parse(key));
    }
}
// we aggregate all pending updates until the issues are resolved
const chunkListsWithPendingUpdates = new Map();
function aggregateUpdates(msg) {
    const key = resourceKey(msg.resource);
    let aggregated = chunkListsWithPendingUpdates.get(key);
    if (aggregated) {
        aggregated.instruction = mergeChunkListUpdates(aggregated.instruction, msg.instruction);
    } else {
        chunkListsWithPendingUpdates.set(key, msg);
    }
}
function applyAggregatedUpdates() {
    if (chunkListsWithPendingUpdates.size === 0) return;
    hooks.beforeRefresh();
    for (const msg of chunkListsWithPendingUpdates.values()){
        triggerUpdate(msg);
    }
    chunkListsWithPendingUpdates.clear();
    finalizeUpdate();
}
function mergeChunkListUpdates(updateA, updateB) {
    let chunks;
    if (updateA.chunks != null) {
        if (updateB.chunks == null) {
            chunks = updateA.chunks;
        } else {
            chunks = mergeChunkListChunks(updateA.chunks, updateB.chunks);
        }
    } else if (updateB.chunks != null) {
        chunks = updateB.chunks;
    }
    let merged;
    if (updateA.merged != null) {
        if (updateB.merged == null) {
            merged = updateA.merged;
        } else {
            // Since `merged` is an array of updates, we need to merge them all into
            // one, consistent update.
            // Since there can only be `EcmascriptMergeUpdates` in the array, there is
            // no need to key on the `type` field.
            let update = updateA.merged[0];
            for(let i = 1; i < updateA.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateA.merged[i]);
            }
            for(let i = 0; i < updateB.merged.length; i++){
                update = mergeChunkListEcmascriptMergedUpdates(update, updateB.merged[i]);
            }
            merged = [
                update
            ];
        }
    } else if (updateB.merged != null) {
        merged = updateB.merged;
    }
    return {
        type: 'ChunkListUpdate',
        chunks,
        merged
    };
}
function mergeChunkListChunks(chunksA, chunksB) {
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    return chunks;
}
function mergeChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted' || updateA.type === 'deleted' && updateB.type === 'added') {
        return undefined;
    }
    if (updateA.type === 'partial') {
        invariant(updateA.instruction, 'Partial updates are unsupported');
    }
    if (updateB.type === 'partial') {
        invariant(updateB.instruction, 'Partial updates are unsupported');
    }
    return undefined;
}
function mergeChunkListEcmascriptMergedUpdates(mergedA, mergedB) {
    const entries = mergeEcmascriptChunkEntries(mergedA.entries, mergedB.entries);
    const chunks = mergeEcmascriptChunksUpdates(mergedA.chunks, mergedB.chunks);
    return {
        type: 'EcmascriptMergedUpdate',
        entries,
        chunks
    };
}
function mergeEcmascriptChunkEntries(entriesA, entriesB) {
    return {
        ...entriesA,
        ...entriesB
    };
}
function mergeEcmascriptChunksUpdates(chunksA, chunksB) {
    if (chunksA == null) {
        return chunksB;
    }
    if (chunksB == null) {
        return chunksA;
    }
    const chunks = {};
    for (const [chunkPath, chunkUpdateA] of Object.entries(chunksA)){
        const chunkUpdateB = chunksB[chunkPath];
        if (chunkUpdateB != null) {
            const mergedUpdate = mergeEcmascriptChunkUpdates(chunkUpdateA, chunkUpdateB);
            if (mergedUpdate != null) {
                chunks[chunkPath] = mergedUpdate;
            }
        } else {
            chunks[chunkPath] = chunkUpdateA;
        }
    }
    for (const [chunkPath, chunkUpdateB] of Object.entries(chunksB)){
        if (chunks[chunkPath] == null) {
            chunks[chunkPath] = chunkUpdateB;
        }
    }
    if (Object.keys(chunks).length === 0) {
        return undefined;
    }
    return chunks;
}
function mergeEcmascriptChunkUpdates(updateA, updateB) {
    if (updateA.type === 'added' && updateB.type === 'deleted') {
        // These two completely cancel each other out.
        return undefined;
    }
    if (updateA.type === 'deleted' && updateB.type === 'added') {
        const added = [];
        const deleted = [];
        const deletedModules = new Set(updateA.modules ?? []);
        const addedModules = new Set(updateB.modules ?? []);
        for (const moduleId of addedModules){
            if (!deletedModules.has(moduleId)) {
                added.push(moduleId);
            }
        }
        for (const moduleId of deletedModules){
            if (!addedModules.has(moduleId)) {
                deleted.push(moduleId);
            }
        }
        if (added.length === 0 && deleted.length === 0) {
            return undefined;
        }
        return {
            type: 'partial',
            added,
            deleted
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'partial') {
        const added = new Set([
            ...updateA.added ?? [],
            ...updateB.added ?? []
        ]);
        const deleted = new Set([
            ...updateA.deleted ?? [],
            ...updateB.deleted ?? []
        ]);
        if (updateB.added != null) {
            for (const moduleId of updateB.added){
                deleted.delete(moduleId);
            }
        }
        if (updateB.deleted != null) {
            for (const moduleId of updateB.deleted){
                added.delete(moduleId);
            }
        }
        return {
            type: 'partial',
            added: [
                ...added
            ],
            deleted: [
                ...deleted
            ]
        };
    }
    if (updateA.type === 'added' && updateB.type === 'partial') {
        const modules = new Set([
            ...updateA.modules ?? [],
            ...updateB.added ?? []
        ]);
        for (const moduleId of updateB.deleted ?? []){
            modules.delete(moduleId);
        }
        return {
            type: 'added',
            modules: [
                ...modules
            ]
        };
    }
    if (updateA.type === 'partial' && updateB.type === 'deleted') {
        // We could eagerly return `updateB` here, but this would potentially be
        // incorrect if `updateA` has added modules.
        const modules = new Set(updateB.modules ?? []);
        if (updateA.added != null) {
            for (const moduleId of updateA.added){
                modules.delete(moduleId);
            }
        }
        return {
            type: 'deleted',
            modules: [
                ...modules
            ]
        };
    }
    // Any other update combination is invalid.
    return undefined;
}
function invariant(_, message) {
    throw new Error(`Invariant: ${message}`);
}
const CRITICAL = [
    'bug',
    'error',
    'fatal'
];
function compareByList(list, a, b) {
    const aI = list.indexOf(a) + 1 || list.length;
    const bI = list.indexOf(b) + 1 || list.length;
    return aI - bI;
}
const chunksWithIssues = new Map();
function emitIssues() {
    const issues = [];
    const deduplicationSet = new Set();
    for (const [_, chunkIssues] of chunksWithIssues){
        for (const chunkIssue of chunkIssues){
            if (deduplicationSet.has(chunkIssue.formatted)) continue;
            issues.push(chunkIssue);
            deduplicationSet.add(chunkIssue.formatted);
        }
    }
    sortIssues(issues);
    hooks.issues(issues);
}
function handleIssues(msg) {
    const key = resourceKey(msg.resource);
    let hasCriticalIssues = false;
    for (const issue of msg.issues){
        if (CRITICAL.includes(issue.severity)) {
            hasCriticalIssues = true;
        }
    }
    if (msg.issues.length > 0) {
        chunksWithIssues.set(key, msg.issues);
    } else if (chunksWithIssues.has(key)) {
        chunksWithIssues.delete(key);
    }
    emitIssues();
    return hasCriticalIssues;
}
const SEVERITY_ORDER = [
    'bug',
    'fatal',
    'error',
    'warning',
    'info',
    'log'
];
const CATEGORY_ORDER = [
    'parse',
    'resolve',
    'code generation',
    'rendering',
    'typescript',
    'other'
];
function sortIssues(issues) {
    issues.sort((a, b)=>{
        const first = compareByList(SEVERITY_ORDER, a.severity, b.severity);
        if (first !== 0) return first;
        return compareByList(CATEGORY_ORDER, a.category, b.category);
    });
}
const hooks = {
    beforeRefresh: ()=>{},
    refresh: ()=>{},
    buildOk: ()=>{},
    issues: (_issues)=>{}
};
function setHooks(newHooks) {
    Object.assign(hooks, newHooks);
}
function handleSocketMessage(msg) {
    sortIssues(msg.issues);
    handleIssues(msg);
    switch(msg.type){
        case 'issues':
            break;
        case 'partial':
            // aggregate updates
            aggregateUpdates(msg);
            break;
        default:
            // run single update
            const runHooks = chunkListsWithPendingUpdates.size === 0;
            if (runHooks) hooks.beforeRefresh();
            triggerUpdate(msg);
            if (runHooks) finalizeUpdate();
            break;
    }
}
function finalizeUpdate() {
    hooks.refresh();
    hooks.buildOk();
    // This is used by the Next.js integration test suite to notify it when HMR
    // updates have been completed.
    // TODO: Only run this in test environments (gate by `process.env.__NEXT_TEST_MODE`)
    if (globalThis.__NEXT_HMR_CB) {
        globalThis.__NEXT_HMR_CB();
        globalThis.__NEXT_HMR_CB = null;
    }
}
function subscribeToChunkUpdate(chunkListPath, sendMessage, callback) {
    return subscribeToUpdate({
        path: chunkListPath
    }, sendMessage, callback);
}
function subscribeToUpdate(resource, sendMessage, callback) {
    const key = resourceKey(resource);
    let callbackSet;
    const existingCallbackSet = updateCallbackSets.get(key);
    if (!existingCallbackSet) {
        callbackSet = {
            callbacks: new Set([
                callback
            ]),
            unsubscribe: subscribeToUpdates(sendMessage, resource)
        };
        updateCallbackSets.set(key, callbackSet);
    } else {
        existingCallbackSet.callbacks.add(callback);
        callbackSet = existingCallbackSet;
    }
    return ()=>{
        callbackSet.callbacks.delete(callback);
        if (callbackSet.callbacks.size === 0) {
            callbackSet.unsubscribe();
            updateCallbackSets.delete(key);
        }
    };
}
function triggerUpdate(msg) {
    const key = resourceKey(msg.resource);
    const callbackSet = updateCallbackSets.get(key);
    if (!callbackSet) {
        return;
    }
    for (const callback of callbackSet.callbacks){
        callback(msg);
    }
    if (msg.type === 'notFound') {
        // This indicates that the resource which we subscribed to either does not exist or
        // has been deleted. In either case, we should clear all update callbacks, so if a
        // new subscription is created for the same resource, it will send a new "subscribe"
        // message to the server.
        // No need to send an "unsubscribe" message to the server, it will have already
        // dropped the update stream before sending the "notFound" message.
        updateCallbackSets.delete(key);
    }
}
}),
"[project]/section/PaymentMethodsSolena.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>PaymentMethodsSolena
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/image.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module '@/hooks/use-shop-config'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
const ALL = [
    {
        name: 'CB',
        file: '/payment-methods/cb.svg'
    },
    {
        name: 'Visa',
        file: '/payment-methods/visa.svg'
    },
    {
        name: 'Mastercard',
        file: '/payment-methods/mastercard.svg'
    },
    // { name: 'Maestro', file: '/payment-methods/maestro.svg' },
    {
        name: 'Apple Pay',
        file: '/payment-methods/applepay.svg'
    }
];
// 👉 “Cartes bancaires + Apple Pay” (sans Maestro)
const SOLENA_ALLOWED = new Set([
    'CB',
    'Visa',
    'Mastercard',
    'Apple Pay'
]);
function normalize(s) {
    return s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}
function PaymentMethodsSolena() {
    _s();
    const { shop } = useShopConfig();
    const methods = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "PaymentMethodsSolena.useMemo[methods]": ()=>{
            const slug = shop?.slug ? String(shop.slug).toLowerCase() : '';
            const name = shop?.name ? normalize(String(shop.name)) : '';
            const host = ("TURBOPACK compile-time truthy", 1) ? normalize(window.location.hostname || '') : "TURBOPACK unreachable";
            const isSolena = slug.startsWith('solena') || name.includes('solena') || host.includes('solena');
            // Filtrage **toujours actif** (prod, preview et dashboard)
            return isSolena ? ALL.filter({
                "PaymentMethodsSolena.useMemo[methods]": (m)=>SOLENA_ALLOWED.has(m.name)
            }["PaymentMethodsSolena.useMemo[methods]"]) : ALL;
        }
    }["PaymentMethodsSolena.useMemo[methods]"], [
        shop
    ]);
    if (!methods.length) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex flex-wrap gap-3 justify-center items-center mt-3",
        children: methods.map((pm)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$image$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                src: pm.file,
                alt: pm.name,
                width: 48,
                height: 28,
                className: "w-[50px] h-[40px] object-contain",
                title: pm.name,
                loading: "lazy",
                unoptimized: true
            }, pm.name, false, {
                fileName: "[project]/section/PaymentMethodsSolena.tsx",
                lineNumber: 51,
                columnNumber: 17
            }, this))
    }, void 0, false, {
        fileName: "[project]/section/PaymentMethodsSolena.tsx",
        lineNumber: 49,
        columnNumber: 9
    }, this);
}
_s(PaymentMethodsSolena, "d2XrE5MNXXaTvrUrtv5/RTEpIFs=", false, function() {
    return [
        useShopConfig
    ];
});
_c = PaymentMethodsSolena;
var _c;
__turbopack_context__.k.register(_c, "PaymentMethodsSolena");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/layout/GlobalFooter.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>GlobalFooter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PaymentMethodsSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/PaymentMethodsSolena.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/FooterSection.tsx
'use client';
;
;
;
function GlobalFooter() {
    _s();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const navigateTo = (path)=>{
        if ("TURBOPACK compile-time truthy", 1) {
            // window.location.reload()
            if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
                console.log("Nous sommes en local !");
                window.location.href = "/dashboard/solena/home#" + path;
            } else {
                console.log("Nous sommes en ligne !");
                window.location.href = "/fr/home#" + path;
            }
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
        className: "bg-black text-white font-sans mt-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    alt: "Logo",
                                    width: 167,
                                    height: 24,
                                    className: "object-contain filter -translate-x-9 invert brightness-200",
                                    src: "https://ztyghyiktvpyprgvjrvb.supabase.co/storage/v1/object/public/shop-logos/shop-logos/5f737f6e-b8bb-4c34-9b30-82c3c09df50c/logo-solena.svg"
                                }, void 0, false, {
                                    fileName: "[project]/layout/GlobalFooter.tsx",
                                    lineNumber: 37,
                                    columnNumber: 25
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 36,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-white/80 text-sm",
                                children: "Marchez avec élégance, vivez avec confort."
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 45,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-white/80 text-sm",
                                children: "Tout cela, c’est grâce à vous !"
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 48,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: " flex justify-start",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PaymentMethodsSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                                    fileName: "[project]/layout/GlobalFooter.tsx",
                                    lineNumber: 50,
                                    columnNumber: 25
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 49,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/layout/GlobalFooter.tsx",
                        lineNumber: 35,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-sm sm:text-base font-bold mb-2 tracking-widest uppercase",
                                children: "Liens utiles"
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 56,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                className: "space-y-2 text-white/80 text-sm",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        onClick: ()=>{
                                            navigateTo('faq');
                                        },
                                        className: "hover:text-white cursor-pointer",
                                        children: "FAQ"
                                    }, void 0, false, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 60,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        onClick: ()=>{
                                            navigateTo('terms');
                                        },
                                        className: "hover:text-white cursor-pointer",
                                        children: "Conditions Générales de Vente"
                                    }, void 0, false, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 63,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        onClick: ()=>{
                                            navigateTo('legal');
                                        },
                                        className: "hover:text-white cursor-pointer",
                                        children: "Mentions légales"
                                    }, void 0, false, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 66,
                                        columnNumber: 25
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 59,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/layout/GlobalFooter.tsx",
                        lineNumber: 55,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-sm sm:text-base font-bold mb-2 tracking-widest uppercase",
                                children: "Nous contacter"
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 74,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-white/80 text-sm",
                                children: "contact@solena-paris.com"
                            }, void 0, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 77,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                className: "space-y-2 text-white/80 text-sm",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        className: "flex items-center gap-2",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Truck, {}, void 0, false, {
                                                fileName: "[project]/layout/GlobalFooter.tsx",
                                                lineNumber: 79,
                                                columnNumber: 65
                                            }, this),
                                            " Livraison rapide offerte"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 79,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        className: "flex items-center gap-2",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(CreditCard, {}, void 0, false, {
                                                fileName: "[project]/layout/GlobalFooter.tsx",
                                                lineNumber: 80,
                                                columnNumber: 65
                                            }, this),
                                            " Paiement sécurisé"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 80,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        className: "flex items-center gap-2",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(CheckCircle, {}, void 0, false, {
                                                fileName: "[project]/layout/GlobalFooter.tsx",
                                                lineNumber: 81,
                                                columnNumber: 65
                                            }, this),
                                            " Satisfait ou remboursé 14j"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 81,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        className: "flex items-center gap-2",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Users, {}, void 0, false, {
                                                fileName: "[project]/layout/GlobalFooter.tsx",
                                                lineNumber: 82,
                                                columnNumber: 65
                                            }, this),
                                            " 80000+ clients conquis"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 82,
                                        columnNumber: 25
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 78,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 p-4 bg-white/10 rounded-md text-xs sm:text-sm flex flex-col gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        children: "Une question ou un souci avec votre commande ?"
                                    }, void 0, false, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 85,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "font-bold",
                                        children: [
                                            "Appelez-nous au ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                                href: "tel:+33123456789",
                                                children: "+33 1 89 70 37 08"
                                            }, void 0, false, {
                                                fileName: "[project]/layout/GlobalFooter.tsx",
                                                lineNumber: 87,
                                                columnNumber: 45
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 86,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-white/60",
                                        children: "Notre équipe s’occupe de vous."
                                    }, void 0, false, {
                                        fileName: "[project]/layout/GlobalFooter.tsx",
                                        lineNumber: 89,
                                        columnNumber: 25
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 84,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/layout/GlobalFooter.tsx",
                        lineNumber: 73,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/layout/GlobalFooter.tsx",
                lineNumber: 33,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border-t border-white/10 p-5 md:px-20 flex flex-col md:flex-row justify-between items-center gap-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-white/70 text-xs sm:text-sm",
                        children: [
                            "© ",
                            new Date().getFullYear(),
                            " Soléna. Tous droits réservés."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/layout/GlobalFooter.tsx",
                        lineNumber: 95,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-wrap gap-x-6 gap-y-2",
                        children: [
                            'Politique de confidentialité',
                            'Conditions d’utilisation',
                            'Accessibilité'
                        ].map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-white/70 text-xs sm:text-sm hover:text-white cursor-pointer transition-colors",
                                children: t
                            }, t, false, {
                                fileName: "[project]/layout/GlobalFooter.tsx",
                                lineNumber: 100,
                                columnNumber: 25
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/layout/GlobalFooter.tsx",
                        lineNumber: 98,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/layout/GlobalFooter.tsx",
                lineNumber: 94,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/layout/GlobalFooter.tsx",
        lineNumber: 32,
        columnNumber: 9
    }, this);
}
_s(GlobalFooter, "fN7XvhJ+p5oE6+Xlo0NJmXpxjC8=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c = GlobalFooter;
var _c;
__turbopack_context__.k.register(_c, "GlobalFooter");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/CarouselProduct.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Carousel
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/ui/Carousel.tsx
"use client";
;
function Carousel({ id, items, renderItem, className }) {
    _s();
    const railRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [activeIndex, setActiveIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(0);
    // calcule l’item le + centré
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Carousel.useEffect": ()=>{
            const el = railRef.current;
            if (!el) return;
            const onScroll = {
                "Carousel.useEffect.onScroll": ()=>{
                    const children = Array.from(el.children);
                    const center = el.scrollLeft + el.clientWidth / 2;
                    let closest = 0;
                    let minDist = Infinity;
                    children.forEach({
                        "Carousel.useEffect.onScroll": (child, i)=>{
                            const childCenter = child.offsetLeft + child.clientWidth / 2;
                            const dist = Math.abs(center - childCenter);
                            if (dist < minDist) {
                                minDist = dist;
                                closest = i;
                            }
                        }
                    }["Carousel.useEffect.onScroll"]);
                    setActiveIndex(closest);
                }
            }["Carousel.useEffect.onScroll"];
            el.addEventListener("scroll", onScroll, {
                passive: true
            });
            return ({
                "Carousel.useEffect": ()=>el.removeEventListener("scroll", onScroll)
            })["Carousel.useEffect"];
        }
    }["Carousel.useEffect"], []);
    const scrollBy = (dir)=>{
        const el = railRef.current;
        if (!el) return;
        el.scrollBy({
            left: dir * el.clientWidth,
            behavior: "smooth"
        });
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `relative ${className || ""}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                id: id,
                ref: railRef,
                className: "carousel w-full gap-4 overflow-y-hidden scroll-smooth",
                children: items.map((item, i)=>renderItem(item, i))
            }, void 0, false, {
                fileName: "[project]/section/CarouselProduct.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                onClick: ()=>scrollBy(-1),
                className: "btn btn-circle btn-ghost absolute left-2 top-1/2 -translate-y-1/2 z-10",
                children: "❮"
            }, void 0, false, {
                fileName: "[project]/section/CarouselProduct.tsx",
                lineNumber: 58,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                onClick: ()=>scrollBy(1),
                className: "btn btn-circle btn-ghost absolute right-2 top-1/2 -translate-y-1/2 z-10",
                children: "❯"
            }, void 0, false, {
                fileName: "[project]/section/CarouselProduct.tsx",
                lineNumber: 64,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex justify-center gap-2 mt-4",
                children: items.map((_, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: `h-2 w-2 rounded-full ${i === activeIndex ? "bg-black" : "bg-gray-300"}`
                    }, i, false, {
                        fileName: "[project]/section/CarouselProduct.tsx",
                        lineNumber: 74,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/section/CarouselProduct.tsx",
                lineNumber: 72,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/CarouselProduct.tsx",
        lineNumber: 47,
        columnNumber: 5
    }, this);
}
_s(Carousel, "LFyPgItdZzDreNb0qFOIAFm7FBU=");
_c = Carousel;
var _c;
__turbopack_context__.k.register(_c, "Carousel");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/ProductCard.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ProductCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'framer-motion'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
// components/home/ProductCard.tsx
"use client";
;
;
;
/* ----------------- Stars ----------------- */ function Star({ fraction = 1, size = 16, color = "white" }) {
    const frac = Math.max(0, Math.min(1, fraction || 0));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "relative inline-flex items-center justify-center rounded-sm",
        style: {
            width: size + 6,
            height: size + 6,
            backgroundColor: "#00B67A"
        },
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
            className: "absolute inset-0 flex items-center justify-center overflow-hidden",
            style: {
                width: `${frac * 100}%`
            },
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                viewBox: "0 0 24 24",
                width: size,
                height: size,
                fill: color,
                className: "block",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                    d: "M12 18.26l6.18 3.73-1.64-7.03L21.91 9.6l-7.19-.61L12 2.5l-2.72 6.49-7.19.61 5.37 5.36L5.82 22z"
                }, void 0, false, {
                    fileName: "[project]/section/ProductCard.tsx",
                    lineNumber: 41,
                    columnNumber: 21
                }, this)
            }, void 0, false, {
                fileName: "[project]/section/ProductCard.tsx",
                lineNumber: 34,
                columnNumber: 17
            }, this)
        }, void 0, false, {
            fileName: "[project]/section/ProductCard.tsx",
            lineNumber: 30,
            columnNumber: 13
        }, this)
    }, void 0, false, {
        fileName: "[project]/section/ProductCard.tsx",
        lineNumber: 21,
        columnNumber: 9
    }, this);
}
_c = Star;
function Stars({ value, size = 16, color = "white", emptyColor = "rgba(255,255,255,0.3)", gapClass = "gap-1" }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `flex items-center ${gapClass}`,
        "aria-label": `${value}/5`,
        children: Array.from({
            length: 5
        }).map((_, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Star, {
                size: size,
                color: color,
                // emptyColor={emptyColor}
                fraction: value - i
            }, i, false, {
                fileName: "[project]/section/ProductCard.tsx",
                lineNumber: 65,
                columnNumber: 17
            }, this))
    }, void 0, false, {
        fileName: "[project]/section/ProductCard.tsx",
        lineNumber: 63,
        columnNumber: 9
    }, this);
}
_c1 = Stars;
/* ----------------- Format prix ----------------- */ const formatEUR = (v)=>{
    const n = Number(v);
    if (!Number.isFinite(n)) return "";
    try {
        // Format standard
        const formatted = new Intl.NumberFormat("fr-FR", {
            style: "currency",
            currency: "EUR"
        }).format(n);
        // Force "€" au début
        return formatted.replace(/\s?€/, "").trim().replace(/^/, "€ ");
    } catch  {
        return `€ ${n.toFixed(2)}`;
    }
};
function ProductCard({ cta = true, product, index, colorPrimary = "#C4A484", onSelect, onQuickView }) {
    const slug = product.slug || product.id.toString();
    const img = typeof product.image_url === "string" && product.image_url || Array.isArray(product.images) && (typeof product.images[0] === "string" ? product.images[0] : product.images[0]?.url) || "/images/boston-mauve.png";
    const discount = product.old_price && product.old_price > product.price ? ((product.old_price - product.price) / product.old_price * 100).toFixed(0) : null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        id: `item-${index}`,
        className: "carousel-item w-[90%] relative sm:w-[48%] md:w-[31%] lg:w-[23%] flex-none",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
            "aria-label": `Voir ${product.name}`,
            className: "group relative flex flex-col rounded-3xl border border-neutral-100 bg-white overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 w-full",
            initial: {
                opacity: 0,
                y: 30
            },
            whileInView: {
                opacity: 1,
                y: 0
            },
            viewport: {
                once: true
            },
            transition: {
                duration: 0.6
            },
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                    href: "#product-showcase-anchor",
                    onClick: (e)=>{
                        e.preventDefault();
                        onSelect(product);
                    },
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "size-full relative",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                src: img,
                                alt: product.name,
                                className: "w-full h-64 object-cover transition-transform duration-500 group-hover:scale-105"
                            }, void 0, false, {
                                fileName: "[project]/section/ProductCard.tsx",
                                lineNumber: 167,
                                columnNumber: 25
                            }, this),
                            discount && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "absolute bg-black text-white w-fit px-2 py-1 bottom-0 left-0 m-2 text-xs font-bold flex justify-center items-center gap-1 rounded",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Tag, {
                                        fill: "white",
                                        size: 12
                                    }, void 0, false, {
                                        fileName: "[project]/section/ProductCard.tsx",
                                        lineNumber: 174,
                                        columnNumber: 33
                                    }, this),
                                    "Jusqu'à -",
                                    discount,
                                    "%"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/section/ProductCard.tsx",
                                lineNumber: 173,
                                columnNumber: 29
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/ProductCard.tsx",
                        lineNumber: 166,
                        columnNumber: 21
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/section/ProductCard.tsx",
                    lineNumber: 159,
                    columnNumber: 17
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex-1 p-4 flex text-center flex-col justify-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            href: "#product-showcase-anchor",
                            onClick: (e)=>{
                                e.preventDefault();
                                onSelect(product);
                            },
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h4", {
                                    className: "text-sm sm:text-xl font-semibold text-neutral-900 line-clamp-1",
                                    children: product.name
                                }, void 0, false, {
                                    fileName: "[project]/section/ProductCard.tsx",
                                    lineNumber: 190,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex justify-center items-center gap-2 mt-2 text-xl",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Stars, {
                                            value: product.rating ?? 5,
                                            size: 14,
                                            color: "white",
                                            emptyColor: "rgba(255,255,255,0.3)",
                                            gapClass: "gap-1"
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 196,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-neutral-900 font-medium",
                                            children: (product.rating ?? 5).toFixed(1)
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 203,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-neutral-400",
                                            children: "|"
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 206,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-neutral-900 font-medium",
                                            children: product.review_count ?? 0
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 207,
                                            columnNumber: 29
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/section/ProductCard.tsx",
                                    lineNumber: 195,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex items-center justify-center gap-2 mt-1",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-xl font-semibold text-neutral-900",
                                            children: formatEUR(product.price)
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 214,
                                            columnNumber: 29
                                        }, this),
                                        product.old_price && product.old_price > product.price && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-sm text-neutral-500 line-through",
                                            children: formatEUR(product.old_price)
                                        }, void 0, false, {
                                            fileName: "[project]/section/ProductCard.tsx",
                                            lineNumber: 218,
                                            columnNumber: 33
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/section/ProductCard.tsx",
                                    lineNumber: 213,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/ProductCard.tsx",
                            lineNumber: 183,
                            columnNumber: 21
                        }, this),
                        cta && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            onClick: (e)=>{
                                e.preventDefault();
                                onQuickView ? onQuickView(product) : onSelect(product);
                            },
                            className: "mt-4 cursor-pointer flex justify-center w-full",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "inline-flex bg-black items-center justify-center rounded-box w-full px-4 py-3 text-sm font-medium text-white shadow-sm transition-opacity group-hover:opacity-100 opacity-90",
                                children: "Choisir des options"
                            }, void 0, false, {
                                fileName: "[project]/section/ProductCard.tsx",
                                lineNumber: 233,
                                columnNumber: 25
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/section/ProductCard.tsx",
                            lineNumber: 226,
                            columnNumber: 28
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/section/ProductCard.tsx",
                    lineNumber: 182,
                    columnNumber: 17
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/section/ProductCard.tsx",
            lineNumber: 150,
            columnNumber: 13
        }, this)
    }, slug, false, {
        fileName: "[project]/section/ProductCard.tsx",
        lineNumber: 145,
        columnNumber: 9
    }, this);
}
_c2 = ProductCard;
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "Star");
__turbopack_context__.k.register(_c1, "Stars");
__turbopack_context__.k.register(_c2, "ProductCard");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/ProductPage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonProductPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$CarouselProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/CarouselProduct.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProductCard$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/ProductCard.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
;
;
;
;
function BirkBostonProductPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    // ► Slug courant (clé de remount)
    const params = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useParams"])();
    const currentSlug = (params?.slug || '').toString().toLowerCase();
    // Helper: namespace FB pour ce template (multi-template ready)
    const getNamespace = (tpl, shopSlug)=>{
        const t = (tpl || '').toLowerCase();
        const s = (shopSlug || '').toLowerCase();
        // mapping actuel "solena" -> "birkboston"
        if (t === 'solena' || t === 'birkboston' || s === 'solena') return 'solena-birkboston';
        // fallback générique (tu pourras compléter plus tard)
        return 'solena-birkboston';
    };
    // Helper: cookies FB
    const getCookie = (name)=>{
        if (typeof document === 'undefined') return undefined;
        const m = document.cookie.split('; ').find((r)=>r.startsWith(name + '='));
        return m ? decodeURIComponent(m.split('=').slice(1).join('=')) : undefined;
    };
    // Fade-in + scroll top à chaque changement de slug (remount via key)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.4
            });
            if ("TURBOPACK compile-time truthy", 1) window.scrollTo({
                top: 0,
                behavior: 'auto'
            });
        }
    }["BirkBostonProductPage.useEffect"], [
        currentSlug
    ]);
    // 🔎 TRACKING: ViewContent (Pixel + CAPI)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            if (!currentSlug) return;
            const ns = getNamespace(themeConfig?.template, shop.slug);
            const eventId = `vc_${currentSlug}_${Date.now()}`;
            let sent = false;
            const send = {
                "BirkBostonProductPage.useEffect.send": (payload)=>{
                    if (sent) return;
                    sent = true;
                    const currency = 'EUR';
                    const value = typeof payload?.price === 'number' ? payload.price : typeof payload?.value === 'number' ? payload.value : undefined;
                    const content_name = payload?.name || undefined;
                    const content_category = payload?.category || undefined;
                    // ► Pixel (si présent)
                    try {
                        if (("TURBOPACK compile-time value", "object") !== 'undefined' && window.fbq) {
                            window.fbq('track', 'ViewContent', {
                                content_ids: [
                                    currentSlug
                                ],
                                content_type: 'product',
                                content_name,
                                value,
                                currency
                            }, {
                                eventID: eventId
                            });
                        }
                    } catch  {}
                    // ► CAPI
                    try {
                        const fbp = getCookie('_fbp');
                        const fbc = getCookie('_fbc');
                        fetch('/api/fb-event', {
                            method: 'POST',
                            headers: {
                                'content-type': 'application/json'
                            },
                            body: JSON.stringify({
                                namespace: ns,
                                shopSlug: shop.slug,
                                templateSlug: themeConfig?.template,
                                eventName: 'ViewContent',
                                event_id: eventId,
                                content_ids: [
                                    currentSlug
                                ],
                                content_name,
                                content_category,
                                value,
                                currency,
                                event_source_url: ("TURBOPACK compile-time truthy", 1) ? window.location.href : "TURBOPACK unreachable",
                                fbp,
                                fbc
                            }),
                            keepalive: true
                        }).catch({
                            "BirkBostonProductPage.useEffect.send": ()=>{}
                        }["BirkBostonProductPage.useEffect.send"]);
                    } catch  {}
                }
            }["BirkBostonProductPage.useEffect.send"];
            // 1) On attend un éventuel payload détaillé envoyé par l'enfant
            const onPayload = {
                "BirkBostonProductPage.useEffect.onPayload": (e)=>{
                    // attendu: { name, price, category, value? }
                    send(e?.detail || undefined);
                }
            }["BirkBostonProductPage.useEffect.onPayload"];
            window.addEventListener('product:payload', onPayload);
            // 2) Fallback minimal si rien ne remonte rapidement
            const t = setTimeout({
                "BirkBostonProductPage.useEffect.t": ()=>send()
            }["BirkBostonProductPage.useEffect.t"], 250);
            return ({
                "BirkBostonProductPage.useEffect": ()=>{
                    window.removeEventListener('product:payload', onPayload);
                    clearTimeout(t);
                }
            })["BirkBostonProductPage.useEffect"];
        }
    }["BirkBostonProductPage.useEffect"], [
        currentSlug,
        shop.slug,
        themeConfig?.template
    ]);
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonProductPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonProductPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonProductPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonProductPage.useMemo[trustReviews]"], [
        shop
    ]);
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonProductPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonProductPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonProductPage.useEffect"], [
        currentSlug
    ]);
    const [products, setProducts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])([]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            let mounted = true;
            ({
                "BirkBostonProductPage.useEffect": async ()=>{
                    try {
                        const res = await fetch(`/api/products/by-shop/${shop.slug}?list=1&limit=12`, {
                            cache: 'no-store'
                        });
                        const data = await res.json();
                        if (mounted) setProducts(Array.isArray(data?.items) ? data.items : []);
                    } catch  {
                        if (mounted) setProducts([]);
                    }
                }
            })["BirkBostonProductPage.useEffect"]();
            return ({
                "BirkBostonProductPage.useEffect": ()=>{
                    mounted = false;
                }
            })["BirkBostonProductPage.useEffect"];
        }
    }["BirkBostonProductPage.useEffect"], [
        shop.slug
    ]);
    const [selectedProduct, setSelectedProduct] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const selectProductAndScroll = (p, anchorId = 'product-showcase-anchor')=>{
        const slug = p?.slug || p?.id;
        if (slug && ("TURBOPACK compile-time value", "object") !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('p', String(slug));
            router.replace(`${url.pathname}?${url.searchParams.toString()}`, {
                scroll: false
            });
        }
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/${shop.slug}`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{}
            }, void 0, false, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 236,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "max-w-7xl mx-auto w-full px-3 sm:px-4 lg:pt-32 lg:px-6",
                children: children
            }, void 0, false, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 244,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: " text-2xl font-black text-start md:text-5xl ",
                        children: "Vous aimerez aussi"
                    }, void 0, false, {
                        fileName: "[project]/ProductPage.tsx",
                        lineNumber: 249,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: " mt-10",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$CarouselProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                            id: "carousel-urbain",
                            items: products,
                            renderItem: (p, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProductCard$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                    cta: false,
                                    index: i,
                                    product: p,
                                    colorPrimary: "",
                                    onSelect: selectProductAndScroll,
                                    onQuickView: setSelectedProduct
                                }, p.slug || p.id || `p-${i}`, false, {
                                    fileName: "[project]/ProductPage.tsx",
                                    lineNumber: 255,
                                    columnNumber: 15
                                }, void 0)
                        }, void 0, false, {
                            fileName: "[project]/ProductPage.tsx",
                            lineNumber: 251,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/ProductPage.tsx",
                        lineNumber: 250,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 248,
                columnNumber: 7
            }, this),
            reels.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                id: "product-video-reels-new",
                className: "reveal bg-white",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 text-center border border-dashed border-gray-400 text-gray-500",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: "VideoReels manquant"
                        }, void 0, false, {
                            fileName: "[project]/ProductPage.tsx",
                            lineNumber: 274,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                "Nombre de vidéos : ",
                                reels.length
                            ]
                        }, void 0, true, {
                            fileName: "[project]/ProductPage.tsx",
                            lineNumber: 275,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/ProductPage.tsx",
                    lineNumber: 273,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 272,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-16 sm:mt-20 border border-dashed border-gray-400 text-gray-500 text-center p-8",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: "TrustSection manquant"
                    }, void 0, false, {
                        fileName: "[project]/ProductPage.tsx",
                        lineNumber: 282,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            "Nombre d'avis : ",
                            trustReviews?.length ?? 0
                        ]
                    }, void 0, true, {
                        fileName: "[project]/ProductPage.tsx",
                        lineNumber: 283,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            "Exemple avis : ",
                            trustReviews?.[0]?.text ?? 'Aucun avis'
                        ]
                    }, void 0, true, {
                        fileName: "[project]/ProductPage.tsx",
                        lineNumber: 284,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 281,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/ProductPage.tsx",
                lineNumber: 287,
                columnNumber: 7
            }, this)
        ]
    }, `pp-${currentSlug}`, true, {
        fileName: "[project]/ProductPage.tsx",
        lineNumber: 235,
        columnNumber: 5
    }, this);
}
_s(BirkBostonProductPage, "zh+LAIMCqw33xy5iPgabvlnBMxA=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useParams"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c = BirkBostonProductPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonProductPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/ShippingTracker.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonShippingTracker,
    "default_colors",
    ()=>default_colors,
    "default_components",
    ()=>default_components
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
'use client';
;
function BirkBostonShippingTracker({ steps }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "py-12",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex justify-between items-center",
            children: steps.map((s, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex-1 text-center relative",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mx-auto w-10 h-10 bg-black text-white rounded-full flex items-center justify-center mb-2",
                            children: i === 0 ? "🛒" : i === 1 ? "🚚" : "🎁"
                        }, void 0, false, {
                            fileName: "[project]/ShippingTracker.tsx",
                            lineNumber: 13,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "text-sm",
                            children: s.date
                        }, void 0, false, {
                            fileName: "[project]/ShippingTracker.tsx",
                            lineNumber: 16,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "text-xs text-gray-600",
                            children: s.label
                        }, void 0, false, {
                            fileName: "[project]/ShippingTracker.tsx",
                            lineNumber: 17,
                            columnNumber: 13
                        }, this),
                        i < steps.length - 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "absolute top-5 right-0 w-full h-px bg-gray-300"
                        }, void 0, false, {
                            fileName: "[project]/ShippingTracker.tsx",
                            lineNumber: 19,
                            columnNumber: 15
                        }, this)
                    ]
                }, i, true, {
                    fileName: "[project]/ShippingTracker.tsx",
                    lineNumber: 12,
                    columnNumber: 11
                }, this))
        }, void 0, false, {
            fileName: "[project]/ShippingTracker.tsx",
            lineNumber: 10,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/ShippingTracker.tsx",
        lineNumber: 9,
        columnNumber: 5
    }, this);
}
_c = BirkBostonShippingTracker;
const default_colors = {
    primary: "#f9f9f9",
    secondary: "#333333"
};
const default_components = [
    "homepage",
    "productPage",
    "reviews",
    "shippingTracker"
];
var _c;
__turbopack_context__.k.register(_c, "BirkBostonShippingTracker");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/BillingPage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonProductPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
function BirkBostonProductPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.6
            });
        }
    }["BirkBostonProductPage.useEffect"], []);
    // Avis (mêmes fallbacks)
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonProductPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonProductPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonProductPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonProductPage.useMemo[trustReviews]"], [
        shop
    ]);
    // Reels
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonProductPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonProductPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonProductPage.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "border border-dashed border-gray-400 text-gray-500 text-center p-4 mb-4",
                children: "NavigationBar manquant"
            }, void 0, false, {
                fileName: "[project]/BillingPage.tsx",
                lineNumber: 111,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 sm:px-8",
                style: {
                    paddingTop: "11vh",
                    minHeight: "85vh",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "6vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 122,
                        columnNumber: 17
                    }, this),
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "text-3xl sm:text-4xl font-extrabold mb-10 mt-12 text-center text-black tracking-tight",
                        children: "Conditions de facturation & Suivi de commande"
                    }, void 0, false, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 124,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-xl font-bold mb-4 text-[#232526]",
                                children: "Facture & transparence"
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 130,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                className: "list-disc ml-6 text-lg space-y-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                children: "Facture instantanée :"
                                            }, void 0, false, {
                                                fileName: "[project]/BillingPage.tsx",
                                                lineNumber: 135,
                                                columnNumber: 29
                                            }, this),
                                            " chaque commande génère automatiquement une facture nominative envoyée à l’adresse e-mail renseignée lors de l’achat."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/BillingPage.tsx",
                                        lineNumber: 134,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                children: "Prix :"
                                            }, void 0, false, {
                                                fileName: "[project]/BillingPage.tsx",
                                                lineNumber: 140,
                                                columnNumber: 29
                                            }, this),
                                            " tous les prix affichés sont en euros TTC (toutes taxes comprises)."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/BillingPage.tsx",
                                        lineNumber: 139,
                                        columnNumber: 25
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                children: "Archivage :"
                                            }, void 0, false, {
                                                fileName: "[project]/BillingPage.tsx",
                                                lineNumber: 144,
                                                columnNumber: 29
                                            }, this),
                                            " vos factures sont également disponibles sur simple demande à notre support."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/BillingPage.tsx",
                                        lineNumber: 143,
                                        columnNumber: 25
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 133,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 129,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "bg-white/90 rounded-3xl shadow-lg border border-[#f6e9d2] px-6 py-8 mb-10",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-xl font-bold mb-4 text-[#232526]",
                                children: "Modifier ou récupérer une facture"
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 152,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-lg",
                                children: "Vous pouvez demander un duplicata ou une correction de facture à tout moment. Notre support traite toutes les demandes sous 24h."
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 155,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 flex justify-center",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "mailto:contact@solena-paris.com",
                                    className: "inline-block px-6 py-3 rounded-2xl bg-black text-white font-bold shadow hover:brightness-110 transition",
                                    children: "Contacter le support : contact@solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/BillingPage.tsx",
                                    lineNumber: 161,
                                    columnNumber: 25
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 160,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 151,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "bg-white/85 rounded-3xl shadow border border-[#f6e9d2] px-6 py-8",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-xl font-bold mb-4 text-[#232526]",
                                children: "Suivi de votre commande"
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 172,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-lg",
                                children: "À tout moment, vous pouvez suivre l’avancement de votre commande et télécharger votre facture via le lien reçu par email après paiement."
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 175,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-base mt-2 text-zinc-700 font-semibold",
                                children: "En cas de question ou de besoin urgent, notre équipe reste disponible 7j/7."
                            }, void 0, false, {
                                fileName: "[project]/BillingPage.tsx",
                                lineNumber: 179,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 171,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "10vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/BillingPage.tsx",
                        lineNumber: 185,
                        columnNumber: 17
                    }, this),
                    " "
                ]
            }, void 0, true, {
                fileName: "[project]/BillingPage.tsx",
                lineNumber: 112,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/BillingPage.tsx",
                lineNumber: 188,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/BillingPage.tsx",
        lineNumber: 106,
        columnNumber: 9
    }, this);
}
_s(BirkBostonProductPage, "6K2bWkTx++nicWTP11WduXEJxWs=");
_c = BirkBostonProductPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonProductPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/Faq.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/* FAQ (centrée) */ __turbopack_context__.s([
    "default",
    ()=>FaqSection
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
;
function FaqSection() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14 bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                className: "text-2xl sm:text-3xl font-black mb-6 text-center",
                children: "Questions fréquentes"
            }, void 0, false, {
                fileName: "[project]/section/Faq.tsx",
                lineNumber: 6,
                columnNumber: 11
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "grid grid-cols-1 gap-6 place-items-center",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "space-y-3 w-full max-w-[720px]",
                    children: [
                        {
                            q: 'Qu’est-ce qui rend vos produits différents ?',
                            a: 'Matériaux choisis, confort anatomique, design intemporel. Le trio gagnant.'
                        },
                        {
                            q: 'Proposez-vous une garantie ?',
                            a: 'Oui, satisfait ou remboursé sous 30 jours.'
                        },
                        {
                            q: 'Délais de livraison ?',
                            a: 'Expédition sous 24/48h, livraison standard 2–4 jours ouvrés.'
                        },
                        {
                            q: 'Si je ne suis pas satisfait(e) ?',
                            a: 'Retour simple et gratuit sous 30 jours.'
                        }
                    ].map(({ q, a })=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                            className: "w-full group rounded-xl bg-white border border-neutral-100 p-4",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                    className: "cursor-pointer list-none flex items-center justify-between",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "font-medium",
                                            children: q
                                        }, void 0, false, {
                                            fileName: "[project]/section/Faq.tsx",
                                            lineNumber: 18,
                                            columnNumber: 21
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "text-neutral-400 group-open:rotate-45 transition",
                                            children: "+"
                                        }, void 0, false, {
                                            fileName: "[project]/section/Faq.tsx",
                                            lineNumber: 19,
                                            columnNumber: 21
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/section/Faq.tsx",
                                    lineNumber: 17,
                                    columnNumber: 19
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-neutral-600 mt-2",
                                    children: a
                                }, void 0, false, {
                                    fileName: "[project]/section/Faq.tsx",
                                    lineNumber: 21,
                                    columnNumber: 19
                                }, this)
                            ]
                        }, q, true, {
                            fileName: "[project]/section/Faq.tsx",
                            lineNumber: 16,
                            columnNumber: 17
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/section/Faq.tsx",
                    lineNumber: 9,
                    columnNumber: 13
                }, this)
            }, void 0, false, {
                fileName: "[project]/section/Faq.tsx",
                lineNumber: 8,
                columnNumber: 11
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/Faq.tsx",
        lineNumber: 5,
        columnNumber: 9
    }, this);
}
_c = FaqSection;
var _c;
__turbopack_context__.k.register(_c, "FaqSection");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/FaQPage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonFaQPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Faq$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/Faq.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
;
;
function BirkBostonFaQPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonFaQPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.6
            });
        }
    }["BirkBostonFaQPage.useEffect"], []);
    // Avis (mêmes fallbacks)
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonFaQPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonFaQPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonFaQPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonFaQPage.useMemo[trustReviews]"], [
        shop
    ]);
    // Reels
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonFaQPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonFaQPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonFaQPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonFaQPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonFaQPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonFaQPage.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/${shop.slug}`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{}
            }, void 0, false, {
                fileName: "[project]/FaQPage.tsx",
                lineNumber: 111,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 sm:px-8",
                style: {
                    paddingTop: "11vh",
                    minHeight: "85vh",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start"
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Faq$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                    fileName: "[project]/FaQPage.tsx",
                    lineNumber: 129,
                    columnNumber: 17
                }, this)
            }, void 0, false, {
                fileName: "[project]/FaQPage.tsx",
                lineNumber: 119,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/FaQPage.tsx",
                lineNumber: 131,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/FaQPage.tsx",
        lineNumber: 107,
        columnNumber: 9
    }, this);
}
_s(BirkBostonFaQPage, "6K2bWkTx++nicWTP11WduXEJxWs=");
_c = BirkBostonFaQPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonFaQPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/GeneralShopCondition.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>TermsShop,
    "generateStaticParams",
    ()=>generateStaticParams
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module '@/i18n/config'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
;
;
const toc = [
    "ARTICLE 1 - DÉFINITION",
    "ARTICLE 2 - OBJET ET DOMAINE D’APPLICATION DES CGV",
    "ARTICLE 3 - VERSION EN VIGUEUR DES CGV",
    "ARTICLE 4 - CONDITIONS D’UTILISATION DU SITE",
    "ARTICLE 5 - DESCRIPTION DES PRODUITS",
    "ARTICLE 6 - RÉALISATION DES COMMANDES",
    "ARTICLE 7 - PRIX",
    "ARTICLE 7 bis - ENCAISSEMENT & OPÉRATEUR DE PAIEMENT",
    "ARTICLE 8 - LIVRAISON DES PRODUITS COMMANDÉS",
    "ARTICLE 9 - RÉCEPTION DES PRODUITS PAR LE CLIENT",
    "ARTICLE 10 - DROIT DE RÉTRACTATION",
    "ARTICLE 11 - PUBLICATION DES AVIS",
    "ARTICLE 12 - GARANTIE",
    "ARTICLE 13 - LIMITATION DE RESPONSABILITÉ",
    "ARTICLE 14 - PROTECTION DES DONNÉES PERSONNELLES",
    "ARTICLE 15 - PROPRIÉTÉ INTELLECTUELLE",
    "ARTICLE 16 - LIENS DE TIERS",
    "ARTICLE 17 - LOI APPLICABLE",
    "ARTICLE 18 - LITIGES",
    "ARTICLE 19 - COORDONNÉES"
];
function TermsShop() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "max-w-3xl mx-auto py-10 px-3 sm:px-8",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "text-3xl sm:text-4xl font-extrabold mb-1 text-black tracking-tight",
                children: "Conditions Générales de Vente et d’Utilisation (CGV)"
            }, void 0, false, {
                fileName: "[project]/section/GeneralShopCondition.tsx",
                lineNumber: 29,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-xs text-gray-500 mb-4",
                children: "Dernière mise à jour : 29 juillet 2025"
            }, void 0, false, {
                fileName: "[project]/section/GeneralShopCondition.tsx",
                lineNumber: 32,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                className: "mb-10 bg-neutral-100 border border-neutral-200 rounded-xl p-4 shadow-sm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "font-semibold text-black mb-2",
                        children: "Table des matières"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 36,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "flex flex-wrap gap-x-6 gap-y-1 text-sm text-black/80",
                        children: toc.map((title, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                className: "whitespace-nowrap",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "font-mono font-bold text-black/60",
                                        children: i + 1 < 10 ? `0${i + 1}` : i + 1
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 40,
                                        columnNumber: 29
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "ml-2",
                                        children: title.replace(/^ARTICLE \d+ - /, "")
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 41,
                                        columnNumber: 29
                                    }, this)
                                ]
                            }, title, true, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 39,
                                columnNumber: 25
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 37,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/GeneralShopCondition.tsx",
                lineNumber: 35,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "prose prose-neutral max-w-none text-black",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Les présentes Conditions Générales de Vente et d’Utilisation (désignées ci-après « CGV ») régissent les relations entre d’une part solena-paris, ayant pour numéro d’immatriculation 488199910, ayant son siège à 6 RUE LAVOISIER, 91430 IGNY, dont le nom commercial est solena-paris (ci-après « solena-paris »), et d’autre part toute personne physique agissant à titre non professionnel ayant effectué une visite et/ou un achat sur le site www.solena-paris.com (le « Site »), ci-dessous dénommée « l’Utilisateur »."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 48,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Le Site utilise une solution SaaS opérée par Sogecommerce pour le compte de solena-paris et de ses boutiques partenaires."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 51,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "À titre liminaire, il convient de définir les termes utilisés par les présentes CGV."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 54,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 1 - DÉFINITION"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 58,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "Client :"
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 60,
                                        columnNumber: 25
                                    }, this),
                                    " tout utilisateur du Site qui dispose d’un compte client sur le Site et/ou qui réalise un achat d’un Produit par l’intermédiaire du Site. Chaque Client est un Utilisateur du Site."
                                ]
                            }, void 0, true, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 60,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "Commande :"
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 61,
                                        columnNumber: 25
                                    }, this),
                                    " process qui consiste pour le Client à choisir les Produits qu’il souhaite acheter. Cette Commande est finalisée lorsque le Client a choisi les produits qu’il souhaite se faire livrer ainsi que les options de livraison et lorsqu’il a finalisé le paiement de ces produits."
                                ]
                            }, void 0, true, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 61,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "Produit :"
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 62,
                                        columnNumber: 25
                                    }, this),
                                    " désigne tout produit qui peut être visionné ou acheté sur le Site par un Utilisateur. Il peut s’agir d’un produit présent sur le Site et non encore acheté par l’Utilisateur, ou bien d’un produit présent (ou non) sur le Site et acheté par l’Utilisateur."
                                ]
                            }, void 0, true, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 62,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        children: "Utilisateur :"
                                    }, void 0, false, {
                                        fileName: "[project]/section/GeneralShopCondition.tsx",
                                        lineNumber: 63,
                                        columnNumber: 25
                                    }, this),
                                    " toute personne physique qui accède au Site, indépendamment du fait qu’elle soit Client ou non."
                                ]
                            }, void 0, true, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 63,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 59,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 2 - OBJET ET DOMAINE D’APPLICATION DES CGV"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 66,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les présentes CGV sont accessibles à tout moment sur le Site. Elles ont pour objet de définir les conditions de Commande, de paiement, de livraison et de gestion des éventuels retours des Produits commandés par les Clients ainsi que les conditions dans lesquelles les Utilisateurs peuvent accéder ou utiliser le Site.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 68,
                                columnNumber: 338
                            }, this),
                            "Ces CGV sont systématiquement communiquées à tout Client préalablement à la passation de Commande et prévaudront, le cas échéant, sur toute autre version ou tout autre document contradictoire.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 69,
                                columnNumber: 213
                            }, this),
                            "Le Client déclare avoir pris connaissance des présentes CGV et les avoir acceptées avant la passation de sa Commande. La validation de la Commande par le Client vaut acceptation sans restriction ni réserve des présentes CGV.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 70,
                                columnNumber: 245
                            }, this),
                            "Lorsqu’il visite l’une quelconque des parties de ce Site sans réaliser de commande, chaque Utilisateur s’engage, sans restriction ni réserve, à respecter les présentes CGV."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 67,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 3 - VERSION EN VIGUEUR DES CGV"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 74,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les CGV peuvent faire l'objet de modifications ultérieures afin de prendre en compte toute injonction ou recommandation administrative, ainsi que toute évolution légale, jurisprudentielle, et/ou technique.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 76,
                                columnNumber: 226
                            }, this),
                            "Dans tous les cas la version des CGV applicable à l'achat du Client est celle en vigueur sur le Site à la date de passation de la commande. La nouvelle version des CGV seront opposables aux Utilisateurs du Site et aux Clients à compter de leur mise en ligne et ne peuvent s'appliquer aux transactions conclues antérieurement."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 75,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 4 - CONDITIONS D’UTILISATION DU SITE"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 80,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le Site est hébergé sur Shopify Inc, fournisseur de la plateforme numérique d’e-commerce qui permet à solena-paris la présentation et la vente de ses Produits et services.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 82,
                                columnNumber: 192
                            }, this),
                            "En acceptant ces CGV, l’Utilisateur déclare avoir la capacité requise pour contracter et acquérir les Produits proposés sur le Site.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 83,
                                columnNumber: 153
                            }, this),
                            "solena-paris n'a pas vocation à vendre les Produits sur le Site à des professionnels, mais uniquement à des consommateurs ou à des non professionnels, pour leurs besoins personnels. solena-paris pourra réduire ou refuser les commandes d'un même Produit (ou de plusieurs Produits) passées, notamment en quantités importantes,  avec la même carte de crédit et/ou utilisant la même adresse de facturation et/ou d’expédition.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 84,
                                columnNumber: 442
                            }, this),
                            "L’Utilisateur s’engage à ne pas utiliser les Produits ou services de ce Site à toute fin illégale ou non autorisée.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 85,
                                columnNumber: 136
                            }, this),
                            "L’Utilisateur s’engage à ne pas mettre en péril le bon fonctionnement du Site par l’utilisation de moyens informatiques tels que les vers, les virus ou tout autre code ou procédé informatique de nature préjudiciable pour le Site.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 86,
                                columnNumber: 250
                            }, this),
                            "Le service du Site, son fonctionnement ainsi que toute partie ou tout contenu du service du Site, peuvent être interrompus à tout moment par solena-paris, et ce sans préavis ou toute autre information préalable de l’Utilisateur. solena-paris n’est pas responsable de toute suspension ou interruption du service, d’une partie du service du Site ou du fonctionnement de celui-ci."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 81,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 5 - DESCRIPTION DES PRODUITS"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 90,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les Produits proposés à la vente sont ceux présentés sur le Site de solena-paris.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 92,
                                columnNumber: 102
                            }, this),
                            "Les caractéristiques principales des Produits, regroupant l'ensemble des informations substantielles requises par la réglementation applicable et notamment les spécifications, illustrations et indications de dimensions ou de capacité des Produits, sont présentées sur le Site dans la partie description.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 93,
                                columnNumber: 324
                            }, this),
                            "Le Client est tenu de se reporter au descriptif de chaque Produit afin d'en connaître les propriétés, les particularités essentielles avant toute passation de Commande. Le choix et l'achat d'un Produit sont de la seule responsabilité du Client.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 94,
                                columnNumber: 265
                            }, this),
                            "L’Utilisateur déclare être informé que des photographies des Produits sont présentes sur le Site, et qu’elles permettent un affichage aussi clair que possible de l’apparence des Produits.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 95,
                                columnNumber: 208
                            }, this),
                            "L’Utilisateur reconnaît cependant que solena-paris ne peut assurer que les Produits tels qu’ils seront affichés sur le terminal de l’Utilisateur et tels qu’ils seront reçus seront exactement identiques aux photographies, en raison notamment des contraintes techniques de mise à disposition des photographies sur le Site.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 96,
                                columnNumber: 341
                            }, this),
                            "Les offres de Produits s'entendent dans la limite des stocks disponibles, tels que précisés lors de la passation de la Commande.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 97,
                                columnNumber: 149
                            }, this),
                            "Pour tous les Produits expédiés hors Union européenne et DOM-TOM, le prix sera calculé hors taxes sur la facture. Des droits de douane ou autres taxes locales ou droits d'importation ou taxes d'état sont susceptibles d'être exigibles. Ils seront à la charge et relèvent de la seule responsabilité du Client."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 91,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 6 - RÉALISATION DES COMMANDES"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 101,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Passation de la Commande"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 103,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 103,
                                columnNumber: 52
                            }, this),
                            "Toute Commande s’effectue uniquement à partir du Site selon les modalités ci-après.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 104,
                                columnNumber: 104
                            }, this),
                            "Pour passer sa Commande, il appartient au Client de :",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 105,
                                columnNumber: 74
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 102,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Sélectionner sur le Site les Produits qu'il désire commander et les ajouter à son panier. La passation de la Commande s’effectue sans qu’il soit nécessaire de créer un compte personnel sur le Site ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 108,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Renseigner ses coordonnées et l’adresse de livraison ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 109,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Choisir le mode de livraison."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 110,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 107,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le Client a la possibilité de vérifier le détail de sa Commande, son prix total et de corriger d'éventuelles erreurs avant de confirmer sa Commande. Le Client s’engage à fournir des informations relatives à ses coordonnées qui sont à jour, complètes, exactes et exhaustives.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 113,
                                columnNumber: 295
                            }, this),
                            "L'enregistrement d'une Commande sur le Site est réalisé lorsque le Client valide sa Commande via le bouton prévu à cet effet. Cette validation implique l'acceptation de l'intégralité des présentes CGV.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 114,
                                columnNumber: 222
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Confirmation de la Commande"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 115,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 115,
                                columnNumber: 55
                            }, this),
                            "La Commande n'est définitive qu'après l'envoi au Client, par courrier électronique à l’adresse email indiquée par celui-ci lors de la passation de sa Commande, de la confirmation de l'acceptation de la commande par solena-paris sans délai et après encaissement de l'intégralité du prix par celui-ci.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 116,
                                columnNumber: 320
                            }, this),
                            "Toute Commande passée sur le Site, validée par le Client et confirmée par solena-paris, dans les conditions et selon les modalités ci-dessus décrites, constitue la formation d'un contrat conclu à distance entre le Client et solena-paris.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 117,
                                columnNumber: 258
                            }, this),
                            "Le Client pourra suivre l'évolution de sa Commande sur le Site par le moyen du numéro de suivi indiqué par solena-paris dans l’email de confirmation de sa Commande.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 118,
                                columnNumber: 185
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Modification et annulation de la Commande par le Client"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 119,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 119,
                                columnNumber: 83
                            }, this),
                            "Une fois confirmée et acceptée par solena-paris dans les conditions décrites ci-dessus et en cours d’envoi, la Commande n'est pas modifiable par le Client et ne peut être annulée par celui-ci, hors l'exercice du droit de rétractation ou cas de force majeure.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 120,
                                columnNumber: 279
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Modification et annulation de la commande par solena-paris"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 121,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 121,
                                columnNumber: 86
                            }, this),
                            "solena-paris se réserve le droit d'annuler ou de refuser toute commande d'un Client avec lequel il existerait un litige relatif au paiement d'une commande antérieure.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 122,
                                columnNumber: 187
                            }, this),
                            "En cas de modification ou d’annulation d’une Commande par solena-paris, celui-ci avertit le Client, sans délai, en le notifiant/contactant par les différents moyens suivants :",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 123,
                                columnNumber: 196
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 112,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Par courrier électronique à l’adresse email indiquée par le Client lors de la passation de sa commande ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 126,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Par téléphone au numéro de téléphone fourni par le Client lors de la passation de sa commande."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 127,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 125,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "En cas d’annulation de la Commande par solena-paris, le Client sera remboursé dans un délai de 14 jours à compter de la notification au Client de l’annulation de la Commande."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 129,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 7 - PRIX"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 133,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Montants appliqués"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 135,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 135,
                                columnNumber: 46
                            }, this),
                            "Les prix des Produits appliqués au Client correspondent à ceux qui sont affichés sur le Site au moment de sa Commande. Les prix sont exprimés en Euros, toutes taxes comprises (TTC) et tiennent compte des taxes applicables au jour de la Commande.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 136,
                                columnNumber: 266
                            }, this),
                            "Ils tiennent également compte d'éventuelles réductions qui seraient consenties par solena-paris et indiquées sur le Site. Toute annonce de réduction de prix indiquera le prix pratiqué par solena-paris avant l'application de la réduction de prix.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 137,
                                columnNumber: 266
                            }, this),
                            "Les tarifs ne comprennent pas les frais de traitement, les frais d'expédition, de transport et de livraison, qui sont facturés en supplément, dans les conditions indiquées sur le Site et calculés préalablement à la passation de la Commande.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 138,
                                columnNumber: 261
                            }, this),
                            "L’Utilisateur reconnaît et accepte que le prix des Produits peut être modifié sans préavis. En particulier, ces modifications peuvent avoir lieu en raison des variations des prix des matières premières, des frais logistiques ou toute autre raison."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 134,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Frais de livraison"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 141,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Les frais de livraison sont précisés toutes taxes comprises sur le Site et sont indiqués au Client lors de la passation de la Commande. Ils sont mis à la charge exclusive du Client. Le Client est informé que les frais de livraison dépendent du territoire de l’adresse de livraison du Produit. Ils ne comprennent pas les éventuels droits de douane ou autres taxes locales ou droits d'importation ou taxes d'état susceptibles d'être exigés qui seront également à la charge du Client."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 142,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Modalités de paiement"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 145,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les Commandes passées sur le Site sont des commandes avec obligation de paiement.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 147,
                                columnNumber: 102
                            }, this),
                            "Le prix est payable comptant, en totalité au jour de la passation de la Commande par le Client, par voie de paiement sécurisé, selon les modalités suivantes :"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 146,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Par Paypal ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 151,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Par Apple Pay ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 152,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Par cartes bancaires : Carte Bancaire, Visa, MasterCard, American Express."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 153,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 150,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le paiement par carte bancaire est irrévocable, sauf en cas d'utilisation frauduleuse de la carte. Dans ce cas, le Client peut demander l'annulation du paiement et la restitution des sommes correspondantes.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 156,
                                columnNumber: 227
                            }, this),
                            "solena-paris ne sera pas tenu de procéder à la délivrance des Produits commandés par le Client si celui-ci ne lui en paye pas le prix en totalité dans les conditions et ci-dessus indiquées.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 157,
                                columnNumber: 210
                            }, this),
                            "Les paiements effectués par le Client ne seront considérés comme définitifs qu'après encaissement effectif des sommes dues, par solena-paris.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 158,
                                columnNumber: 162
                            }, this),
                            "En outre, solena-paris pourra, en cas de non-respect des conditions de paiement figurant ci-dessus, de suspendre ou d'annuler la livraison des Commandes en cours effectuées par le Client. solena-paris pourra également refuser toute commande ou livraison en cas de refus d’autorisation de paiement par carte bancaire des organismes bancaires, en cas de non-paiement ou de paiement partiel.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 159,
                                columnNumber: 409
                            }, this),
                            "Sauf preuve contraire, les données enregistrées dans le système informatique de Shopify pour solena-paris constituent la preuve de l'ensemble des transactions conclues avec le Client."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 155,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 7 bis - ENCAISSEMENT & OPÉRATEUR DE PAIEMENT"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 163,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Afin d’assurer la sécurité des paiements et la gestion multi-boutique, le règlement des achats effectués sur le Site est traité par la plateforme sécurisée ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Sogecommerce"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 165,
                                columnNumber: 177
                            }, this),
                            ", opérateur de paiement pour solena-paris et ses boutiques partenaires.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 165,
                                columnNumber: 267
                            }, this),
                            "Ainsi, il est possible que le libellé figurant sur le relevé bancaire du Client soit ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "“BOUTIQUES PARTENAIRES / Sogecommerce”"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 166,
                                columnNumber: 106
                            }, this),
                            " ou un libellé similaire.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 166,
                                columnNumber: 176
                            }, this),
                            "Cette mention garantit la traçabilité et la sécurité de chaque transaction. Pour toute question, le Client peut contacter le service client via les coordonnées indiquées à l’article 19."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 164,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Le Site propose, sous conditions d’éligibilité, une facilité de paiement en plusieurs fois sans frais. Cette option est clairement affichée au moment du passage de commande et disponible via les partenaires de paiement du Site. En cas d’acceptation, le Client s’engage à honorer l’ensemble des échéances prévues."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 171,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 8 - LIVRAISON DES PRODUITS COMMANDÉS"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 176,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Livraison des Produits"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 178,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 178,
                                columnNumber: 50
                            }, this),
                            "Les Produits sont livrés à l’adresse renseignée par le Client au moment de la Commande.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 179,
                                columnNumber: 108
                            }, this),
                            "Les délais de livraisons sont indiqués sur le Site et précisés au moment de la Commande, ils comprennent les délais d’expédition, de traitement et d’acheminement de la Commande. Ils peuvent varier en fonction du mode de livraison et du territoire choisi. En tout état de cause, les Produits sont délivrés dans un délai de 2 à 10 jours ouvrés à compter de la Commande à l'adresse indiquée par le Client lors de sa Commande sur le Site. En cas de retard de livraison consécutif à un retard du transporteur, le Client en sera informé dans les meilleurs délais.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 180,
                                columnNumber: 578
                            }, this),
                            "Sauf cas particulier ou indisponibilité d'un ou plusieurs Produits, les Produits commandés seront délivrés en une seule fois.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 181,
                                columnNumber: 146
                            }, this),
                            "Le Client est informé qu’en cas de rupture de stock momentanée, générée par une forte demande, ou en cas de retard Le Client est informé qu’en cas de rupture de stock momentanée, générée par une forte demande, ou en cas de retard d’expédition, les délais de livraison peuvent être augmentés.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Défaut de livraison"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 185,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 185,
                                columnNumber: 47
                            }, this),
                            "En cas de défaut de livraison, le Client reconnaît et accepte expressément qu’il est tenu d’apporter les éventuelles preuves de l’absence de livraison. Il s’engage à les fournir dans les plus brefs délais à solena-paris afin que solena-paris puisse, à sa propre discrétion et en appréciation des éléments de preuve fournis par le Client, décider d’un renvoi de Produits identiques à ceux commandés au Client, et ce sans aucun frais supplémentaire à la charge du Client.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 186,
                                columnNumber: 490
                            }, this),
                            "En outre, si les Produits commandés n'ont pas été délivrés dans un délai de livraison mentionné au moment de la Commande, le Client pourra demander à solena-paris l’annulation de sa Commande, après l’avoir mis en demeure de s’exécuter dans un délai supplémentaire raisonnable non respecté par solena-paris.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 187,
                                columnNumber: 327
                            }, this),
                            "En cas d’annulation, la totalité des sommes versées par le Client lui seront alors restituées au plus tard dans les quatorze (14) jours à compter de la demande d’annulation de sa Commande."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 177,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 9 - RÉCEPTION DES PRODUITS PAR LE CLIENT"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 191,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le Client est tenu de vérifier dès réception, l'état de l'emballage et la conformité des Produits délivrés.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 193,
                                columnNumber: 128
                            }, this),
                            "Le transfert de risque de perte et de détérioration s'y rapportant, ne sera réalisé qu'au moment où le Client prendra physiquement possession des Produits."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 192,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 10 - DROIT DE RÉTRACTATION"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 197,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Conformément aux dispositions légales en vigueur, le Client dispose d'un délai de quatorze (14) jours à compter de la réception des Produits pour exercer son droit de rétractation auprès de solena-paris, sans avoir à justifier de motifs ni à payer de pénalité, à fin d'échange ou de remboursement.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 199,
                                columnNumber: 318
                            }, this),
                            "Les retours des Produits sont à effectuer dans leur état d'origine et complets (emballage, accessoires, notice...) permettant leur remise sur le marché à l'état neuf, accompagnés du justificatif d'achat et du bon de retour. Les retours sont à effectuer dans un délai de 14 jours à compter de la notification à solena-paris de la décision de rétractation du Client.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 200,
                                columnNumber: 385
                            }, this),
                            "Les Produits endommagés, salis ou incomplets ne sont pas repris. Pour des raisons d’hygiène ou de protection de la santé et en application de l’article L.221-28 du code de la consommation, le droit de rétractation du Client est exclu pour les Produits qui ont été descellés.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 201,
                                columnNumber: 295
                            }, this),
                            "Le Client exerce son droit de rétractation auprès de solena-paris en adressant une demande claire et non ambiguë de se rétracter avec le numéro de commande par email à l’adresse suivante : ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: "mailto:contact@solena-paris.com",
                                className: "underline",
                                children: "contact@solena-paris.com"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 202,
                                columnNumber: 210
                            }, this),
                            ". Un accusé de réception sera immédiatement communiqué au Client.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 202,
                                columnNumber: 367
                            }, this),
                            "En cas d'exercice du droit de rétractation dans le délai susvisé, seuls le prix du ou des Produits achetés et les frais de livraison sont remboursés, les frais de retour restent à la charge du Client.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 203,
                                columnNumber: 221
                            }, this),
                            "Le remboursement sera effectué dans un délai de 14 jours à compter de la réception du ou des Produits retournés par le Client à solena-paris."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 198,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 11 - PUBLICATION DES AVIS"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 207,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "solena-paris propose aux Clients la possibilité de publier des avis ou commentaires sur leurs achats.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 209,
                                columnNumber: 122
                            }, this),
                            "L’objectif est de fournir aux Utilisateurs des retours d’expérience sur l’utilisation des Produits de solena-paris."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 208,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Conditions de dépôts d’avis"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 212,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Le Client s’engage à ne pas déposer des avis diffamatoires, injurieux, obscènes, offensants, violents ou incitant à la violence, politique, raciste ou xénophobe et de manière générale contraire aux lois et règlements en vigueur, aux droits des personnes ou aux bonnes mœurs ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 214,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Portant atteinte à la vie privée de tiers ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 215,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "Portant atteinte au droit d'auteur ou à tous droits de tiers."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 216,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 213,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Aucune contrepartie n'est fournie par solena-paris en échange d'un dépôt d'avis.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 219,
                                columnNumber: 101
                            }, this),
                            "Les avis sont déposés soit spontanément par l’Utilisateur, soit à l’issue d’un relevé d’achats vérifiés.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 220,
                                columnNumber: 125
                            }, this),
                            "Dans tous les cas les avis font l’objet d’une modération."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 218,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Classement des avis"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 223,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Par défaut, les avis sont classés dans l'ordre chronologique, du plus récent au plus ancien. L’Utilisateur peut modifier les règles d’affichage selon les critères de tri proposés sur le Site."
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 224,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Délais de publication et de conservation"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 227,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Un délai de 8 jours maximum est à prévoir entre le dépôt de l’avis et sa publication.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 229,
                                columnNumber: 106
                            }, this),
                            "L’avis reste en ligne pendant un délai maximum de 3 ans à compter de son dépôt. Ils sont ensuite supprimés ou anonymisés."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 228,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Modération"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 232,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les avis sont soumis à une modération de solena-paris qui dispose de la faculté de ne pas publier ou de supprimer des commentaires incluant des données personnelles ou non conformes.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 234,
                                columnNumber: 203
                            }, this),
                            "solena-paris peut refuser de publier un avis dans de nombreux cas, par exemple : note incohérente, avis hors sujet, informations personnelles, avis destiné à porter une réclamation, etc."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 233,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Autorisation d'exploitation"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 237,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "L’auteur de l’avis autorise, à titre gratuit, l'utilisation des commentaires et photos dont il est l'auteur par solena-paris pour une exploitation en relation avec la commercialisation et la promotion du produit sur lequel il porte.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 239,
                                columnNumber: 253
                            }, this),
                            "À cette fin, l’auteur de l’avis concède à solena-paris les droits d'exploitation suivants : reproduction, représentation, diffusion, adaptation et dérivés."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 238,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 12 - GARANTIE"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 243,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Conformément à ses obligations légales, solena-paris répond des défauts de conformité apparaissant sur votre produit dans un délai de 2 ans à compter de sa livraison.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 246,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 246,
                                columnNumber: 27
                            }, this),
                            "Le Client dispose d’un délai de deux ans à compter de la délivrance du bien pour obtenir la mise en œuvre de la garantie légale de conformité en cas d’apparition d’un défaut de conformité.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 247,
                                columnNumber: 209
                            }, this),
                            "Durant ce délai, le Client n’est tenu d’établir que l’existence du défaut de conformité et non la date d’apparition de celui-ci. Lorsque le contrat de vente du bien prévoit la fourniture d’un contenu numérique ou d’un service numérique de manière continue pendant une durée supérieure à deux ans, la garantie légale est applicable à ce contenu numérique ou ce service numérique tout au long de la période de fourniture prévue. Durant ce délai, le Client n’est tenu d’établir que l’existence du défaut de conformité affectant le contenu numérique ou le service numérique et non la date d’apparition de celui-ci.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 248,
                                columnNumber: 631
                            }, this),
                            "La garantie légale de conformité emporte obligation pour solena-paris, le cas échéant, de fournir toutes les mises à jour nécessaires au maintien de la conformité du bien.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 249,
                                columnNumber: 192
                            }, this),
                            "La garantie légale de conformité donne au Client droit à la réparation ou au remplacement du bien dans un délai de trente jours suivant sa demande, sans frais et sans inconvénient majeur pour lui.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 250,
                                columnNumber: 217
                            }, this),
                            "Si le bien est réparé dans le cadre de la garantie légale de conformité, le Client bénéficie d’une extension de six mois de la garantie initiale.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 251,
                                columnNumber: 166
                            }, this),
                            "Si le Client demande la réparation du bien, mais que solena-paris impose le remplacement, la garantie légale de conformité est renouvelée pour une période de deux ans à compter de la date de remplacement du bien.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 252,
                                columnNumber: 233
                            }, this),
                            "Le Client peut obtenir une réduction du prix d’achat en conservant le bien ou mettre fin au contrat en se faisant rembourser intégralement contre restitution du bien, si :"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 244,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "solena-paris refuse de réparer ou de remplacer le bien ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 256,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "La réparation ou le remplacement du bien intervient après un délai de trente jours ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 257,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "La réparation ou le remplacement du bien occasionne un inconvénient majeur pour le Client, notamment lorsque le Client supporte définitivement les frais de reprise ou d’enlèvement du bien non conforme, ou s’il supporte les frais d’installation du bien réparé ou de remplacement ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 258,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "La non-conformité du bien persiste en dépit de la tentative de mise en conformité de solena-paris restée infructueuse."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 259,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 255,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le Client a également droit à une réduction du prix du bien ou à la résolution du contrat lorsque le défaut de conformité est si grave qu’il justifie que la réduction du prix ou la résolution du contrat soit immédiate. Le Client n’est alors pas tenu de demander la réparation ou le remplacement du bien au préalable.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 262,
                                columnNumber: 337
                            }, this),
                            "Le Client n’a pas droit à la résolution de la vente si le défaut de conformité est mineur.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 263,
                                columnNumber: 111
                            }, this),
                            "Toute période d’immobilisation du bien en vue de sa réparation ou de son remplacement suspend la garantie qui restait à courir jusqu’à la délivrance du bien remis en état.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 264,
                                columnNumber: 192
                            }, this),
                            "Les droits mentionnés ci-dessus résultent de l’application des articles L. 217-1 à L. 217-32 du Code de la consommation.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 265,
                                columnNumber: 141
                            }, this),
                            "Si solena-paris fait obstacle de mauvaise foi à la mise en œuvre de la garantie légale de conformité encourt une amende civile d’un montant maximal de 300 000 euros, qui peut être porté jusqu’à 10 % du chiffre d’affaires moyen annuel (article L. 241-5 du Code de la consommation).",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 266,
                                columnNumber: 301
                            }, this),
                            "Le Client bénéficie également de la garantie légale des vices cachés en application des articles 1641 à 1649 du Code civil, pendant une durée de deux ans à compter de la découverte du défaut. Cette garantie donne droit à une réduction de prix si le bien est conservé ou à un remboursement intégral contre restitution du bien."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 261,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 13 - LIMITATION DE RESPONSABILITÉ"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 270,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "La responsabilité de solena-paris ne saurait être engagée dans les cas suivants :"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 271,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "En cas de non-respect de la législation du pays dans lequel les Produits sont délivrés, qu’il appartient au Client de vérifier avant passation de sa Commande ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 275,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "En cas de mauvaise utilisation des Produits, d’utilisation à des fins professionnelles, de négligence ou défaut d’entretien de la part du Client ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 276,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "En cas de dommages résultant de problèmes de connexion à internet du Client ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 277,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "En cas d’usure normale du Produit ;"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 278,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: "En cas de survenance d’un évènement de force majeure au sens de l'article 1218 du code civil."
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 279,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 274,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 14 - PROTECTION DES DONNÉES PERSONNELLES"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 283,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Dans le cadre du traitement de la commande et de la livraison des Produits, solena-paris collecte et traite, en qualité de responsable de traitement, les données personnelles du Client conformément à la réglementation relative à la protection des données à caractère personnel telle qu’issue de la loi n°78-17 du 6 janvier 1978 relative à l’informatique, aux fichiers et aux libertés, dite loi « Informatique et Libertés » et du Règlement UE 2016/679 sur la protection des données ou « RGPD ».",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 285,
                                columnNumber: 514
                            }, this),
                            "Les données personnelles demandées au Client sont nécessaires au traitement de sa commande, à la facturation, au suivi de la relation contractuelle avec le Client et à la publication des avis. Ces données peuvent être communiquées aux éventuels partenaires et sous-traitants de solena-paris ou de Sogecommerce chargés de l'exécution, du traitement, de la gestion et du paiement des commandes, ainsi que de la livraison des Produits.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 286,
                                columnNumber: 453
                            }, this),
                            "Les données peuvent être hébergées chez des prestataires techniques conformes RGPD (notamment Supabase, Vercel, Stripe, Mollie, Sogecommerce, etc.).",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 287,
                                columnNumber: 169
                            }, this),
                            "Pour en savoir plus sur la gestion des informations le concernant et sur ses droits, le Client est invité à consulter la politique de confidentialité des données accessible sur le Site à l’adresse indiquée."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 284,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 15 - PROPRIÉTÉ INTELLECTUELLE"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 290,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "solena-paris est titulaire des droits de propriété intellectuelle afférents au contenu du Site, comprenant notamment les données, les textes, les images, les photographies, les dénominations, les marques et les logos, qui sont protégés par le droit de la propriété intellectuelle.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 292,
                                columnNumber: 301
                            }, this),
                            "En dehors des exceptions légales et en application de l’article L.122-4 du code de la propriété intellectuelle, toute reproduction, représentation, traduction, adaptation, transformation intégrale ou partielle de ce contenu, ainsi que tout arrangement, réalisé par tous moyens et procédés quelconques et sans le consentement préalable de solena-paris, est illicite et est susceptible de constituer un délit de contrefaçon permettant d’engager la responsabilité civile et pénale de son auteur."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 291,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 16 - LIENS DE TIERS"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 296,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "L’Utilisateur reconnaît que certains contenus et services disponibles par le biais du Site pourraient inclure des éléments provenant de tierces parties.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 298,
                                columnNumber: 173
                            }, this),
                            "L’Utilisateur reconnaît que les liens provenant de tierces parties sur ce Site pourraient le rediriger vers des sites web de tiers qui ne sont pas affiliés à solena-paris. solena-paris n’est pas tenue d’examiner ou d’évaluer le contenu ou l’exactitude de ces sites, et ne garantit pas et n’assume aucune responsabilité quant à tout contenu, site web, produit, service ou autre élément accessible sur ou depuis ces sites tiers.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 299,
                                columnNumber: 447
                            }, this),
                            "solena-paris avertit l’Utilisateur qu’il est tenu de lire attentivement les politiques et pratiques des tierces parties et de bien les comprendre avant de s’engager dans toute transaction. Les plaintes, réclamations, préoccupations, ou questions concernant les produits de ces tiers doivent être soumises à ces mêmes tiers."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 297,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 17 - LOI APPLICABLE"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 303,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les présentes CGV et les opérations qui en découlent sont soumises à la loi française.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 305,
                                columnNumber: 107
                            }, this),
                            "Elles sont rédigées en langue française. Dans le cas où elles seraient traduites en une ou plusieurs langues, seul le texte français ferait foi en cas de litige. Des traductions peuvent être proposées à titre informatif uniquement."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 304,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 18 - LITIGES"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 310,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Le Client peut former une réclamation écrite qu’il adresse à solena-paris soit par email, soit via le formulaire de contact disponible sur le Site.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 312,
                                columnNumber: 168
                            }, this),
                            "En cas de litiges relatifs aux présentes CGV, les Parties essaieront dans la mesure du possible de résoudre leur litige à l'amiable.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 313,
                                columnNumber: 153
                            }, this),
                            "À défaut d'accord amiable, tous les litiges auxquels les opérations d'achat et de vente conclues en application des présentes CGV pourraient donner lieu, concernant tant leur validité, leur interprétation, leur exécution, leur résiliation, leurs conséquences et leurs suites et qui n'auraient pu être résolues entre les parties soumis aux tribunaux territorialement compétents dans les conditions de droit commun.",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 314,
                                columnNumber: 434
                            }, this),
                            "Il sera également bientôt possible de recourir à un médiateur de la consommation. Des démarches sont en cours."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 311,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "!mt-12 !mb-2 font-bold text-black",
                        children: "ARTICLE 19 - COORDONNÉES"
                    }, void 0, false, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 318,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            "Les Utilisateurs peuvent poser des questions relatives aux présentes CGV à l’adresse suivante : ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: "mailto:contact@solena-paris.fr",
                                className: "underline",
                                children: "contact@solena-paris.fr"
                            }, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 320,
                                columnNumber: 117
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/GeneralShopCondition.tsx",
                                lineNumber: 320,
                                columnNumber: 207
                            }, this),
                            "Un conseiller vous répond sous 24h/48h maximum, 7j/7 hors jours fériés."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/GeneralShopCondition.tsx",
                        lineNumber: 319,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/GeneralShopCondition.tsx",
                lineNumber: 46,
                columnNumber: 13
            }, this),
            " "
        ]
    }, void 0, true, {
        fileName: "[project]/section/GeneralShopCondition.tsx",
        lineNumber: 28,
        columnNumber: 9
    }, this);
}
_c = TermsShop;
function generateStaticParams() {
    return locales.map((locale)=>({
            locale
        }));
}
var _c;
__turbopack_context__.k.register(_c, "TermsShop");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/TermsShopPage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonTermsShopPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$GeneralShopCondition$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/GeneralShopCondition.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
;
;
function BirkBostonTermsShopPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonTermsShopPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.6
            });
        }
    }["BirkBostonTermsShopPage.useEffect"], []);
    // Avis (mêmes fallbacks)
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonTermsShopPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonTermsShopPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonTermsShopPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonTermsShopPage.useMemo[trustReviews]"], [
        shop
    ]);
    // Reels
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonTermsShopPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonTermsShopPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonTermsShopPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonTermsShopPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonTermsShopPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonTermsShopPage.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/${shop.slug}`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{}
            }, void 0, false, {
                fileName: "[project]/TermsShopPage.tsx",
                lineNumber: 111,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 sm:px-8",
                style: {
                    paddingTop: "11vh",
                    minHeight: "85vh",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "6vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/TermsShopPage.tsx",
                        lineNumber: 129,
                        columnNumber: 17
                    }, this),
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$GeneralShopCondition$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/TermsShopPage.tsx",
                        lineNumber: 132,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "10vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/TermsShopPage.tsx",
                        lineNumber: 133,
                        columnNumber: 17
                    }, this),
                    " "
                ]
            }, void 0, true, {
                fileName: "[project]/TermsShopPage.tsx",
                lineNumber: 119,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/TermsShopPage.tsx",
                lineNumber: 136,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/TermsShopPage.tsx",
        lineNumber: 107,
        columnNumber: 9
    }, this);
}
_s(BirkBostonTermsShopPage, "6K2bWkTx++nicWTP11WduXEJxWs=");
_c = BirkBostonTermsShopPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonTermsShopPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/LegalMention.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>LegalMention
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
function LegalMention({ params, ...props }) {
    _s();
    const [messages, setMessages] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])({
        legal: {
            title: "Mentions légales"
        }
    });
    const locale = params?.locale || 'fr';
    // Si vous avez besoin de charger des messages i18n côté client
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "LegalMention.useEffect": ()=>{
            // Ici vous pourriez charger vos messages de traduction si nécessaire
            // Pour l'instant, on utilise des valeurs par défaut
            const defaultMessages = {
                legal: {
                    title: locale === 'fr' ? 'Mentions légales' : 'Legal Notice'
                }
            };
            setMessages(defaultMessages);
        }
    }["LegalMention.useEffect"], [
        locale
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "max-w-4xl mx-auto px-4 py-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "text-3xl font-bold mb-8",
                children: messages.legal?.title ?? 'Mentions légales'
            }, void 0, false, {
                fileName: "[project]/section/LegalMention.tsx",
                lineNumber: 29,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-sm mb-8 text-gray-500",
                children: locale === 'fr' ? 'Dernière mise à jour : 1er septembre 2025' : 'Last updated: September 1st, 2025'
            }, void 0, false, {
                fileName: "[project]/section/LegalMention.tsx",
                lineNumber: 30,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "prose prose-neutral max-w-none",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '1. Éditeur du site' : '1. Website Publisher'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 34,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "Le site ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "www.solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 38,
                                    columnNumber: 23
                                }, this),
                                " est édité par :",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 39,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 39,
                                    columnNumber: 21
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "MEDIA24H"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 40,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 40,
                                    columnNumber: 30
                                }, this),
                                "Nom commercial : solena-paris",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 41,
                                    columnNumber: 49
                                }, this),
                                "Raison sociale : MEDIA24H",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 42,
                                    columnNumber: 45
                                }, this),
                                "Numéro d'immatriculation : 488 199 910",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 43,
                                    columnNumber: 58
                                }, this),
                                "Siège social : 6 rue Lavoisier, 91430 Igny, France",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 44,
                                    columnNumber: 70
                                }, this),
                                "Email : ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "mailto:contact@solena-paris.com",
                                    children: "contact@solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 45,
                                    columnNumber: 28
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 45,
                                    columnNumber: 98
                                }, this),
                                "Téléphone : ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "tel:+33 1 89 71 51 92",
                                    children: "+33 1 89 71 51 92"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 46,
                                    columnNumber: 32
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 46,
                                    columnNumber: 85
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 46,
                                    columnNumber: 91
                                }, this),
                                "Directeur de la publication : Julien Lefebvre"
                            ]
                        }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "The website ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "www.solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 51,
                                    columnNumber: 27
                                }, this),
                                " is published by:",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 52,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 52,
                                    columnNumber: 21
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "MEDIA24H"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 53,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 53,
                                    columnNumber: 30
                                }, this),
                                "Trade name: solena-paris",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 54,
                                    columnNumber: 39
                                }, this),
                                "Company name: MEDIA24H",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 55,
                                    columnNumber: 37
                                }, this),
                                "Registration number: 488 199 910",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 56,
                                    columnNumber: 47
                                }, this),
                                "Headquarters: 6 rue Lavoisier, 91430 Igny, France",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 57,
                                    columnNumber: 64
                                }, this),
                                "Email: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "mailto:contact@solena-paris.com",
                                    children: "contact@solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 58,
                                    columnNumber: 22
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 58,
                                    columnNumber: 92
                                }, this),
                                "Phone: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "tel:+33 1 89 71 51 92",
                                    children: "+33 1 89 71 51 92"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 59,
                                    columnNumber: 22
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 59,
                                    columnNumber: 75
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 59,
                                    columnNumber: 81
                                }, this),
                                "Publication Director: Julien Lefebvre"
                            ]
                        }, void 0, true)
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 35,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '2. Hébergeur du site' : '2. Website Host'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 65,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: [
                            locale === 'fr' ? 'Le site est hébergé par' : 'The website is hosted by',
                            " :",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 67,
                                columnNumber: 92
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 67,
                                columnNumber: 98
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: "Vercel Inc."
                            }, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 68,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 68,
                                columnNumber: 29
                            }, this),
                            "340 S Lemon Ave #4133",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 69,
                                columnNumber: 32
                            }, this),
                            "Walnut, CA 91789, United States",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 70,
                                columnNumber: 42
                            }, this),
                            "Site web : ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                href: "https://vercel.com",
                                target: "_blank",
                                rel: "noopener noreferrer",
                                children: "vercel.com"
                            }, void 0, false, {
                                fileName: "[project]/section/LegalMention.tsx",
                                lineNumber: 71,
                                columnNumber: 27
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 66,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '3. Propriété intellectuelle' : '3. Intellectual Property'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 74,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "Le contenu du site ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "www.solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 78,
                                    columnNumber: 34
                                }, this),
                                " est protégé par le droit d'auteur, le droit des marques et le droit de la propriété intellectuelle.",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 79,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 79,
                                    columnNumber: 21
                                }, this),
                                "Toute reproduction, représentation, modification, publication, transmission, dénaturation, totale ou partielle du site ou de son contenu, par quelque procédé que ce soit, et sur quelque support que ce soit, est interdite sans autorisation préalable de MEDIA24H et constitue une contrefaçon pouvant engager la responsabilité civile et pénale de son auteur."
                            ]
                        }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "The content of the website ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: "www.solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 84,
                                    columnNumber: 42
                                }, this),
                                " is protected by copyright, trademark law, and intellectual property rights.",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 85,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 85,
                                    columnNumber: 21
                                }, this),
                                "Any reproduction, representation, modification, publication, transmission, alteration, total or partial, of the site or its content, by any process whatsoever, and on any medium whatsoever, is prohibited without prior authorization from MEDIA24H and constitutes counterfeiting that may engage the civil and criminal liability of its author."
                            ]
                        }, void 0, true)
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 75,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '4. Données personnelles' : '4. Personal Data'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 91,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                'Les données personnelles collectées sur le site sont traitées conformément à la loi "Informatique et Libertés" du 6 janvier 1978, et au Règlement Général sur la Protection des Données (RGPD - UE 2016/679).',
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 96,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 96,
                                    columnNumber: 21
                                }, this),
                                "Le responsable du traitement est MEDIA24H. Les données sont utilisées pour le traitement des commandes, la gestion de la relation client et la publication des avis. Pour plus d'informations, veuillez consulter notre ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "/privacy-policy",
                                    children: "politique de confidentialité"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 97,
                                    columnNumber: 231
                                }, this),
                                ".",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 98,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 98,
                                    columnNumber: 21
                                }, this),
                                "Toute personne peut exercer ses droits d'accès, de rectification, de suppression, d'opposition, de portabilité et de limitation en adressant un email à : ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "mailto:contact@solena-paris.com",
                                    children: "contact@solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 99,
                                    columnNumber: 169
                                }, this)
                            ]
                        }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                'Personal data collected on the site is processed in accordance with the "Data Protection Act" of January 6, 1978, and the General Data Protection Regulation (GDPR - EU 2016/679).',
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 104,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 104,
                                    columnNumber: 21
                                }, this),
                                "The data controller is MEDIA24H. The data is used for order processing, customer relationship management, and review publication. For more information, please consult our ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "/privacy-policy",
                                    children: "privacy policy"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 105,
                                    columnNumber: 186
                                }, this),
                                ".",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 106,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("br", {}, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 106,
                                    columnNumber: 21
                                }, this),
                                "Any person may exercise their rights of access, rectification, deletion, opposition, portability, and limitation by sending an email to: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "mailto:contact@solena-paris.com",
                                    children: "contact@solena-paris.com"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 107,
                                    columnNumber: 152
                                }, this)
                            ]
                        }, void 0, true)
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 92,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '5. Conditions d\'utilisation' : '5. Terms of Use'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 112,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "L'utilisation du site implique l'acceptation pleine et entière des ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "/legal/terms",
                                    children: "Conditions Générales de Vente et d'Utilisation (CGV)"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 116,
                                    columnNumber: 82
                                }, this),
                                " consultables à tout moment."
                            ]
                        }, void 0, true) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                "Use of the site implies full acceptance of the ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "/legal/terms",
                                    children: "General Terms and Conditions of Sale and Use"
                                }, void 0, false, {
                                    fileName: "[project]/section/LegalMention.tsx",
                                    lineNumber: 120,
                                    columnNumber: 62
                                }, this),
                                " available at any time."
                            ]
                        }, void 0, true)
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 113,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '6. Responsabilité' : '6. Liability'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 125,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? 'MEDIA24H décline toute responsabilité pour les dommages pouvant résulter de l\'accès ou de l\'utilisation du Site, y compris toute détérioration ou virus qui pourraient affecter votre équipement informatique.' : 'MEDIA24H disclaims all responsibility for damages that may result from accessing or using the Site, including any deterioration or viruses that could affect your computer equipment.'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 126,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        children: locale === 'fr' ? '7. Droit applicable et juridiction' : '7. Applicable Law and Jurisdiction'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 134,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: locale === 'fr' ? 'Les présentes mentions légales sont régies par le droit français. En cas de litige, et à défaut d\'accord amiable, compétence est attribuée aux juridictions compétentes françaises selon les règles de droit commun.' : 'These legal notices are governed by French law. In case of dispute, and failing an amicable agreement, jurisdiction is attributed to the competent French courts according to common law rules.'
                    }, void 0, false, {
                        fileName: "[project]/section/LegalMention.tsx",
                        lineNumber: 135,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/LegalMention.tsx",
                lineNumber: 33,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/LegalMention.tsx",
        lineNumber: 28,
        columnNumber: 5
    }, this);
}
_s(LegalMention, "ZO0pqYPxQZqycPJwyJIMlASKg7g=");
_c = LegalMention;
var _c;
__turbopack_context__.k.register(_c, "LegalMention");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/LegalMentionPage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonFaQPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$LegalMention$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/LegalMention.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
;
;
function BirkBostonFaQPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonFaQPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.6
            });
        }
    }["BirkBostonFaQPage.useEffect"], []);
    // Avis (mêmes fallbacks)
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonFaQPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonFaQPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonFaQPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonFaQPage.useMemo[trustReviews]"], [
        shop
    ]);
    // Reels
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonFaQPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonFaQPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonFaQPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonFaQPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonFaQPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonFaQPage.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/${shop.slug}`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{}
            }, void 0, false, {
                fileName: "[project]/LegalMentionPage.tsx",
                lineNumber: 112,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 sm:px-8",
                style: {
                    paddingTop: "11vh",
                    minHeight: "85vh",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start"
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$LegalMention$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                    fileName: "[project]/LegalMentionPage.tsx",
                    lineNumber: 130,
                    columnNumber: 17
                }, this)
            }, void 0, false, {
                fileName: "[project]/LegalMentionPage.tsx",
                lineNumber: 120,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/LegalMentionPage.tsx",
                lineNumber: 132,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/LegalMentionPage.tsx",
        lineNumber: 108,
        columnNumber: 9
    }, this);
}
_s(BirkBostonFaQPage, "6K2bWkTx++nicWTP11WduXEJxWs=");
_c = BirkBostonFaQPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonFaQPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/ContactSection.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ContactPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
function ContactPage() {
    _s();
    const [state, setState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])("idle");
    const [form, setForm] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])({
        name: "",
        email: "",
        message: ""
    });
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const handleChange = (e)=>{
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
        setError(null);
    };
    const handleSubmit = async (e)=>{
        e.preventDefault();
        setState("loading");
        setError(null);
        try {
            const res = await fetch("/api/contact", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(form)
            });
            const data = await res.json();
            if (data.success) {
                setState("success");
                setForm({
                    name: "",
                    email: "",
                    message: ""
                });
            } else {
                setState("error");
                setError(data.error || "Erreur d’envoi.");
            }
        } catch  {
            setState("error");
            setError("Erreur réseau ou serveur.");
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "flex flex-col items-center justify-start min-h-[85vh] pt-60 sm:pt-40 px-2 sm:px-0",
        style: {
            background: "#fff"
        },
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "text-3xl sm:text-4xl font-extrabold mb-10 text-center text-[#bfa46f] tracking-tight",
                children: "Contact & Support Client"
            }, void 0, false, {
                fileName: "[project]/section/ContactSection.tsx",
                lineNumber: 44,
                columnNumber: 3
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "w-full max-w-md mb-8 rounded-3xl border border-[#f6e9d2] bg-black/90 shadow-xl px-6 py-7 flex flex-col items-center gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-center w-14 h-14 rounded-full bg-white/10 mb-2 shadow",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Phone, {
                            className: "w-8 h-8 text-white drop-shadow"
                        }, void 0, false, {
                            fileName: "[project]/section/ContactSection.tsx",
                            lineNumber: 51,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 50,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "text-white font-bold text-lg text-center",
                        children: "Une question ou un souci avec votre commande ?"
                    }, void 0, false, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 53,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                        href: "tel:+33189715192",
                        className: "mt-1 inline-flex items-center justify-center gap-2 bg-white text-black px-5 py-3 rounded-xl font-bold shadow hover:bg-neutral-200 transition text-base",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Phone, {
                                className: "w-5 h-5 text-black"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 60,
                                columnNumber: 11
                            }, this),
                            "Appeler le support : +33 1 89 71 51 92"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 56,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "block text-white/80 text-xs text-center mt-1",
                        children: "Notre équipe s’occupe de vous 7j/7."
                    }, void 0, false, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 63,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/ContactSection.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "w-full max-w-md bg-white/90 rounded-3xl shadow border border-[#f6e9d2] flex flex-col items-center mb-16",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-center gap-2 mb-3 mt-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Mail, {
                                className: "w-6 h-6 text-[#bfa46f]"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 71,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-lg font-bold text-[#232526]",
                                children: "Formulaire de contact"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 72,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 70,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                        className: "space-y-4 w-full px-7 pb-7",
                        onSubmit: handleSubmit,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                type: "text",
                                name: "name",
                                placeholder: "Votre nom",
                                value: form.name,
                                onChange: handleChange,
                                required: true,
                                className: "w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 75,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                type: "email",
                                name: "email",
                                placeholder: "Votre email",
                                value: form.email,
                                onChange: handleChange,
                                required: true,
                                className: "w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 84,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                name: "message",
                                placeholder: "Votre message",
                                value: form.message,
                                onChange: handleChange,
                                required: true,
                                className: "w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl min-h-[100px] placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 93,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "submit",
                                className: "w-full bg-gradient-to-r from-[#d4b483] to-[#bfa46f] text-black py-3 rounded-xl font-bold transition hover:brightness-110",
                                disabled: state === "loading",
                                children: state === "loading" ? "Envoi..." : "Envoyer"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 101,
                                columnNumber: 11
                            }, this),
                            state === "success" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-green-600 font-medium text-center",
                                children: "Message envoyé, merci !"
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 109,
                                columnNumber: 13
                            }, this),
                            state === "error" && error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-red-500 font-medium text-center",
                                children: error
                            }, void 0, false, {
                                fileName: "[project]/section/ContactSection.tsx",
                                lineNumber: 112,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/ContactSection.tsx",
                        lineNumber: 74,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/ContactSection.tsx",
                lineNumber: 69,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/ContactSection.tsx",
        lineNumber: 40,
        columnNumber: 5
    }, this);
}
_s(ContactPage, "cACzB28SKZz3bR7TFPY31BHcFjE=");
_c = ContactPage;
var _c;
__turbopack_context__.k.register(_c, "ContactPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/ContactPageSolena.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonProductPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ContactSection$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/ContactSection.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
// components/templates/BirkBoston/ProductPage.tsx
'use client';
;
;
;
;
;
;
function BirkBostonProductPage({ themeConfig, shop, locale, children }) {
    _s();
    const ref = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const colors = themeConfig?.colors ?? __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"];
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            if (ref.current) gsap.fromTo(ref.current, {
                opacity: 0
            }, {
                opacity: 1,
                duration: 0.6
            });
        }
    }["BirkBostonProductPage.useEffect"], []);
    // Avis (mêmes fallbacks)
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonProductPage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonProductPage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonProductPage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonProductPage.useMemo[trustReviews]"], [
        shop
    ]);
    // Reels
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonProductPage.useEffect": ()=>{
            const mine = document.getElementById('product-video-reels-new');
            if (!mine) return;
            const TARGET = 'la paire tendance de la saison';
            const sameTitleSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.sameTitleSections": (s)=>{
                    const h = s.querySelector('h1,h2,h3,h4');
                    return h && (h.textContent || '').trim().toLowerCase() === TARGET;
                }
            }["BirkBostonProductPage.useEffect.sameTitleSections"]);
            if (sameTitleSections.length > 1) {
                const first = sameTitleSections[0];
                if (first !== mine) {
                    first.style.display = 'none';
                    first.setAttribute('data-hidden-by', 'product-video-reels-new');
                    return;
                }
            }
            const videoSections = Array.from(document.querySelectorAll('section')).filter({
                "BirkBostonProductPage.useEffect.videoSections": (s)=>s !== mine && s.querySelector('video')
            }["BirkBostonProductPage.useEffect.videoSections"]);
            if (videoSections.length > 0) {
                const first = videoSections[0];
                first.style.display = 'none';
                first.setAttribute('data-hidden-by', 'product-video-reels-new');
            }
        }
    }["BirkBostonProductPage.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: "min-h-screen bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/${shop.slug}`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{}
            }, void 0, false, {
                fileName: "[project]/ContactPageSolena.tsx",
                lineNumber: 111,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                className: "max-w-3xl mx-auto px-4 sm:px-8",
                style: {
                    paddingTop: "11vh",
                    minHeight: "85vh",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-start"
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "6vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/ContactPageSolena.tsx",
                        lineNumber: 129,
                        columnNumber: 17
                    }, this),
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ContactSection$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/ContactPageSolena.tsx",
                        lineNumber: 131,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        style: {
                            minHeight: "10vh"
                        }
                    }, void 0, false, {
                        fileName: "[project]/ContactPageSolena.tsx",
                        lineNumber: 133,
                        columnNumber: 17
                    }, this),
                    " "
                ]
            }, void 0, true, {
                fileName: "[project]/ContactPageSolena.tsx",
                lineNumber: 119,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                fileName: "[project]/ContactPageSolena.tsx",
                lineNumber: 136,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/ContactPageSolena.tsx",
        lineNumber: 107,
        columnNumber: 9
    }, this);
}
_s(BirkBostonProductPage, "6K2bWkTx++nicWTP11WduXEJxWs=");
_c = BirkBostonProductPage;
;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonProductPage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/ReviewsSection.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonReviews
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module '@/components/ui/carousel'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
//components/templates/BirkBoston/ReviewsSection.tsx
'use client';
;
;
function BirkBostonReviews({ reviews }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "py-10 sm:py-14 bg-gray-50",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                    className: "text-center text-xl sm:text-2xl lg:text-3xl mb-6 sm:mb-8",
                    children: "+ de 2 500 avis"
                }, void 0, false, {
                    fileName: "[project]/ReviewsSection.tsx",
                    lineNumber: 10,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Carousel, {
                    children: reviews.map((r)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "p-3 sm:p-4 bg-white rounded-xl shadow-sm",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: r.image,
                                    alt: r.author,
                                    className: "w-full h-44 sm:h-48 object-cover rounded-lg"
                                }, void 0, false, {
                                    fileName: "[project]/ReviewsSection.tsx",
                                    lineNumber: 17,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-3 sm:mt-4 text-sm sm:text-base",
                                    children: r.text
                                }, void 0, false, {
                                    fileName: "[project]/ReviewsSection.tsx",
                                    lineNumber: 22,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mt-2 text-xs sm:text-sm text-gray-500",
                                    children: r.author
                                }, void 0, false, {
                                    fileName: "[project]/ReviewsSection.tsx",
                                    lineNumber: 23,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, r.id, true, {
                            fileName: "[project]/ReviewsSection.tsx",
                            lineNumber: 16,
                            columnNumber: 13
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/ReviewsSection.tsx",
                    lineNumber: 14,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/ReviewsSection.tsx",
            lineNumber: 9,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/ReviewsSection.tsx",
        lineNumber: 8,
        columnNumber: 5
    }, this);
}
_c = BirkBostonReviews;
var _c;
__turbopack_context__.k.register(_c, "BirkBostonReviews");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/index.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonTemplateSwitcher,
    "default_colors",
    ()=>default_colors,
    "default_components",
    ()=>default_components
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Homepage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/Homepage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$ProductPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/ProductPage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$ShippingTracker$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/ShippingTracker.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$BillingPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/BillingPage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$FaQPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/FaQPage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$TermsShopPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/TermsShopPage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$LegalMentionPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/LegalMentionPage.tsx [client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$ContactPageSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/ContactPageSolena.tsx [client] (ecmascript) <locals>"); // <-- import ContactFormSolena
var __TURBOPACK__imported__module__$5b$project$5d2f$ReviewsSection$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/ReviewsSection.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
;
;
;
;
;
function isProductView(s) {
    if (!s) return false;
    return /(^|[?#&/])(?:product|product-page)(?:$|[=&/#?])/i.test(s) || /product/i.test(s);
}
function BirkBostonTemplateSwitcher(props) {
    _s();
    const sp = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useSearchParams"])();
    const view = sp?.get("view") || "";
    const isClient = ("TURBOPACK compile-time value", "object") !== "undefined";
    const [hash, setHash] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(("TURBOPACK compile-time truthy", 1) ? window.location.hash : "TURBOPACK unreachable");
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonTemplateSwitcher.useEffect": ()=>{
            const read = {
                "BirkBostonTemplateSwitcher.useEffect.read": ()=>setHash(window.location.hash || "")
            }["BirkBostonTemplateSwitcher.useEffect.read"];
            window.addEventListener("hashchange", read);
            return ({
                "BirkBostonTemplateSwitcher.useEffect": ()=>window.removeEventListener("hashchange", read)
            })["BirkBostonTemplateSwitcher.useEffect"];
        }
    }["BirkBostonTemplateSwitcher.useEffect"], []);
    const wantsProduct = isProductView(view) || isProductView(hash);
    const wantsShipping = /shipping/i.test(view) || /shipping/i.test(hash);
    const wantsBilling = /billing/i.test(view) || /billing/i.test(hash);
    const wantsFaq = /faq/i.test(view) || /faq/i.test(hash);
    const wantsTerms = /terms|terms-shop/i.test(view) || /terms|terms-shop/i.test(hash);
    const wantsLegal = /legal|legal-mention/i.test(view) || /legal|legal-mention/i.test(hash);
    const wantsContact = /contact|contact-form/i.test(view) || /contact|contact-form/i.test(hash); // <-- détection ContactFormSolena
    const key = hash + view;
    if (wantsProduct) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$ProductPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 43,
            columnNumber: 28
        },
        __self: this
    });
    if (wantsShipping) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$ShippingTracker$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 44,
            columnNumber: 29
        },
        __self: this
    });
    if (wantsBilling) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$BillingPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 45,
            columnNumber: 28
        },
        __self: this
    });
    if (wantsFaq) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$FaQPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 46,
            columnNumber: 24
        },
        __self: this
    });
    if (wantsTerms) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$TermsShopPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 47,
            columnNumber: 26
        },
        __self: this
    });
    if (wantsLegal) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$LegalMentionPage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 48,
            columnNumber: 26
        },
        __self: this
    });
    if (wantsContact) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$ContactPageSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 49,
            columnNumber: 28
        },
        __self: this
    }); // <-- retourner ContactFormSolena
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createElement"])(__TURBOPACK__imported__module__$5b$project$5d2f$Homepage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props,
        key: key,
        __source: {
            fileName: "[project]/index.tsx",
            lineNumber: 51,
            columnNumber: 10
        },
        __self: this
    });
}
_s(BirkBostonTemplateSwitcher, "zCPTGw3Pg1QyOkVGSc3vQ5u21zs=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useSearchParams"]
    ];
});
_c = BirkBostonTemplateSwitcher;
;
;
;
;
;
;
;
;
;
const default_colors = {
    primary: "#f9f9f9",
    secondary: "#333333"
};
const default_components = [
    "homepage",
    "productPage",
    "reviews",
    "shippingTracker",
    "billingPage",
    "faQPage",
    "termsShopPage",
    "legalMentionPage",
    "ContactPageSolena"
];
var _c;
__turbopack_context__.k.register(_c, "BirkBostonTemplateSwitcher");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/PrincipalMarques.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>PrincipalMarques
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module 'gsap/ScrollTrigger'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
;
var _s = __turbopack_context__.k.signature();
;
;
;
gsap.registerPlugin(ScrollTrigger);
function PrincipalMarques() {
    _s();
    const sectionRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "PrincipalMarques.useEffect": ()=>{
            const section = sectionRef.current;
            if (section) {
                const items = section.querySelectorAll(".brand-item");
                gsap.fromTo(items, {
                    opacity: 0,
                    y: 50
                }, {
                    opacity: 1,
                    y: 0,
                    stagger: 0.2,
                    scrollTrigger: {
                        trigger: section,
                        start: "top 80%",
                        end: "bottom 20%",
                        toggleActions: "play none none reverse"
                    }
                });
            }
        }
    }["PrincipalMarques.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        ref: sectionRef,
        className: "w-full py-10 bg-white",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "max-w-7xl mx-auto px-4",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "text-2xl md:text-4xl font-bold text-center mb-8",
                    children: "Marques principales"
                }, void 0, false, {
                    fileName: "[project]/section/PrincipalMarques.tsx",
                    lineNumber: 37,
                    columnNumber: 17
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-smooth",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "brand-item flex-shrink-0 w-60 snap-start text-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "//codeparisien.com/cdn/shop/collections/Frame_279.png?v=1751324993&width=300",
                                    alt: "Lacoste",
                                    className: "w-full mx-auto object-contain"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 44,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-2 font-bold text-2xl",
                                    children: "Lacoste"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 49,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/PrincipalMarques.tsx",
                            lineNumber: 43,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "brand-item flex-shrink-0 w-60 snap-start text-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "//codeparisien.com/cdn/shop/collections/Frame_281.png?v=1751324987&width=300",
                                    alt: "Hugo Boss",
                                    className: "w-full mx-auto object-contain"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 53,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-2 font-bold text-2xl",
                                    children: "Hugo Boss"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 58,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/PrincipalMarques.tsx",
                            lineNumber: 52,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "brand-item flex-shrink-0 w-60 snap-start text-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "//codeparisien.com/cdn/shop/collections/Frame_280.png?v=1751324969&width=300",
                                    alt: "Ralph Lauren",
                                    className: "w-full mx-auto object-contain"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 62,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-2 font-bold text-2xl",
                                    children: "Ralph Lauren"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 67,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/PrincipalMarques.tsx",
                            lineNumber: 61,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "brand-item flex-shrink-0 w-60 snap-start text-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: "//codeparisien.com/cdn/shop/collections/Frame_282.png?v=1751324982&width=300",
                                    alt: "The North Face",
                                    className: "w-full mx-auto object-contain"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 71,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-2 font-bold text-2xl",
                                    children: "The North Face"
                                }, void 0, false, {
                                    fileName: "[project]/section/PrincipalMarques.tsx",
                                    lineNumber: 76,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/PrincipalMarques.tsx",
                            lineNumber: 70,
                            columnNumber: 21
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/section/PrincipalMarques.tsx",
                    lineNumber: 41,
                    columnNumber: 17
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/section/PrincipalMarques.tsx",
            lineNumber: 36,
            columnNumber: 13
        }, this)
    }, void 0, false, {
        fileName: "[project]/section/PrincipalMarques.tsx",
        lineNumber: 35,
        columnNumber: 9
    }, this);
}
_s(PrincipalMarques, "O9MYfDkQexHh+zrn37J6HLSAdf8=");
_c = PrincipalMarques;
var _c;
__turbopack_context__.k.register(_c, "PrincipalMarques");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/TestimonualsStats.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>TestimonialsStats
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module 'gsap/ScrollTrigger'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
gsap.registerPlugin(ScrollTrigger);
const stats = [
    {
        value: 94,
        suffix: "%",
        description: "Clients affirment que la qualité dépasse leurs attentes."
    },
    {
        value: 91,
        suffix: "%",
        description: "Disent qu’ils recommanderaient Soléna paris à un ami."
    },
    {
        value: 89,
        suffix: "%",
        description: "Sont satisfaits du rapport qualité/prix."
    }
];
// Dimensions du cercle
const RADIUS = 40;
const STROKE = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
function TestimonialsStats() {
    _s();
    const [counts, setCounts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(stats.map({
        "TestimonialsStats.useState": ()=>0
    }["TestimonialsStats.useState"]));
    const circlesRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])([]);
    const countersRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])([]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "TestimonialsStats.useEffect": ()=>{
            stats.forEach({
                "TestimonialsStats.useEffect": (stat, idx)=>{
                    const circle = circlesRef.current[idx];
                    const counter = countersRef.current[idx];
                    if (!circle || !counter) return;
                    // reset avant animation
                    gsap.set(circle, {
                        strokeDasharray: CIRCUMFERENCE,
                        strokeDashoffset: CIRCUMFERENCE
                    });
                    gsap.set(counter, {
                        innerText: 0
                    });
                    gsap.to(circle, {
                        strokeDashoffset: CIRCUMFERENCE - stat.value / 100 * CIRCUMFERENCE,
                        duration: 2,
                        ease: "power2.out",
                        scrollTrigger: {
                            trigger: circle,
                            start: "top 80%"
                        }
                    });
                    gsap.to(counter, {
                        innerText: stat.value,
                        duration: 2,
                        ease: "power2.out",
                        snap: {
                            innerText: 1
                        },
                        scrollTrigger: {
                            trigger: counter,
                            start: "top 80%"
                        },
                        onUpdate: {
                            "TestimonialsStats.useEffect": function() {
                                setCounts({
                                    "TestimonialsStats.useEffect": (prev)=>prev.map({
                                            "TestimonialsStats.useEffect": (val, i)=>i === idx ? Math.round(this.targets()[0].innerText) : val
                                        }["TestimonialsStats.useEffect"])
                                }["TestimonialsStats.useEffect"]);
                            }
                        }["TestimonialsStats.useEffect"]
                    });
                }
            }["TestimonialsStats.useEffect"]);
        }
    }["TestimonialsStats.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "py-12 bg-gray-50 p-5 md:px-20 grid md:grid-cols-2 gap-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-col justify-center md:p-10 space-y-5 items-center text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "text-2xl md:text-5xl font-bold",
                        children: "Résultats"
                    }, void 0, false, {
                        fileName: "[project]/section/TestimonualsStats.tsx",
                        lineNumber: 73,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        children: "Découvrez comment nos clients vivent l'expérience Soléna Paris au quotidien."
                    }, void 0, false, {
                        fileName: "[project]/section/TestimonualsStats.tsx",
                        lineNumber: 74,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/TestimonualsStats.tsx",
                lineNumber: 72,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "max-w-4xl mx-auto text-center px-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-xl md:text-2xl font-bold mb-6",
                        children: "Ils en parlent mieux que nous"
                    }, void 0, false, {
                        fileName: "[project]/section/TestimonualsStats.tsx",
                        lineNumber: 79,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-col gap-3",
                        children: stats.map((stat, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-3 bg-white rounded-lg shadow p-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "w-1/3 relative md:w-24 md:h-24",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                                className: "transform -rotate-90",
                                                width: "100%",
                                                height: "100%",
                                                viewBox: "0 0 100 100",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                                        cx: "50",
                                                        cy: "50",
                                                        r: RADIUS,
                                                        stroke: "#e5e7eb",
                                                        strokeWidth: STROKE,
                                                        fill: "transparent"
                                                    }, void 0, false, {
                                                        fileName: "[project]/section/TestimonualsStats.tsx",
                                                        lineNumber: 95,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                                        ref: (el)=>{
                                                            circlesRef.current[idx] = el;
                                                        },
                                                        cx: "50",
                                                        cy: "50",
                                                        r: RADIUS,
                                                        stroke: "black",
                                                        strokeWidth: STROKE,
                                                        fill: "transparent",
                                                        strokeLinecap: "round"
                                                    }, void 0, false, {
                                                        fileName: "[project]/section/TestimonualsStats.tsx",
                                                        lineNumber: 104,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/section/TestimonualsStats.tsx",
                                                lineNumber: 88,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                ref: (el)=>{
                                                    countersRef.current[idx] = el;
                                                },
                                                className: "absolute inset-0 flex items-center justify-center text-sm md:text-lg font-bold",
                                                children: [
                                                    counts[idx],
                                                    stat.suffix
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/section/TestimonualsStats.tsx",
                                                lineNumber: 118,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/section/TestimonualsStats.tsx",
                                        lineNumber: 87,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-gray-700 text-left text-sm md:text-base w-2/3",
                                        children: stat.description
                                    }, void 0, false, {
                                        fileName: "[project]/section/TestimonualsStats.tsx",
                                        lineNumber: 130,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, idx, true, {
                                fileName: "[project]/section/TestimonualsStats.tsx",
                                lineNumber: 82,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/section/TestimonualsStats.tsx",
                        lineNumber: 80,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/TestimonualsStats.tsx",
                lineNumber: 78,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/TestimonualsStats.tsx",
        lineNumber: 70,
        columnNumber: 5
    }, this);
}
_s(TestimonialsStats, "CukTJKCGKcdz/p97QFGWOZCvaJY=");
_c = TestimonialsStats;
var _c;
__turbopack_context__.k.register(_c, "TestimonialsStats");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/DeliveryGaranted.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>DeliveryAndGuarantees
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
"use client";
;
;
function DeliveryAndGuarantees() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "bg-white",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center py-16 px-6",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex justify-center",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                            src: "/images/ChatGPT Image 26 août 2025, 06_59_51.png",
                            alt: "Livraison partout en Europe",
                            className: "rounded-xl size-full  object-cover"
                        }, void 0, false, {
                            fileName: "[project]/section/DeliveryGaranted.tsx",
                            lineNumber: 13,
                            columnNumber: 21
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/section/DeliveryGaranted.tsx",
                        lineNumber: 12,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-6 md:p-10",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-2xl md:text-4xl font-bold leading-tight",
                                children: "Votre style livré partout en Europe"
                            }, void 0, false, {
                                fileName: "[project]/section/DeliveryGaranted.tsx",
                                lineNumber: 22,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-gray-600 text-lg",
                                children: "Profitez d’une livraison rapide et fiable, où que vous soyez en Europe. Nos équipes veillent à ce que vos commandes arrivent dans les délais avec le plus grand soin."
                            }, void 0, false, {
                                fileName: "[project]/section/DeliveryGaranted.tsx",
                                lineNumber: 25,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/section/DeliveryGaranted.tsx",
                        lineNumber: 21,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/DeliveryGaranted.tsx",
                lineNumber: 9,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "bg-gray-50 py-12",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "max-w-6xl mx-auto grid sm:grid-cols-2 md:grid-cols-4 gap-8 px-6 text-center",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex flex-col items-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Truck, {
                                    className: "w-10 h-10 text-black"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 43,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "mt-4 font-semibold text-lg",
                                    children: "Livraison rapide"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 44,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-gray-600 text-sm",
                                    children: "Expédition partout en Europe sous 2 à 5 jours ouvrés."
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 45,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/DeliveryGaranted.tsx",
                            lineNumber: 42,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex flex-col items-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(ShieldCheck, {
                                    className: "w-10 h-10 text-black"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 52,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "mt-4 font-semibold text-lg",
                                    children: "Qualité garantie"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 53,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-gray-600 text-sm",
                                    children: "Produits authentiques et contrôlés avec soin."
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 54,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/DeliveryGaranted.tsx",
                            lineNumber: 51,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex flex-col items-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(RotateCcw, {
                                    className: "w-10 h-10 text-black"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 61,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "mt-4 font-semibold text-lg",
                                    children: "Retours faciles"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 62,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-gray-600 text-sm",
                                    children: "Retour gratuit sous 14 jours après réception."
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 63,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/DeliveryGaranted.tsx",
                            lineNumber: 60,
                            columnNumber: 21
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex flex-col items-center",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Lock, {
                                    className: "w-10 h-10 text-black"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 70,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "mt-4 font-semibold text-lg",
                                    children: "Paiement sécurisé"
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 71,
                                    columnNumber: 25
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-gray-600 text-sm",
                                    children: "Transactions protégées par cryptage SSL."
                                }, void 0, false, {
                                    fileName: "[project]/section/DeliveryGaranted.tsx",
                                    lineNumber: 72,
                                    columnNumber: 25
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/section/DeliveryGaranted.tsx",
                            lineNumber: 69,
                            columnNumber: 21
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/section/DeliveryGaranted.tsx",
                    lineNumber: 40,
                    columnNumber: 17
                }, this)
            }, void 0, false, {
                fileName: "[project]/section/DeliveryGaranted.tsx",
                lineNumber: 39,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/DeliveryGaranted.tsx",
        lineNumber: 7,
        columnNumber: 9
    }, this);
}
_c = DeliveryAndGuarantees;
var _c;
__turbopack_context__.k.register(_c, "DeliveryAndGuarantees");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/Protal.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Portal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$dom$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react-dom/index.js [client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
"use client";
;
;
function Portal({ children }) {
    _s();
    const [mounted, setMounted] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [container, setContainer] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Portal.useEffect": ()=>{
            let el = document.getElementById("portal-root");
            if (!el) {
                el = document.createElement("div");
                el.id = "portal-root";
                document.body.appendChild(el);
            }
            setContainer(el);
            setMounted(true);
        }
    }["Portal.useEffect"], []);
    if (!mounted || !container) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2d$dom$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["createPortal"])(children, container);
}
_s(Portal, "ovMBxlL8ybEivc7fXlYUQz5ZHHU=");
_c = Portal;
var _c;
__turbopack_context__.k.register(_c, "Portal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/ModalProduct.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ProductModal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module 'framer-motion'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Protal$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/Protal.tsx [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
function ProductModal({ open, onClose, title, children }) {
    _s();
    // 👉 Fermer automatiquement si le CartDrawer s'ouvre
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ProductModal.useEffect": ()=>{
            const handleCartOpen = {
                "ProductModal.useEffect.handleCartOpen": ()=>{
                    if (open) onClose();
                }
            }["ProductModal.useEffect.handleCartOpen"];
            window.addEventListener("cart:open", handleCartOpen);
            return ({
                "ProductModal.useEffect": ()=>window.removeEventListener("cart:open", handleCartOpen)
            })["ProductModal.useEffect"];
        }
    }["ProductModal.useEffect"], [
        open,
        onClose
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Protal$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AnimatePresence, {
            children: open && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                className: "fixed inset-0 z-[2000] flex items-end md:items-center justify-center bg-black/10",
                initial: {
                    opacity: 0
                },
                animate: {
                    opacity: 1
                },
                exit: {
                    opacity: 0
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                    className: "relative bg-white rounded-t-2xl md:rounded-xl shadow-xl w-[100%] md:w-[80%] overflow-y-scroll h-[80%] md:mx-4 p-2 md:p-6",
                    initial: {
                        scale: 0.95,
                        opacity: 0,
                        y: 20
                    },
                    animate: {
                        scale: 1,
                        opacity: 1,
                        y: 0
                    },
                    exit: {
                        scale: 0.95,
                        opacity: 0,
                        y: 20
                    },
                    transition: {
                        duration: 0.25,
                        ease: "easeOut"
                    },
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            onClick: onClose,
                            className: "absolute top-3 right-3 text-gray-500 hover:text-black",
                            "aria-label": "Fermer",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(X, {
                                className: "h-5 w-5"
                            }, void 0, false, {
                                fileName: "[project]/section/ModalProduct.tsx",
                                lineNumber: 49,
                                columnNumber: 33
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/section/ModalProduct.tsx",
                            lineNumber: 44,
                            columnNumber: 29
                        }, this),
                        title && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            className: "text-lg font-semibold mb-4 pr-6",
                            children: title
                        }, void 0, false, {
                            fileName: "[project]/section/ModalProduct.tsx",
                            lineNumber: 53,
                            columnNumber: 33
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: children
                        }, void 0, false, {
                            fileName: "[project]/section/ModalProduct.tsx",
                            lineNumber: 56,
                            columnNumber: 29
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/section/ModalProduct.tsx",
                    lineNumber: 36,
                    columnNumber: 25
                }, this)
            }, void 0, false, {
                fileName: "[project]/section/ModalProduct.tsx",
                lineNumber: 29,
                columnNumber: 21
            }, this)
        }, void 0, false, {
            fileName: "[project]/section/ModalProduct.tsx",
            lineNumber: 27,
            columnNumber: 13
        }, this)
    }, void 0, false, {
        fileName: "[project]/section/ModalProduct.tsx",
        lineNumber: 26,
        columnNumber: 9
    }, this);
}
_s(ProductModal, "OD7bBpZva5O2jO+Puf00hKivP7c=");
_c = ProductModal;
var _c;
__turbopack_context__.k.register(_c, "ProductModal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/utils/openCart.ts [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "openCart",
    ()=>openCart
]);
function openCart() {
    if ("TURBOPACK compile-time truthy", 1) {
        window.dispatchEvent(new CustomEvent("cart:open"));
        window.dispatchEvent(new CustomEvent("cart:toggle", {
            detail: true
        }));
    }
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/section/ProduitQuickViewProduct.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ProductQuickViewShowcase
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
function ProductQuickViewShowcase({ product }) {
    _s();
    // Normalisation des images → variants
    const { variants, safeMain } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "ProductQuickViewShowcase.useMemo": ()=>{
            const rawImages = Array.isArray(product?.images) ? product.images : typeof product?.images === "string" ? ({
                "ProductQuickViewShowcase.useMemo": ()=>{
                    try {
                        return JSON.parse(product.images);
                    } catch  {
                        return [];
                    }
                }
            })["ProductQuickViewShowcase.useMemo"]() : [];
            const rawColors = Array.isArray(product?.colors) ? product.colors : typeof product?.colors === "string" ? ({
                "ProductQuickViewShowcase.useMemo": ()=>{
                    try {
                        return JSON.parse(product.colors);
                    } catch  {
                        return [];
                    }
                }
            })["ProductQuickViewShowcase.useMemo"]() : [];
            let variants = [];
            if (rawImages.length && typeof rawImages[0] === "object" && rawImages[0] !== null) {
                variants = rawImages.map({
                    "ProductQuickViewShowcase.useMemo": (it, idx)=>({
                            id: String(it?.id ?? `var-${idx}`),
                            label: it?.label ?? rawColors[idx]?.id ?? `Variante ${idx + 1}`,
                            url: typeof it?.url === "string" ? it.url : "",
                            swatch: typeof it?.swatch === "string" ? it.swatch : rawColors[idx]?.swatch ?? null,
                            isDefault: Boolean(it?.isDefault) || idx === 0,
                            stock: typeof it?.stock === "number" ? it.stock : null,
                            pairIndex: typeof it?.pairIndex === "number" ? it.pairIndex : idx
                        })
                }["ProductQuickViewShowcase.useMemo"]).filter({
                    "ProductQuickViewShowcase.useMemo": (v)=>!!v.url
                }["ProductQuickViewShowcase.useMemo"]);
            } else if (rawImages.length && typeof rawImages[0] === "string") {
                variants = rawImages.map({
                    "ProductQuickViewShowcase.useMemo": (url, idx)=>({
                            id: `var-${idx}`,
                            label: rawColors[idx]?.id ?? `Variante ${idx + 1}`,
                            url,
                            swatch: rawColors[idx]?.swatch ?? null,
                            isDefault: idx === 0,
                            stock: null,
                            pairIndex: idx
                        })
                }["ProductQuickViewShowcase.useMemo"]);
            }
            const safeMain = typeof product?.image_url === "string" && product.image_url || variants.find({
                "ProductQuickViewShowcase.useMemo": (v)=>v.isDefault
            }["ProductQuickViewShowcase.useMemo"])?.url || variants[0]?.url || "/images/boston-mauve.png";
            return {
                variants,
                safeMain
            };
        }
    }["ProductQuickViewShowcase.useMemo"], [
        product
    ]);
    // Remplacer ProductShowcase par un placeholder pour éviter l'erreur de build
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "p-4 border border-dashed border-gray-400 text-gray-500 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: "ProductShowcase manquant"
            }, void 0, false, {
                fileName: "[project]/section/ProduitQuickViewProduct.tsx",
                lineNumber: 62,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    "Nom du produit : ",
                    product?.name ?? ""
                ]
            }, void 0, true, {
                fileName: "[project]/section/ProduitQuickViewProduct.tsx",
                lineNumber: 63,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    "Image principale : ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                        src: safeMain,
                        alt: "Produit",
                        style: {
                            maxWidth: 200
                        }
                    }, void 0, false, {
                        fileName: "[project]/section/ProduitQuickViewProduct.tsx",
                        lineNumber: 64,
                        columnNumber: 31
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/section/ProduitQuickViewProduct.tsx",
                lineNumber: 64,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/section/ProduitQuickViewProduct.tsx",
        lineNumber: 61,
        columnNumber: 5
    }, this);
}
_s(ProductQuickViewShowcase, "nCOQtRtj5Xu03muaCY8hMVhnRks=");
_c = ProductQuickViewShowcase;
var _c;
__turbopack_context__.k.register(_c, "ProductQuickViewShowcase");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[next]/internal/font/google/montserrat_2fdb3baa.module.css [client] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "className": "montserrat_2fdb3baa-module__CE6xJq__className",
  "variable": "montserrat_2fdb3baa-module__CE6xJq__variable",
});
}),
"[next]/internal/font/google/montserrat_2fdb3baa.js [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__ = __turbopack_context__.i("[next]/internal/font/google/montserrat_2fdb3baa.module.css [client] (css module)");
;
const fontData = {
    className: __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].className,
    style: {
        fontFamily: "'Montserrat', 'Montserrat Fallback'",
        fontStyle: "normal"
    }
};
if (__TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable != null) {
    fontData.variable = __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$module$2e$css__$5b$client$5d$__$28$css__module$29$__["default"].variable;
}
const __TURBOPACK__default__export__ = fontData;
}),
"[project]/Homepage.tsx [client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>BirkBostonHomepage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/index.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [client] (ecmascript)");
(()=>{
    const e = new Error("Cannot find module 'gsap'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module 'framer-motion'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
(()=>{
    const e = new Error("Cannot find module '@/components/ui/NavigationBar'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/index.tsx [client] (ecmascript) <locals>");
(()=>{
    const e = new Error("Cannot find module 'lucide-react'");
    e.code = 'MODULE_NOT_FOUND';
    throw e;
})();
var __TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/layout/GlobalFooter.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Faq$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/Faq.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PrincipalMarques$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/PrincipalMarques.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$TestimonualsStats$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/TestimonualsStats.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$DeliveryGaranted$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/DeliveryGaranted.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ModalProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/ModalProduct.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PaymentMethodsSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/PaymentMethodsSolena.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$utils$2f$openCart$2e$ts__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/utils/openCart.ts [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProduitQuickViewProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/ProduitQuickViewProduct.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProductCard$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/section/ProductCard.tsx [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[next]/internal/font/google/montserrat_2fdb3baa.js [client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
/* ========================
   Stars (étoiles réelles) 
   ======================== */ const STAR_GOLD = '#F5B301';
const STAR_EMPTY = '#E5E7EB';
function Star({ fraction = 1, size = 16, color = STAR_GOLD, emptyColor = STAR_EMPTY }) {
    const frac = Math.max(0, Math.min(1, fraction || 0));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "relative inline-block align-middle",
        style: {
            width: size,
            height: size
        },
        "aria-hidden": true,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                viewBox: "0 0 20 20",
                width: size,
                height: size,
                fill: emptyColor,
                className: "absolute inset-0",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                    d: "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                }, void 0, false, {
                    fileName: "[project]/Homepage.tsx",
                    lineNumber: 78,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/Homepage.tsx",
                lineNumber: 71,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "absolute inset-y-0 left-0 overflow-hidden",
                style: {
                    width: `${frac * 100}%`
                },
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                    viewBox: "0 0 20 20",
                    width: size,
                    height: size,
                    fill: color,
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                        d: "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l-1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 87,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/Homepage.tsx",
                    lineNumber: 86,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/Homepage.tsx",
                lineNumber: 82,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/Homepage.tsx",
        lineNumber: 65,
        columnNumber: 5
    }, this);
}
_c = Star;
function Stars({ value, size = 16, color = STAR_GOLD, emptyColor = STAR_EMPTY, gapClass = 'gap-1' }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `flex items-center ${gapClass}`,
        "aria-label": `${value}/5`,
        children: Array.from({
            length: 5
        }).map((_, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Star, {
                size: size,
                color: color,
                emptyColor: emptyColor,
                fraction: value - i
            }, i, false, {
                fileName: "[project]/Homepage.tsx",
                lineNumber: 110,
                columnNumber: 9
            }, this))
    }, void 0, false, {
        fileName: "[project]/Homepage.tsx",
        lineNumber: 108,
        columnNumber: 5
    }, this);
}
_c1 = Stars;
function BirkBostonHomepage({ themeConfig, shop, locale }) {
    _s();
    // const productsCarouselRef = useRef<HTMLDivElement>(null);
    const rootRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"])();
    // gestion de produit
    const [selectedProduct, setSelectedProduct] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(null);
    // index pour chaque carousel
    const [carouselIndexUrbain, setCarouselIndexUrbain] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const [carouselIndexDetente, setCarouselIndexDetente] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])(0);
    // refs séparés
    const railRefUrbain = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const railRefDetente = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    // effet pour Chaleur Urbaine
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonHomepage.useEffect": ()=>{
            const el = railRefUrbain.current;
            if (!el) return;
            const onScroll = {
                "BirkBostonHomepage.useEffect.onScroll": ()=>{
                    const items = Array.from(el.children);
                    if (!items.length) return;
                    const center = el.scrollLeft + el.clientWidth / 2;
                    let closestIndex = 0;
                    let closestDistance = Infinity;
                    items.forEach({
                        "BirkBostonHomepage.useEffect.onScroll": (item, i)=>{
                            const itemCenter = item.offsetLeft + item.clientWidth / 2;
                            const distance = Math.abs(center - itemCenter);
                            if (distance < closestDistance) {
                                closestDistance = distance;
                                closestIndex = i;
                            }
                        }
                    }["BirkBostonHomepage.useEffect.onScroll"]);
                    setCarouselIndexUrbain(closestIndex);
                }
            }["BirkBostonHomepage.useEffect.onScroll"];
            el.addEventListener("scroll", onScroll, {
                passive: true
            });
            return ({
                "BirkBostonHomepage.useEffect": ()=>el.removeEventListener("scroll", onScroll)
            })["BirkBostonHomepage.useEffect"];
        }
    }["BirkBostonHomepage.useEffect"], []);
    // effet pour Détente Chic
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonHomepage.useEffect": ()=>{
            const el = railRefDetente.current;
            if (!el) return;
            const onScroll = {
                "BirkBostonHomepage.useEffect.onScroll": ()=>{
                    const items = Array.from(el.children);
                    if (!items.length) return;
                    const center = el.scrollLeft + el.clientWidth / 2;
                    let closestIndex = 0;
                    let closestDistance = Infinity;
                    items.forEach({
                        "BirkBostonHomepage.useEffect.onScroll": (item, i)=>{
                            const itemCenter = item.offsetLeft + item.clientWidth / 2;
                            const distance = Math.abs(center - itemCenter);
                            if (distance < closestDistance) {
                                closestDistance = distance;
                                closestIndex = i;
                            }
                        }
                    }["BirkBostonHomepage.useEffect.onScroll"]);
                    setCarouselIndexDetente(closestIndex);
                }
            }["BirkBostonHomepage.useEffect.onScroll"];
            el.addEventListener("scroll", onScroll, {
                passive: true
            });
            return ({
                "BirkBostonHomepage.useEffect": ()=>el.removeEventListener("scroll", onScroll)
            })["BirkBostonHomepage.useEffect"];
        }
    }["BirkBostonHomepage.useEffect"], []);
    // Couleurs
    const WHITE = '#ffffff';
    const BROWN = themeConfig?.colors?.secondary ?? '#C4A484';
    const colors = {
        ...__TURBOPACK__imported__module__$5b$project$5d2f$index$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default_colors"],
        primary: WHITE,
        secondary: BROWN
    };
    const { logoUrl = '', cartItemCount = 0, navLinks = [] } = shop.settings?.navbar ?? {};
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonHomepage.useEffect": ()=>{
            if (!rootRef.current) return;
            gsap.fromTo(rootRef.current, {
                opacity: 0,
                y: 12
            }, {
                opacity: 1,
                y: 0,
                duration: 0.45,
                ease: 'power2.out'
            });
            gsap.utils.toArray('.reveal').forEach({
                "BirkBostonHomepage.useEffect": (el, i)=>{
                    gsap.fromTo(el, {
                        opacity: 0,
                        y: 16
                    }, {
                        opacity: 1,
                        y: 0,
                        duration: 0.5,
                        delay: 0.05 * i,
                        ease: 'power2.out'
                    });
                }
            }["BirkBostonHomepage.useEffect"]);
        }
    }["BirkBostonHomepage.useEffect"], []);
    const trustReviews = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "BirkBostonHomepage.useMemo[trustReviews]": ()=>{
            const src = shop?.reviews;
            if (Array.isArray(src) && src.length) {
                return src.map({
                    "BirkBostonHomepage.useMemo[trustReviews]": (r, i)=>({
                            id: r.id ?? `rev-${i}`,
                            author: r.author ?? r.name ?? 'Client',
                            text: r.text ?? r.comment ?? '',
                            rating: Number(r.rating ?? 5),
                            verified: r.verified ?? true,
                            image: r.image ?? r.photoUrl ?? '/images/women-fashion.jpg'
                        })
                }["BirkBostonHomepage.useMemo[trustReviews]"]);
            }
            return [
                {
                    id: 'r1',
                    author: 'Catherine.S',
                    verified: true,
                    rating: 5,
                    text: 'Authentiques, super bien emballées et livraison rapide. Qualité au rendez-vous, confort top !',
                    image: '/avis/boston-suede1.jpeg'
                },
                {
                    id: 'r2',
                    author: 'Charlotte.D',
                    verified: true,
                    rating: 5,
                    text: "Je n'arrivais pas à croire le rapport qualité/prix. Service client réactif. Très satisfaite !",
                    image: '/avis/boston-suede2.jpeg'
                },
                {
                    id: 'r3',
                    author: 'jenny.L',
                    verified: true,
                    rating: 5,
                    text: 'Commande sans souci, produit conforme et très confortable. Je recommande les yeux fermés !',
                    image: '/avis/boston-suede3.jpeg'
                },
                {
                    id: 'r4',
                    author: 'Nadia.S',
                    verified: true,
                    rating: 4.7,
                    text: 'Découverte via pub, aucune déception : emballage soigné, qualité impeccable. Merci !',
                    image: '/avis/boston-suede4.jpeg'
                }
            ];
        }
    }["BirkBostonHomepage.useMemo[trustReviews]"], [
        shop
    ]);
    const reels = Array.isArray(shop.settings?.videoReels) ? shop.settings.videoReels.slice(0, 4) : [];
    // Grille produits (liste complète)
    const [products, setProducts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [Secondproducts, setSecondProducts] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useState"])([]);
    // Format prix EUR
    const formatEUR = (v)=>{
        const n = Number(v);
        if (!Number.isFinite(n)) return '';
        try {
            return new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: 'EUR'
            }).format(n);
        } catch  {
            return `${n.toFixed(2)} €`;
        }
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$index$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BirkBostonHomepage.useEffect": ()=>{
            let mounted = true;
            ({
                "BirkBostonHomepage.useEffect": async ()=>{
                    try {
                        const res = await fetch(`/api/products/by-shop/${shop.slug}?list=1&limit=48&is_active=1`, {
                            cache: 'no-store'
                        });
                        const data = await res.json();
                        const list = Array.isArray(data?.items) ? data.items : [];
                        if (mounted) {
                            setProducts(list);
                            setSecondProducts(list);
                        }
                    } catch  {
                        if (mounted) setProducts([]);
                    }
                }
            })["BirkBostonHomepage.useEffect"]();
            return ({
                "BirkBostonHomepage.useEffect": ()=>{
                    mounted = false;
                }
            })["BirkBostonHomepage.useEffect"];
        }
    }["BirkBostonHomepage.useEffect"], [
        shop.slug
    ]);
    // Scroll vers la vitrine produit
    const scrollToShowcase = (e)=>{
        e?.preventDefault?.();
        const el = document.getElementById('product-showcase-anchor');
        if (el) el.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
        else window.location.hash = 'product-showcase-anchor';
    };
    // Sélection produit -> MAJ URL via Next Router (+ event), puis scroll
    const selectProductAndScroll = (p, anchorId = 'product-showcase-anchor')=>{
        const slug = p?.slug || p?.id;
        if (slug && ("TURBOPACK compile-time value", "object") !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('p', String(slug));
            url.searchParams.set('view', 'product'); // si tu l'utilises pour switcher la vue
            router.replace(`${url.pathname}?${url.searchParams.toString()}${url.hash}`, {
                scroll: false
            });
            // notifier (optionnel si tu écoutes encore cet event)
            window.dispatchEvent(new CustomEvent('showcase:select', {
                detail: {
                    product: p,
                    slug
                }
            }));
        }
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
        else window.location.hash = anchorId;
    };
    const totalReviews = trustReviews.length;
    const avgRating = totalReviews ? Math.round(trustReviews.reduce((s, r)=>s + Number(r.rating || 0), 0) / totalReviews * 10) / 10 : 0;
    const distByStar = [
        5,
        4,
        3,
        2,
        1
    ].map((star)=>trustReviews.filter((r)=>Math.round(Number(r.rating || 0)) === star).length);
    const recommendPct = totalReviews ? Math.round(trustReviews.filter((r)=>Math.round(Number(r.rating || 0)) >= 4).length / totalReviews * 100) : 0;
    const UI_MIN_REVIEWS = 2500;
    const uiTotalReviews = Math.max(totalReviews, UI_MIN_REVIEWS);
    const MIN_SAMPLE_FOR_PCT = 50;
    const showRecommendPct = totalReviews >= MIN_SAMPLE_FOR_PCT;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(NavigationBar, {
                logoUrl: logoUrl,
                homeHref: `/${locale}/home`,
                links: navLinks,
                cartItemCount: cartItemCount,
                onCartClick: ()=>{
                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$utils$2f$openCart$2e$ts__$5b$client$5d$__$28$ecmascript$29$__["openCart"])();
                }
            }, void 0, false, {
                fileName: "[project]/Homepage.tsx",
                lineNumber: 344,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                ref: rootRef,
                style: {
                    backgroundColor: WHITE,
                    backgroundAttachment: 'fixed'
                },
                className: `${__TURBOPACK__imported__module__$5b$next$5d2f$internal$2f$font$2f$google$2f$montserrat_2fdb3baa$2e$js__$5b$client$5d$__$28$ecmascript$29$__["default"].variable} font-sans min-h-screen text-neutral-900 bg-white`,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal relative w-full bg-white ",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "relative",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.img, {
                                    src: "/images/hero-birk.jpeg",
                                    alt: "Boston Suede",
                                    initial: {
                                        scale: 1.1,
                                        opacity: 0
                                    },
                                    animate: {
                                        scale: 1,
                                        opacity: 1
                                    },
                                    transition: {
                                        duration: 1.2,
                                        ease: "easeOut"
                                    },
                                    className: "w-full h-[520px] sm:h-[640px] object-cover object-center"
                                }, void 0, false, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 361,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "absolute inset-0 bg-gradient-to-t from-white via-white/70 to-black/20"
                                }, void 0, false, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 369,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "absolute inset-0 flex items-end justify-center",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "w-full max-w-4xl px-4 pb-12 text-center",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.h1, {
                                                className: "text-3xl md:text-5xl font-black tracking-tight text-neutral-900",
                                                initial: {
                                                    opacity: 0
                                                },
                                                animate: {
                                                    opacity: 1
                                                },
                                                transition: {
                                                    duration: 0.8,
                                                    delay: 0.3
                                                },
                                                children: "Confort naturel au quotidien"
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 372,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.p, {
                                                className: "text-sm md:text-lg mt-4 text-neutral-700",
                                                initial: {
                                                    opacity: 0
                                                },
                                                animate: {
                                                    opacity: 1
                                                },
                                                transition: {
                                                    duration: 0.8,
                                                    delay: 0.6
                                                },
                                                children: "Des sabots pensés pour durer — style épuré, bien-être assuré."
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 380,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                                                className: "mt-8 flex items-center justify-center gap-3",
                                                initial: {
                                                    opacity: 0
                                                },
                                                animate: {
                                                    opacity: 1
                                                },
                                                transition: {
                                                    duration: 0.8,
                                                    delay: 0.9
                                                },
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                                    href: "#product-showcase-anchor",
                                                    onClick: scrollToShowcase,
                                                    className: "inline-flex items-center justify-center rounded-full px-7 py-3 font-semibold text-white shadow-lg transition hover:opacity-90",
                                                    style: {
                                                        backgroundColor: BROWN
                                                    },
                                                    children: "Découvrir maintenant"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 394,
                                                    columnNumber: 19
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 388,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Homepage.tsx",
                                        lineNumber: 371,
                                        columnNumber: 15
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 370,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Homepage.tsx",
                            lineNumber: 359,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 358,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                            className: "reveal max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 bg-white",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                                    className: "text-center max-w-2xl mx-auto mb-14",
                                    initial: {
                                        opacity: 0,
                                        y: 30
                                    },
                                    whileInView: {
                                        opacity: 1,
                                        y: 0
                                    },
                                    transition: {
                                        duration: 0.8,
                                        ease: "easeOut"
                                    },
                                    viewport: {
                                        once: true
                                    },
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: " my-2",
                                            children: "le confort notre priorité"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 419,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                            className: "text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-neutral-900",
                                            children: "Le plaisir de marcher naturellement"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 420,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: " w-full flex justify-center items-center",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                style: {
                                                    backgroundColor: BROWN
                                                },
                                                className: "h-2 rounded-full w-20"
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 424,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 423,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "mt-4 text-base sm:text-lg md:text-xl text-neutral-600",
                                            children: "Une alliance parfaite entre confort durable et style intemporel, pensée pour vous accompagner chaque jour."
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 426,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 412,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "grid grid-cols-1 md:grid-cols-2 gap-12 items-center",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                                            className: "order-2 md:order-1",
                                            initial: {
                                                opacity: 0,
                                                x: -40
                                            },
                                            whileInView: {
                                                opacity: 1,
                                                x: 0
                                            },
                                            transition: {
                                                duration: 0.9,
                                                ease: "easeOut"
                                            },
                                            viewport: {
                                                once: true
                                            },
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                    className: "text-neutral-700 leading-relaxed text-center md:text-left text-lg",
                                                    children: [
                                                        "Chez ",
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                            children: "Soléna"
                                                        }, void 0, false, {
                                                            fileName: "[project]/Homepage.tsx",
                                                            lineNumber: 441,
                                                            columnNumber: 24
                                                        }, this),
                                                        ", chaque paire est conçue pour un confort absolu, sans jamais faire de compromis sur l’élégance."
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 440,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                    className: "grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8",
                                                    children: [
                                                        "Confort anatomique longue durée",
                                                        "Idéal maison & extérieur",
                                                        "Respirant — anti-transpiration",
                                                        "Parfait pour marcher, chiller, voyager"
                                                    ].map((t)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                            className: "flex items-start gap-3",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100",
                                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Check, {
                                                                        className: "h-4 w-4",
                                                                        style: {
                                                                            color: BROWN
                                                                        }
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Homepage.tsx",
                                                                        lineNumber: 454,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Homepage.tsx",
                                                                    lineNumber: 453,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "text-base text-neutral-800",
                                                                    children: t
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Homepage.tsx",
                                                                    lineNumber: 456,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, t, true, {
                                                            fileName: "[project]/Homepage.tsx",
                                                            lineNumber: 452,
                                                            columnNumber: 21
                                                        }, this))
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 445,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 433,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(motion.div, {
                                            className: "order-1 md:order-2 flex size-full justify-center",
                                            initial: {
                                                opacity: 0,
                                                x: 40
                                            },
                                            whileInView: {
                                                opacity: 1,
                                                x: 0
                                            },
                                            transition: {
                                                duration: 0.9,
                                                ease: "easeOut"
                                            },
                                            viewport: {
                                                once: true
                                            },
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "rounded-3xl overflow-hidden border border-neutral-200 shadow-md hover:shadow-xl transition duration-500",
                                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                                    src: "/images/plaisir-birk.jpeg",
                                                    alt: "Birk Boston",
                                                    className: "w-full h-[400px] sm:h-[480px] md:h-[520px] object-cover hover:scale-[1.05] transition-transform duration-700"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 471,
                                                    columnNumber: 19
                                                }, this)
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 469,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 462,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 432,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Homepage.tsx",
                            lineNumber: 411,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 410,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-16",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-2xl sm:text-4xl font-black text-center text-neutral-900",
                                children: "Chaleur Urbaine"
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 486,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-10",
                                children: products.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "text-center text-neutral-500 py-12",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loading-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 493,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loading-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 494,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loading-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 495,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 492,
                                    columnNumber: 15
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "relative",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            ref: railRefUrbain,
                                            id: "products-carousel-urbain",
                                            className: "carousel w-full gap-4 overflow-y-hidden scroll-smooth",
                                            children: products.map((p, i)=>{
                                                const slug = p?.slug || p?.id || `p-${i}`;
                                                const img = typeof p?.image_url === "string" && p.image_url || Array.isArray(p?.images) && (p.images[0]?.url || p.images[0]) || "/images/boston-mauve.png";
                                                // const title = p?.name || "Produit";
                                                // const price = Number(p?.price ?? 0);
                                                // const avis = p?.reviewscount
                                                // const old_price = p?.old_price
                                                // const review_count = p?.review_count
                                                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProductCard$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                    index: i,
                                                    product: p,
                                                    colorPrimary: BROWN,
                                                    onSelect: selectProductAndScroll,
                                                    onQuickView: setSelectedProduct
                                                }, p.slug || p.id || `p-${i}`, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 519,
                                                    columnNumber: 23
                                                }, this);
                                            })
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 500,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "flex justify-center gap-2 mt-4",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    onClick: ()=>{
                                                        const el = document.getElementById("products-carousel-urbain");
                                                        if (el) el.scrollBy({
                                                            left: -el.clientWidth,
                                                            behavior: "smooth"
                                                        });
                                                    },
                                                    className: "btn btn-circle btn-ghost  left-2 top-1/2 -translate-y-1/2 z-10",
                                                    children: "❮"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 537,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    onClick: ()=>{
                                                        const el = document.getElementById("products-carousel-urbain");
                                                        if (el) el.scrollBy({
                                                            left: el.clientWidth,
                                                            behavior: "smooth"
                                                        });
                                                    },
                                                    className: "btn btn-circle btn-ghost  right-2 top-1/2 -translate-y-1/2 z-10",
                                                    children: "❯"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 547,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 534,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 498,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 490,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 485,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ModalProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                        open: !!selectedProduct,
                        onClose: ()=>setSelectedProduct(null),
                        title: selectedProduct?.name || 'Produit',
                        children: [
                            selectedProduct && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProduitQuickViewProduct$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                product: selectedProduct
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 569,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "pt-6",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                    href: "#product-showcase-anchor",
                                    className: "text-indigo-600 flex items-center justify-center gap-1 font-medium",
                                    onClick: (e)=>{
                                        e.preventDefault();
                                        selectProductAndScroll(selectedProduct); // 👈 on utilise ton helper
                                    },
                                    children: [
                                        "Afficher tous les détails ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(ArrowRight, {
                                            size: 18
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 582,
                                            columnNumber: 41
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 574,
                                    columnNumber: 13
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 573,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 563,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-12 sm:py-16 bg-white",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: " text-2xl font-black text-center md:text-4xl ",
                                children: "Détente Chic"
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 592,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-10",
                                children: products.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "text-center text-neutral-500 py-12",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loading-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 596,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loaFding-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 597,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "loading loading-spinner loading-lg"
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 598,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 595,
                                    columnNumber: 15
                                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "relative",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            ref: railRefDetente,
                                            id: "products-carousel-detente",
                                            className: "carousel w-full gap-4 overflow-y-hidden scroll-smooth",
                                            children: [
                                                Secondproducts.sort(()=>Math.random() - 0.5).slice(0, 4).map((p, i)=>{
                                                    const slug = p?.slug || p?.id || `p-${i}`;
                                                    const img = typeof p?.image_url === "string" && p.image_url || Array.isArray(p?.images) && (p.images[0]?.url || p.images[0]) || "/images/boston-mauve.png";
                                                    const title = p?.name || "Produit";
                                                    const price = Number(p?.price ?? 0);
                                                    const old_price = p?.old_price;
                                                    const review_count = p?.review_count;
                                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$ProductCard$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {
                                                        index: i,
                                                        product: p,
                                                        colorPrimary: BROWN,
                                                        onSelect: selectProductAndScroll,
                                                        onQuickView: setSelectedProduct
                                                    }, p.slug || p.id || `p-${i}`, false, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 623,
                                                        columnNumber: 25
                                                    }, this);
                                                }),
                                                "F"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 603,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "flex justify-center gap-2 mt-4",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    onClick: ()=>{
                                                        const el = document.getElementById("products-carousel-detente");
                                                        if (el) el.scrollBy({
                                                            left: -el.clientWidth,
                                                            behavior: "smooth"
                                                        });
                                                    },
                                                    className: "btn btn-circle btn-ghost  left-2 top-1/2 -translate-y-1/2 z-10",
                                                    children: "❮"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 641,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    onClick: ()=>{
                                                        const el = document.getElementById("products-carousel-detente");
                                                        if (el) el.scrollBy({
                                                            left: el.clientWidth,
                                                            behavior: "smooth"
                                                        });
                                                    },
                                                    className: "btn btn-circle btn-ghost  right-2 top-1/2 -translate-y-1/2 z-10",
                                                    children: "❯"
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 651,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 638,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 601,
                                    columnNumber: 15
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 593,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 591,
                        columnNumber: 9
                    }, this),
                    reels.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal bg-white",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 text-center border border-dashed border-gray-400 text-gray-500",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: "VideoReels manquant"
                                }, void 0, false, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 672,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        "Nombre de vidéos : ",
                                        reels.length
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 673,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Homepage.tsx",
                            lineNumber: 671,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 670,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PrincipalMarques$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 680,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$TestimonualsStats$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 684,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$DeliveryGaranted$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 688,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal bg-white",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "text-2xl sm:text-3xl font-black text-center",
                                    children: "Avis Clients"
                                }, void 0, false, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 695,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-center text-neutral-600 mt-2",
                                    children: [
                                        "+ de ",
                                        uiTotalReviews.toLocaleString('fr-FR'),
                                        " avis vérifiés"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 696,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                                            className: "lg:col-span-4",
                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "rounded-2xl border border-neutral-100 bg-white p-6 lg:sticky lg:top-24",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "flex items-end gap-3",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                className: "text-4xl font-black leading-none",
                                                                children: [
                                                                    avgRating,
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        className: "text-base text-neutral-500",
                                                                        children: "/5"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Homepage.tsx",
                                                                        lineNumber: 707,
                                                                        columnNumber: 23
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 705,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Stars, {
                                                                value: avgRating,
                                                                size: 18,
                                                                gapClass: "gap-1"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 709,
                                                                columnNumber: 21
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 704,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                        className: "text-sm text-neutral-600 mt-1",
                                                        children: [
                                                            uiTotalReviews.toLocaleString('fr-FR'),
                                                            " avis",
                                                            showRecommendPct && ` • ${recommendPct}% recommandent`
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 711,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "mt-5 space-y-2",
                                                        children: [
                                                            5,
                                                            4,
                                                            3,
                                                            2,
                                                            1
                                                        ].map((star, idx)=>{
                                                            const count = distByStar[idx];
                                                            const pct = totalReviews ? Math.round(count / totalReviews * 100) : 0;
                                                            return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                className: "flex items-center gap-2 text-xs",
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        className: "w-10 shrink-0",
                                                                        children: [
                                                                            star,
                                                                            "★"
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/Homepage.tsx",
                                                                        lineNumber: 723,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                        className: "h-2 flex-1 rounded-full bg-neutral-100 overflow-hidden",
                                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                            className: "h-full",
                                                                            style: {
                                                                                width: `${pct}%`,
                                                                                backgroundColor: '#C4A484'
                                                                            }
                                                                        }, void 0, false, {
                                                                            fileName: "[project]/Homepage.tsx",
                                                                            lineNumber: 725,
                                                                            columnNumber: 29
                                                                        }, this)
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/Homepage.tsx",
                                                                        lineNumber: 724,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                        className: "w-12 text-right text-neutral-500",
                                                                        children: [
                                                                            pct,
                                                                            "%"
                                                                        ]
                                                                    }, void 0, true, {
                                                                        fileName: "[project]/Homepage.tsx",
                                                                        lineNumber: 727,
                                                                        columnNumber: 27
                                                                    }, this)
                                                                ]
                                                            }, star, true, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 722,
                                                                columnNumber: 25
                                                            }, this);
                                                        })
                                                    }, void 0, false, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 717,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "mt-5 hidden md:flex gap-2 overflow-x-auto",
                                                        children: trustReviews.slice(0, 8).map((r)=>// eslint-disable-next-line @next/next/no-img-element
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                                                src: r.image || '/images/women-fashion.jpg',
                                                                alt: "",
                                                                className: "h-14 w-14 rounded-lg object-cover border border-neutral-100"
                                                            }, r.id, false, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 737,
                                                                columnNumber: 23
                                                            }, this))
                                                    }, void 0, false, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 734,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                        className: "mt-5 space-y-1.5 text-sm text-neutral-700",
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                                children: "✓ Acheteurs vérifiés"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 748,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                                children: "✓ Retours gratuits 30 jours"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 749,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                                children: "✓ Expédié sous 24–48h"
                                                            }, void 0, false, {
                                                                fileName: "[project]/Homepage.tsx",
                                                                lineNumber: 750,
                                                                columnNumber: 21
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 747,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                                        href: "#product-showcase-anchor",
                                                        onClick: scrollToShowcase,
                                                        className: "mt-6 inline-flex w-full items-center justify-center rounded-full px-6 py-3 font-semibold text-white shadow transition hover:opacity-90",
                                                        style: {
                                                            backgroundColor: '#C4A484'
                                                        },
                                                        children: "Choisir des options"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 754,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 703,
                                                columnNumber: 17
                                            }, this)
                                        }, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 702,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "lg:col-span-8",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4",
                                                    children: trustReviews.map((r, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("figure", {
                                                            className: 'rounded-2xl overflow-hidden border border-neutral-100 bg-white ' + (idx === 0 ? 'md:col-span-2' : ''),
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                                                    src: r.image || '/images/women-fashion.jpg',
                                                                    alt: r.author,
                                                                    className: "h-48 w-full object-cover"
                                                                }, void 0, false, {
                                                                    fileName: "[project]/Homepage.tsx",
                                                                    lineNumber: 777,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("figcaption", {
                                                                    className: "p-4",
                                                                    children: [
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                            className: "flex items-center justify-between",
                                                                            children: [
                                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                                    className: "text-sm font-medium text-neutral-900",
                                                                                    children: r.author
                                                                                }, void 0, false, {
                                                                                    fileName: "[project]/Homepage.tsx",
                                                                                    lineNumber: 784,
                                                                                    columnNumber: 27
                                                                                }, this),
                                                                                r.verified && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                    className: "text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700",
                                                                                    children: "Acheteur vérifié"
                                                                                }, void 0, false, {
                                                                                    fileName: "[project]/Homepage.tsx",
                                                                                    lineNumber: 786,
                                                                                    columnNumber: 29
                                                                                }, this)
                                                                            ]
                                                                        }, void 0, true, {
                                                                            fileName: "[project]/Homepage.tsx",
                                                                            lineNumber: 783,
                                                                            columnNumber: 25
                                                                        }, this),
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                            className: "mt-1",
                                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Stars, {
                                                                                value: Number(r.rating || 0),
                                                                                size: 12,
                                                                                gapClass: "gap-[3px]"
                                                                            }, void 0, false, {
                                                                                fileName: "[project]/Homepage.tsx",
                                                                                lineNumber: 793,
                                                                                columnNumber: 27
                                                                            }, this)
                                                                        }, void 0, false, {
                                                                            fileName: "[project]/Homepage.tsx",
                                                                            lineNumber: 792,
                                                                            columnNumber: 25
                                                                        }, this),
                                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("details", {
                                                                            className: "mt-2 group",
                                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("summary", {
                                                                                className: "list-none cursor-pointer text-xs text-neutral-600",
                                                                                children: [
                                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                        className: "line-clamp-3 group-open:line-clamp-none",
                                                                                        children: r.text
                                                                                    }, void 0, false, {
                                                                                        fileName: "[project]/Homepage.tsx",
                                                                                        lineNumber: 798,
                                                                                        columnNumber: 29
                                                                                    }, this),
                                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                        className: "underline mt-1 inline-block group-open:hidden",
                                                                                        children: "Lire la suite"
                                                                                    }, void 0, false, {
                                                                                        fileName: "[project]/Homepage.tsx",
                                                                                        lineNumber: 799,
                                                                                        columnNumber: 29
                                                                                    }, this),
                                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                                        className: "underline mt-1 hidden group-open:inline",
                                                                                        children: "Réduire"
                                                                                    }, void 0, false, {
                                                                                        fileName: "[project]/Homepage.tsx",
                                                                                        lineNumber: 800,
                                                                                        columnNumber: 29
                                                                                    }, this)
                                                                                ]
                                                                            }, void 0, true, {
                                                                                fileName: "[project]/Homepage.tsx",
                                                                                lineNumber: 797,
                                                                                columnNumber: 27
                                                                            }, this)
                                                                        }, void 0, false, {
                                                                            fileName: "[project]/Homepage.tsx",
                                                                            lineNumber: 796,
                                                                            columnNumber: 25
                                                                        }, this)
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/Homepage.tsx",
                                                                    lineNumber: 782,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, r.id, true, {
                                                            fileName: "[project]/Homepage.tsx",
                                                            lineNumber: 769,
                                                            columnNumber: 21
                                                        }, this))
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 767,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "mt-8 flex justify-center lg:hidden",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                                        href: "#product-showcase-anchor",
                                                        onClick: scrollToShowcase,
                                                        className: "inline-flex items-center justify-center rounded-full px-7 py-3 font-semibold text-white shadow transition hover:opacity-90",
                                                        style: {
                                                            backgroundColor: '#C4A484'
                                                        },
                                                        children: "Découvrir le produit"
                                                    }, void 0, false, {
                                                        fileName: "[project]/Homepage.tsx",
                                                        lineNumber: 809,
                                                        columnNumber: 19
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/Homepage.tsx",
                                                    lineNumber: 808,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 766,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/Homepage.tsx",
                                    lineNumber: 700,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/Homepage.tsx",
                            lineNumber: 694,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 693,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$Faq$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 823,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "reveal bg-white",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-10 sm:py-14",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "rounded-3xl border border-neutral-100 p-6 sm:p-8 bg-white",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                        className: "text-xl sm:text-2xl font-black text-center",
                                        children: "Rejoignez l’univers Soléna"
                                    }, void 0, false, {
                                        fileName: "[project]/Homepage.tsx",
                                        lineNumber: 829,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-center text-neutral-600 mt-2",
                                        children: "Offres exclusives, conseils bien-être & nouveautés."
                                    }, void 0, false, {
                                        fileName: "[project]/Homepage.tsx",
                                        lineNumber: 830,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                        className: "mt-5 mx-auto max-w-lg flex items-center gap-2",
                                        onSubmit: (e)=>{
                                            e.preventDefault();
                                            alert('Merci !');
                                        },
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "email",
                                                required: true,
                                                placeholder: "E-mail",
                                                className: "flex-1 h-11 rounded-full border border-neutral-200 px-4 bg-white"
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 838,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                type: "submit",
                                                className: "h-11 px-5 rounded-full font-semibold text-white",
                                                style: {
                                                    backgroundColor: BROWN
                                                },
                                                children: "→"
                                            }, void 0, false, {
                                                fileName: "[project]/Homepage.tsx",
                                                lineNumber: 844,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/Homepage.tsx",
                                        lineNumber: 831,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mt-8 flex justify-center",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$section$2f$PaymentMethodsSolena$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                                            fileName: "[project]/Homepage.tsx",
                                            lineNumber: 854,
                                            columnNumber: 17
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/Homepage.tsx",
                                        lineNumber: 853,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/Homepage.tsx",
                                lineNumber: 828,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/Homepage.tsx",
                            lineNumber: 827,
                            columnNumber: 11
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 826,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$layout$2f$GlobalFooter$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__["default"], {}, void 0, false, {
                        fileName: "[project]/Homepage.tsx",
                        lineNumber: 860,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/Homepage.tsx",
                lineNumber: 351,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true);
}
_s(BirkBostonHomepage, "tUAy3Wv+J1emzFnDhebI27BnSJ8=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c2 = BirkBostonHomepage;
;
var _c, _c1, _c2;
__turbopack_context__.k.register(_c, "Star");
__turbopack_context__.k.register(_c1, "Stars");
__turbopack_context__.k.register(_c2, "BirkBostonHomepage");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/pages/index.tsx [client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Home
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/react/jsx-dev-runtime.js [client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$Homepage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/Homepage.tsx [client] (ecmascript) <locals>");
;
;
function Home(props) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$Homepage$2e$tsx__$5b$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["default"], {
        ...props
    }, void 0, false, {
        fileName: "[project]/pages/index.tsx",
        lineNumber: 4,
        columnNumber: 10
    }, this);
}
_c = Home;
var _c;
__turbopack_context__.k.register(_c, "Home");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[next]/entry/page-loader.ts { PAGE => \"[project]/pages/index.tsx [client] (ecmascript)\" } [client] (ecmascript)", ((__turbopack_context__, module, exports) => {

const PAGE_PATH = "/";
(window.__NEXT_P = window.__NEXT_P || []).push([
    PAGE_PATH,
    ()=>{
        return __turbopack_context__.r("[project]/pages/index.tsx [client] (ecmascript)");
    }
]);
// @ts-expect-error module.hot exists
if (module.hot) {
    // @ts-expect-error module.hot exists
    module.hot.dispose(function() {
        window.__NEXT_P.push([
            PAGE_PATH
        ]);
    });
}
}),
"[hmr-entry]/hmr-entry.js { ENTRY => \"[project]/pages/index\" }", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.r("[next]/entry/page-loader.ts { PAGE => \"[project]/pages/index.tsx [client] (ecmascript)\" } [client] (ecmascript)");
}),
]);

//# sourceMappingURL=%5Broot-of-the-server%5D__0fe8eb36._.js.map