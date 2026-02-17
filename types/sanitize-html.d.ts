declare module 'sanitize-html' {
  // minimal typed subset for project usage
  namespace sanitize {
    interface Defaults {
      allowedTags?: string[];
      allowedAttributes?: Record<string, string[]>;
      transformTags?: Record<string, (tagName: string, attribs: Record<string, string>) => { tagName: string; attribs: Record<string, string> }>;
      [key: string]: any;
    }
    const defaults: Defaults;
  }

  function sanitize(dirty: string, options?: sanitize.Defaults): string;
  export = sanitize;
}
