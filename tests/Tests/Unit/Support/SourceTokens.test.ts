/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { SourceTokens } from '../../../../src/Forseti/Support/SourceTokens.ts';

describe('SourceTokens', () => {
    it.each([
        ['names and characters', 'a.b$1(c_d)', ['a', '.', 'b$1', '(', 'c_d', ')']],
        ['texts', `'a\\'b' "c d" \`e\nf\``, ["'a\\'b'", '"c d"', '`e\nf`']],
        ['a comment to the end of the line', "a // 'b'\nc", ['a', 'c']],
        ['a block comment', "a /* 'b'\n */ c", ['a', 'c']],
        ['a pattern', "a(/['/]\\//g)", ['a', '(', "/['/]\\//", 'g', ')']],
        ['a division', 'a / b / c', ['a', '/', 'b', '/', 'c']],
        ['an empty source', '', []],
    ])('reads %s', (_, source, expected) => {
        expect(SourceTokens.fromSource(source)).toStrictEqual(expected);
    });

    it.each([
        ['no type argument', ['(', 'a'], 0, 0],
        ['one type argument', ['a', '<', 'b', '>', '('], 1, 4],
        ['a type argument inside another', ['<', 'a', '<', 'b', '>', '>', '('], 0, 6],
        ['the arrow of a function type', ['<', '(', ')', '=', '>', 'a', '>', '('], 0, 7],
        ['type arguments with no end', ['<', 'a'], 0, 0],
        ['the end of the tokens', ['a'], 1, 1],
    ])('skips %s', (_, tokens, index, expected) => {
        expect(SourceTokens.skipTypeArguments(tokens, index)).toBe(expected);
    });

    it.each([
        ["'a'", true],
        ['"a"', true],
        ['`a`', true],
        ['`a${b}`', false],
        ["'a${b}'", true],
        ['a', false],
        ['(', false],
    ])('checks whether %s is a literal', (token, expected) => {
        expect(SourceTokens.isLiteral(token)).toBe(expected);
    });
});
