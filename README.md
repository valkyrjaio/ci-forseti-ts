<p align="center"><a href="https://valkyrja.io" target="_blank">
    <img src="https://raw.githubusercontent.com/valkyrjaio/art/refs/heads/26.x/long-banner/orange/typescript.png" width="100%">
</a></p>

# Valkyrja Forseti (TypeScript)

The TypeScript harness for the test vectors of
[`valkyrjaio/forseti`][forseti url]. A vector states one behavior of Valkyrja as
data, and every language port runs the same vectors.

<p>
    <a href="https://www.npmjs.com/package/@valkyrjaio/ci-forseti"><img src="https://img.shields.io/npm/v/@valkyrjaio/ci-forseti.svg" alt="Latest Version on npm"></a>
    <a href="https://www.npmjs.com/package/@valkyrjaio/ci-forseti"><img src="https://img.shields.io/node/v/@valkyrjaio/ci-forseti.svg" alt="Supported Node.js Version"></a>
    <a href="https://github.com/valkyrjaio/ci-forseti-ts/blob/master/LICENSE.md"><img src="https://img.shields.io/github/license/valkyrjaio/ci-forseti-ts.svg" alt="License"></a>
    <a href="https://github.com/valkyrjaio/ci-forseti-ts/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/valkyrjaio/ci-forseti-ts/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI Status"></a>
</p>

## Installation

```bash
npm install --save-dev @valkyrjaio/ci-forseti
```

## Usage

A repository that runs the vectors has a `parity.json` at its root. The file
pins a revision of Forseti, and it declares the components that must pass:

```json
{
    "vectors": "0123456789abcdef0123456789abcdef01234567",
    "components": ["container"]
}
```

`VALKYRJA_VECTORS_PATH` names a checkout of Forseti at that revision. The
package reads the checkout, and it never downloads one.

`VectorLoader` gives the cases of one operation. A map whose only key is
`fixture` becomes the path of a copy, so a test can change the file:

```ts
import { Checkout } from '@valkyrjaio/ci-forseti/Checkout/Checkout.ts';
import { Manifest } from '@valkyrjaio/ci-forseti/Manifest/Manifest.ts';
import { VectorLoader } from '@valkyrjaio/ci-forseti/Vector/VectorLoader.ts';

const loader = new VectorLoader(Checkout.fromEnvironment(), new Manifest('parity.json'));

for (const vectorCase of loader.getCases('container.manager.child-container.get-service')) {
    // vectorCase.input, and one of vectorCase.expect, vectorCase.throws and vectorCase.fails
}
```

`VectorInput` reads each value of an input as the type that the test needs. A
value of another type is a defect of the test, so a vector that changes its
shape never passes by accident:

```ts
import { VectorInput } from '@valkyrjaio/ci-forseti/Vector/VectorInput.ts';

const input = VectorInput.map(vectorCase.input);

const path = VectorInput.string(input['path']);
const length = VectorInput.optional(input['length'], (value) => VectorInput.integer(value));
const mode = VectorInput.name(input['mode'], { READ: Mode.READ, WRITE: Mode.WRITE });
```

Give `optional()` a closure as the example does. A read such as
`VectorInput.integer` needs its class, so it cannot be passed on its own.

`VectorRunner` runs one case. It gives the input to your closure, waits for the
result, compares it with the case, and gives an `Outcome`. It never throws for a
case that does not pass:

```ts
import { join } from 'node:path';

import { CodeTrees } from '@valkyrjaio/ci-forseti/Vector/CodeTrees.ts';
import { VectorRunner } from '@valkyrjaio/ci-forseti/Vector/VectorRunner.ts';

const trees = new CodeTrees(join(import.meta.dirname, 'src'), [join(import.meta.dirname, 'tests')]);
const runner = new VectorRunner(trees);
const outcome = await runner.check(vectorCase, (input) => greet(VectorInput.string(input)));
```

`CodeTrees` names your source directory and your test directories. An error of
JavaScript itself, such as a `TypeError`, is a defect of the test when a file of
the tests raised it, and a result of your code when a file of the source did. A
wrong argument can raise its error inside the function that you call, so that
error counts as a result of your code. `VectorInput` gives each argument the
right type.

- `VectorRunner.anyOrder(list)` marks a list whose order does not count.
- `VectorRunner.unsupported(reason)` reports that your code lacks the operation.
- The second argument of the constructor gives the shared names of an error,
  where they are not the class name.

`runSteps()` runs the steps of an input and gives the result of each one. Your
closure maps each call to your code, and a call that it does not know is a
defect of the test:

```ts
import { VectorDefectException } from '@valkyrjaio/ci-forseti/Throwable/Exception/VectorDefectException.ts';

const counter = new Counter();
const outcome = await runner.check(vectorCase, (input) =>
    runner.runSteps(VectorInput.map(input)['steps'], (step) => {
        switch (step.call) {
            case 'add':
                return counter.add(VectorInput.integer(step.args[0]));
            case 'total':
                return counter.getTotal();
            default:
                throw new VectorDefectException(`The test maps no call \`${step.call}\``);
        }
    }),
);
```

A third argument turns the raw result of a step into neutral data.
`runNestedSteps()` runs the steps that an argument of a call holds, and it waits
for each one. Use `runNestedStepsSync()` in a function that cannot wait, such as
a factory of a container.

`VectorReporter` connects the package to Vitest. `provideVectors()` gives the
cases, and `assertVector()` runs one of them:

```ts
import { join } from 'node:path';

import { Checkout } from '@valkyrjaio/ci-forseti/Checkout/Checkout.ts';
import { Manifest } from '@valkyrjaio/ci-forseti/Manifest/Manifest.ts';
import { TemporaryCopy } from '@valkyrjaio/ci-forseti/Support/TemporaryCopy.ts';
import { CodeTrees } from '@valkyrjaio/ci-forseti/Vector/CodeTrees.ts';
import { VectorInput } from '@valkyrjaio/ci-forseti/Vector/VectorInput.ts';
import { VectorLoader } from '@valkyrjaio/ci-forseti/Vector/VectorLoader.ts';
import { VectorReporter } from '@valkyrjaio/ci-forseti/Vector/VectorReporter.ts';
import { VectorRunner } from '@valkyrjaio/ci-forseti/Vector/VectorRunner.ts';
import { afterAll, describe, it } from 'vitest';

import { greet } from '../src/greet.ts';

const root = join(import.meta.dirname, '..');
const reporter = new VectorReporter(
    new VectorLoader(Checkout.fromEnvironment(), new Manifest(join(root, 'parity.json'))),
    new VectorRunner(new CodeTrees(join(root, 'src'), [import.meta.dirname])),
);

describe('Greeter', () => {
    afterAll(() => {
        TemporaryCopy.removeAll();
    });

    it.for(reporter.provideVectors('sample.greeter.greet'))('greet: $id', async (vectorCase, context) => {
        await reporter.assertVector(vectorCase, context, (input) => greet(VectorInput.string(input)));
    });
});
```

Use `it.for()`, because `it.each()` gives a test no context. A gap and a skip
mark the test as skipped, with the reason. A failure and a defect fail it.
`assertOutcome()` reports an outcome of `VectorParity` in the same way.

`TemporaryCopy.removeAll()` removes the copies that the loader made for the
fixtures of a case.

`VectorParity` checks the repository itself. Each check gives an `Outcome`, and
it never throws for a check that does not pass:

- `pinnedRevision()`: the checkout is at the pinned revision, with no local
  change.
- `knownComponents()` and `knownAdapters()`: Forseti has vectors for each
  component and each adapter that `parity.json` declares.
- `consumers()`: the tests use each operation of a component. An undeclared
  component is a gap, and an operation of an undeclared adapter does not count.
  The check takes the list of the operations that the tests use, and
  `getConsumedOperations()` reads that list from the source of the tests.

```ts
import { VectorParity } from '@valkyrjaio/ci-forseti/Vector/VectorParity.ts';

const parity = new VectorParity(Checkout.fromEnvironment(), new Manifest('parity.json'));
const outcome = parity.pinnedRevision();

// outcome.status is an OutcomeStatus, and outcome.message gives the reason
```

```ts
const outcome = parity.consumers('container', parity.getConsumedOperations('tests'));
```

Write the operation as a literal string, as the first argument. An operation in a
constant or a variable does not count. Where your tests load the cases through a
function of your own, name that function in `CONSUMER_METHODS` in a subclass of
`VectorParity`. The list replaces the default one, so start from the default
list:

```ts
provideCases('container.manager.child-container.get-service');

class AppVectorParity extends VectorParity {
    protected static override readonly CONSUMER_METHODS = [...super.CONSUMER_METHODS, 'provideCases'];
}
```

A `VectorDefectException` reports a manifest, a checkout or a vector file that
is not valid, and a test file or a test directory that cannot be read.
[`TEST_VECTOR_HARNESS.md`][harness url] holds the full rules.

## Versioning and Release Process

This package follows [semantic versioning][semantic versioning url] with a
major release every year, and support for each major version for 2 years
from the date of release.

For more information see our
[Versioning and Release Process documentation][Versioning and Release Process url].

## Contributing

This package is an open-source, community-driven project.

See [`CONTRIBUTING.md`][contributing url] for the submission process and
[`VOCABULARY.md`][vocabulary url] for the terminology used across Valkyrja.

## Security Issues

If you discover a security vulnerability, please follow our
[disclosure procedure][security vulnerabilities url].

## License

This package is open-source software licensed under the
[MIT license][MIT license url]. See [`LICENSE.md`](./LICENSE.md).

[forseti url]: https://github.com/valkyrjaio/forseti
[harness url]: https://github.com/valkyrjaio/architecture/blob/master/convention/TEST_VECTOR_HARNESS.md
[vocabulary url]: https://github.com/valkyrjaio/.github/blob/26.x/VOCABULARY.md
[contributing url]: https://github.com/valkyrjaio/.github/blob/26.x/CONTRIBUTING.md
[security vulnerabilities url]: https://github.com/valkyrjaio/.github/blob/26.x/SECURITY.md
[Versioning and Release Process url]: https://github.com/valkyrjaio/architecture/blob/master/convention/VERSIONING.md
[semantic versioning url]: https://semver.org/
[MIT license url]: https://opensource.org/licenses/MIT
