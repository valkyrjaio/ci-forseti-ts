/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface HarnessVectorRow<Input, Expect> {
    id: string;
    input: Input;
    expect: Expect;
}

/**
 * Reads the vectors of the harness itself, with no class of the harness.
 */
export class HarnessVectorFixture {
    /**
     * Get the path of a file or directory in `test-vector-harness/`.
     */
    static getPath(path: string): string {
        const checkout = process.env['VALKYRJA_VECTORS_PATH'] ?? '';

        if (checkout === '') {
            throw new Error('Set VALKYRJA_VECTORS_PATH to a checkout of Forseti at the revision that parity.json pins');
        }

        return join(checkout, 'test-vector-harness', path);
    }

    /**
     * Get the cases of one vector file.
     */
    static provide<Input, Expect>(name: string): HarnessVectorRow<Input, Expect>[] {
        const file = JSON.parse(readFileSync(this.getPath(`vectors/${name}.json`), 'utf8')) as {
            cases: HarnessVectorRow<Input, Expect>[];
        };

        return file.cases;
    }
}
