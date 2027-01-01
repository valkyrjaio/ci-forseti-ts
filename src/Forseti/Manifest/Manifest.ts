/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { JsonFile } from '../Support/JsonFile.ts';
import { ValueMap } from '../Support/ValueMap.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import { ManifestData } from './Data/ManifestData.ts';

export class Manifest {
    protected static readonly KEYS: readonly string[] = ['vectors', 'components', 'adapters', 'unbuiltProviders'];

    protected data: ManifestData | null = null;

    /**
     * @param path The path of parity.json
     */
    constructor(protected readonly path: string) {}

    /**
     * Get the Forseti revision that the manifest pins.
     */
    getPinnedRevision(): string {
        return this.getData().vectors;
    }

    /**
     * Get the components that the manifest declares.
     */
    getDeclaredComponents(): readonly string[] {
        return this.getData().components;
    }

    /**
     * Get the adapters that the manifest declares for a component.
     */
    getDeclaredAdapters(component: string): readonly string[] {
        return this.getData().adapters.get(component) ?? [];
    }

    /**
     * Get the components that the manifest declares an adapter list for.
     */
    getComponentsWithAdapters(): readonly string[] {
        return [...this.getData().adapters.keys()];
    }

    /**
     * Get the providers that the manifest lists as not built.
     */
    getUnbuiltProviders(): readonly string[] {
        return this.getData().unbuiltProviders;
    }

    protected getData(): ManifestData {
        return (this.data ??= this.read());
    }

    protected read(): ManifestData {
        const map = JsonFile.readMap(this.path);
        const unknown = ValueMap.getUnknownKey(map, (this.constructor as typeof Manifest).KEYS);

        if (unknown !== undefined) {
            throw this.getInvalidException(`it holds the unknown key \`${unknown}\``);
        }

        return new ManifestData(
            this.getRevision(map['vectors']),
            this.getNames(map['components'], '`components` must be a list of names'),
            this.getAdapters('adapters' in map ? map['adapters'] : {}),
            this.getNames(
                'unbuiltProviders' in map ? map['unbuiltProviders'] : [],
                '`unbuiltProviders` must be a list of names',
            ),
        );
    }

    protected getRevision(value: unknown): string {
        if (typeof value !== 'string' || !/^[0-9a-f]{40}$/.test(value)) {
            throw this.getInvalidException('`vectors` must be a full commit SHA');
        }

        return value;
    }

    protected getAdapters(value: unknown): Map<string, readonly string[]> {
        const reason = '`adapters` must map each component to a list of names';

        if (!ValueMap.isMap(value)) {
            throw this.getInvalidException(reason);
        }

        return new Map(Object.entries(value).map(([component, names]) => [component, this.getNames(names, reason)]));
    }

    protected getNames(value: unknown, reason: string): readonly string[] {
        if (!Array.isArray(value) || !value.every((name) => typeof name === 'string')) {
            throw this.getInvalidException(reason);
        }

        return value;
    }

    protected getInvalidException(reason: string): VectorDefectException {
        return new VectorDefectException(`parity.json is not valid: ${reason}`);
    }
}
