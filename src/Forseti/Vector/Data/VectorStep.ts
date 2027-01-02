/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class VectorStep {
    /**
     * @param on      The name of the object that the step runs on
     * @param catches Whether the result of the step is the name of the error
     */
    constructor(
        readonly call: string,
        readonly args: readonly unknown[] = [],
        readonly on: string | null = null,
        readonly catches: boolean = false,
    ) {}
}
