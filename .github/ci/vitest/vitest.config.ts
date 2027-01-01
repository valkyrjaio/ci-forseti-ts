/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const reportsDirectory = fileURLToPath(new URL('./coverage', import.meta.url));

export default defineConfig({
    test: {
        root,
        include: ['tests/**/*.test.ts'],
        passWithNoTests: true,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'lcov'],
            all: true,
            include: ['src/**/*.ts'],
            exclude: ['src/**/*.test.ts'],
            reportsDirectory,
            // Every file reaches 100%, so a file with a gap cannot hide behind the others
            thresholds: {
                perFile: true,
                lines: 100,
                branches: 100,
                functions: 100,
                statements: 100,
            },
        },
    },
});
