/** Code colours. The five accents are the same ones the site uses for its sections (see src/styles/tokens.css). */
import type { ThemeRegistration } from 'shiki';

interface Palette { fg: string; bg: string; comment: string; keyword: string; string: string; number: string; type: string; operator: string }
const build = (name: string, type: 'light' | 'dark', c: Palette): ThemeRegistration => ({
  name, type, fg: c.fg, bg: c.bg, colors: { 'editor.foreground': c.fg, 'editor.background': c.bg },
  settings: [
    { settings: { foreground: c.fg, background: c.bg } },
    { scope: ['comment', 'punctuation.definition.comment', 'string.quoted.docstring'], settings: { foreground: c.comment } },
    { scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control', 'constant.language', 'support.function.mnemonic', 'keyword.mnemonic', 'entity.name.tag', 'markup.heading'], settings: { foreground: c.keyword } },
    { scope: ['string', 'string.quoted', 'markup.inline.raw', 'markup.inserted', 'constant.character.escape'], settings: { foreground: c.string } },
    { scope: ['constant.numeric', 'constant.other', 'variable.other.constant', 'variable.language', 'variable.parameter.option', 'constant.other.option', 'markup.changed'], settings: { foreground: c.number } },
    { scope: ['entity.name.type', 'entity.name.class', 'entity.name.function', 'support.type', 'support.class', 'support.function', 'entity.other.attribute-name', 'variable.other.register', 'storage.register', 'markup.deleted'], settings: { foreground: c.type } },
    { scope: ['keyword.operator', 'punctuation', 'meta.brace'], settings: { foreground: c.operator } },
  ],
});
export const lightTheme = build('signal-light', 'light', { fg: '#1b2126', bg: '#ffffff', comment: '#66717b', keyword: '#1b5da6', string: '#33702a', number: '#a8490b', type: '#a92b62', operator: '#4a545d' });
export const darkTheme = build('signal-dark', 'dark', { fg: '#dfe4e8', bg: '#1a1e22', comment: '#8995a0', keyword: '#86b7ee', string: '#9bcd86', number: '#f0a56f', type: '#ee97be', operator: '#aab4bd' });
