/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class GitResult {
    /**
     * @param started   Whether git started
     * @param succeeded Whether git gave the exit code 0
     */
    constructor(
        readonly started: boolean,
        readonly succeeded: boolean,
        readonly output: string,
    ) {}
}
