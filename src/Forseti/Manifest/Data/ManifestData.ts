/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class ManifestData {
    /**
     * @param vectors          The Forseti revision
     * @param components       The components that must pass
     * @param adapters         The adapters of each component
     * @param unbuiltProviders The providers that are not built
     */
    constructor(
        readonly vectors: string,
        readonly components: readonly string[],
        readonly adapters: ReadonlyMap<string, readonly string[]>,
        readonly unbuiltProviders: readonly string[],
    ) {}
}
