/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

/**
 * The code of the sample component that raises a native error.
 */
export class SampleErrorFixture {
    static get(): Error {
        return new Error('The source failed');
    }
}
