/*
 * This file is part of the Valkyrja Forseti package.
 *
 * Copyright (c) 2016-present Melech Mizrachi
 *
 * Released under the MIT License. See LICENSE.md for details.
 */

export class SourceTokens {
    /** Each comment, text, pattern and name of a source, and any other character that is not white space. */
    protected static readonly TOKEN = new RegExp(
        [
            /\/\/.*|\/\*[^]*?\*\//,
            /'(?:\\[^]|[^'\\\n])*'|"(?:\\[^]|[^"\\\n])*"|`(?:\\[^]|[^`\\])*`/,
            // A slash behind a value is a division
            /(?<=(?:^|[(,=:[!&|?{};>]|\breturn)\s*)\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//,
            /[\w$]+|\S/,
        ]
            .map((part) => part.source)
            .join('|'),
        'g',
    );

    /**
     * Get the tokens of a TypeScript source, without its comments.
     */
    static fromSource(source: string): string[] {
        return (source.match(this.TOKEN) ?? []).filter((token) => !/^\/[/*]/.test(token));
    }

    /**
     * Get the index behind the type arguments that start at an index, or the index itself when none start there
     * or when they have no end.
     */
    static skipTypeArguments(tokens: readonly string[], index: number): number {
        if (tokens[index] !== '<') {
            return index;
        }

        let depth = 0;

        const length = tokens.slice(index).findIndex((token, offset) => {
            if (token === '<') {
                depth++;
            } else if (token === '>' && tokens[index + offset - 1] !== '=') {
                depth--;
            }

            return depth === 0;
        });

        return index + length + 1;
    }

    /**
     * Check whether a token is a text with no variable in it.
     */
    static isLiteral(token: string): boolean {
        return /^['"]./.test(token) || (/^`./.test(token) && !token.includes('${'));
    }
}
