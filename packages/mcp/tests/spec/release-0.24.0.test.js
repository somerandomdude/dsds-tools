import { describe, expect, it } from 'vitest';
import { BUNDLED_VERSION } from '../../src/spec/version.js';
import { renderSections20 } from '../../src/spec/render.js';
import { describeSectionKinds } from '../../src/spec/schema-describe.js';
import { validateDoc20 } from '../../src/spec/validator.js';

// What 0.24.0 changed for a consumer, and what this server does about it.
//
// 0.24.0 removes `checkedBy: automated`. A rule names who or what decides it:
// `programmatic` (code), `discriminative` (a trained model), `generative` (an
// LLM), `assisted` (a tool flags cases and a person decides) or `manual`.
// `checks` must hold what runs a programmatic or discriminative rule.
//
// 0.24.0 adds an `examples` section kind: a list of named examples, each with
// a title, a description, and a `ref` or `showcase`. The server renders them
// as examples, not as a generic list.

const kinds = (sections) => sections.map((s) => s.kind);

describe('the bundled version', () => {
  it('is 0.24.0', () => {
    expect(BUNDLED_VERSION).toBe('0.24.0');
  });
});

describe('checkedBy names its decider', () => {
  const rule = (checkedBy, checks) => ({
    id: 'icon-button', kind: 'component', name: 'IconButton', description: 'A button with only an icon.',
    sections: [{ kind: 'guidelines', for: 'all', items: [{ level: 'must', statement: 'Name the control.', checkedBy, checks }] }],
  });

  it('accepts a discriminative rule whose check is a classifier config', () => {
    const { errors } = validateDoc20(rule('discriminative', [{ href: 'https://example.com/jev.json', role: 'classifier' }]));
    expect(errors).toEqual([]);
  });

  it('rejects a discriminative rule that nothing runs', () => {
    const { errors, warnings } = validateDoc20(rule('discriminative', undefined));
    expect([...errors, ...warnings].some((e) => e.startsWith('[DSDS-03]'))).toBe(true);
  });

  it('asks for the 0.24.0 values when a must rule has no checkedBy', () => {
    const doc = rule(undefined, undefined);
    const { advisories } = validateDoc20(doc);
    const finding = advisories.find((e) => e.startsWith('[DSDS-14]'));
    expect(finding).toBeDefined();
    expect(finding).toContain('discriminative');
    expect(finding).not.toContain("'automated'");
  });
});

describe('the examples section', () => {
  it('is listed among the section kinds', () => {
    expect(kinds(describeSectionKinds())).toContain('examples');
  });

  it('renders each item as an example, with its description and its reference', () => {
    const lines = [];
    renderSections20([{
      kind: 'examples',
      for: 'all',
      items: [{
        title: 'Props',
        description: 'Pass the key label in `text`.',
        ref: { href: 'https://example.com/kbd-story', rel: 'demo' },
      }],
    }], lines);
    const text = lines.join('\n');
    expect(text).toContain('## Examples');
    expect(text).toContain('**Props**');
    expect(text).toContain('Pass the key label in `text`.');
    expect(text).toContain('https://example.com/kbd-story');
  });

  it('validates an examples section with a title and a ref', () => {
    const doc = {
      id: 'kbd', kind: 'component', name: 'KBD', description: 'A keyboard key label.',
      sections: [{ kind: 'examples', for: 'all', items: [{
        title: 'Props', description: 'Pass the key label.', ref: { href: './kbd-1.tsx', rel: 'source' },
      }] }],
    };
    const { errors } = validateDoc20(doc);
    expect(errors.filter((e) => !/\[DSDS-\d+\]/.test(e))).toEqual([]);
  });
});
