/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export interface SkipContextContract {
    /**
     * Stop the running test, and report it as skipped with a reason.
     */
    skip(reason: string): unknown;
}
