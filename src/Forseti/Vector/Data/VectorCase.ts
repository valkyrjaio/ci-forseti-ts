/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { ObjectCopy } from '../../Support/ObjectCopy.ts';
import type { Comparison } from '../Enum/Comparison.ts';

export class VectorCase {
    /**
     * @param expect   The expected result, when `throws` is null and `fails` is false
     * @param throws   The shared name of the expected throwable
     * @param message  The message of the throwable that `throws` names
     * @param declared Whether the manifest declares the component
     */
    constructor(
        readonly id: string,
        readonly component: string,
        readonly input: unknown,
        readonly expect: unknown,
        readonly throws: string | null,
        readonly fails: boolean,
        readonly message: string | null,
        readonly compare: Comparison,
        readonly declared: boolean,
    ) {}

    /**
     * Create a copy with another input.
     */
    withInput(input: unknown): this {
        return ObjectCopy.create(this, { input });
    }
}
