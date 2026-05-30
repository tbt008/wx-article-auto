declare module 'turndown' {
  type RuleFilter = string | string[] | ((node: Node) => boolean);

  type Rule = {
    filter: RuleFilter;
    replacement: (content: string, node: Node) => string;
  };

  type Options = {
    headingStyle?: 'setext' | 'atx';
    hr?: string;
    bulletListMarker?: '-' | '+' | '*';
    codeBlockStyle?: 'indented' | 'fenced';
    fence?: '```' | '~~~';
    emDelimiter?: '_' | '*';
    strongDelimiter?: '**' | '__';
    linkStyle?: 'inlined' | 'referenced';
    linkReferenceStyle?: 'full' | 'collapsed' | 'shortcut';
  };

  export default class TurndownService {
    constructor(options?: Options);
    addRule(key: string, rule: Rule): this;
    keep(filter: RuleFilter): this;
    remove(filter: RuleFilter): this;
    turndown(input: string | Node): string;
  }
}
