// app/api/checkleads/route.ts
export const runtime = 'nodejs'; // or 'edge' depending on requirement, usually nodejs for simple proxy or edge for speed. logic implies nodejs here often.
export { dynamic, OPTIONS, POST } from "../checkout/lead/route";
