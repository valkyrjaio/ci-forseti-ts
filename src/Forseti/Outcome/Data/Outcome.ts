/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import type { OutcomeStatus } from '../Enum/OutcomeStatus.ts';

export class Outcome {
    /**
     * @param message The reason for any other status than a pass
     */
    constructor(
        readonly status: OutcomeStatus,
        readonly message: string = '',
    ) {}
}
