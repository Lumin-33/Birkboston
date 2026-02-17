declare module 'bwip-js' {
  // Minimal typing for what we use
  export function toBuffer(options: any): Promise<Buffer>;
  const _default: { toBuffer: typeof toBuffer };
  export default _default;
}
