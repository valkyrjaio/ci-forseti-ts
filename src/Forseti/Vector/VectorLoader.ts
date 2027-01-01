/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Checkout } from '../Checkout/Checkout.ts';
import type { Manifest } from '../Manifest/Manifest.ts';
import { JsonFile } from '../Support/JsonFile.ts';
import { TemporaryCopy } from '../Support/TemporaryCopy.ts';
import { ValueMap } from '../Support/ValueMap.ts';
import { ValueText } from '../Support/ValueText.ts';
import { VectorDefectException } from '../Throwable/Exception/VectorDefectException.ts';
import type { VectorCase } from './Data/VectorCase.ts';
import type { VectorFile } from './Data/VectorFile.ts';
import { VectorFileFactory } from './Factory/VectorFileFactory.ts';

export class VectorLoader {
    constructor(
        protected readonly checkout: Checkout,
        protected readonly manifest: Manifest,
    ) {}

    /**
     * Get the cases of one operation, in the order of the file.
     */
    getCases(operation: string): VectorCase[] {
        const component = this.getComponent(operation);
        const file = this.getFile(operation);

        this.validateAdapter(operation, component, file.adapter);

        return file.cases.map((vectorCase) => vectorCase.withInput(this.copyFixtures(component, vectorCase.input)));
    }

    /**
     * Get the path of a fixture file or directory of a component, for a test that only reads it.
     */
    getFixture(component: string, fixture: string): string {
        const path = join(this.checkout.path, 'component', component, 'fixtures', fixture);

        if (!existsSync(path)) {
            throw new VectorDefectException(
                `The fixture \`${fixture}\` of the component \`${component}\` does not exist`,
            );
        }

        return path;
    }

    protected getComponent(operation: string): string {
        return operation.replace(/\..*$/s, '');
    }

    protected getFile(operation: string): VectorFile {
        const declared = this.manifest.getDeclaredComponents().includes(this.getComponent(operation));

        return VectorFileFactory.fromMap(operation, JsonFile.readMap(this.getVectorPath(operation)), declared);
    }

    protected getVectorPath(operation: string): string {
        const component = this.getComponent(operation);
        const name = `${operation.slice(component.length + 1)}.json`;
        const path = join(this.checkout.path, 'component', component, 'vectors', name);

        if (!existsSync(path)) {
            throw new VectorDefectException(`No vectors exist for the operation \`${operation}\``);
        }

        return path;
    }

    protected validateAdapter(operation: string, component: string, adapter: string | null): void {
        if (adapter !== null && !this.manifest.getDeclaredAdapters(component).includes(adapter)) {
            throw new VectorDefectException(
                `The operation \`${operation}\` needs the adapter \`${adapter}\`, and parity.json does not declare it for \`${component}\``,
            );
        }
    }

    /**
     * Replace each fixture reference in a value with the path of a copy of its own.
     */
    protected copyFixtures(component: string, value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map((element) => this.copyFixtures(component, element));
        }

        if (!ValueMap.isMap(value)) {
            return value;
        }

        if (Object.keys(value).join() === 'fixture') {
            return this.copyFixture(component, value['fixture']);
        }

        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, this.copyFixtures(component, item)]),
        );
    }

    protected copyFixture(component: string, reference: unknown): string {
        const fixture = typeof reference === 'string' ? reference : ValueText.fromValue(reference);

        if (typeof reference !== 'string' || !statSync(this.getFixture(component, fixture)).isFile()) {
            throw new VectorDefectException(
                `The fixture \`${fixture}\` of the component \`${component}\` is not a file`,
            );
        }

        return TemporaryCopy.create(this.getFixture(component, fixture), tmpdir());
    }
}
