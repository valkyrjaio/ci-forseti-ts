/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { describe, expect, it } from 'vitest';

import { CodePointOrder } from '../../../../src/Forseti/Support/CodePointOrder.ts';

describe('CodePointOrder', () => {
    it('sorts by the code point and not by the code unit', () => {
        const texts = ['\u{1F600}', '\uFF61', 'b', 'B', '10', '9'];

        expect(texts.sort((first, second) => CodePointOrder.compare(first, second))).toStrictEqual([
            '10',
            '9',
            'B',
            'b',
            '\uFF61',
            '\u{1F600}',
        ]);
    });
});
