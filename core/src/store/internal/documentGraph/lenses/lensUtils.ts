// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export type { Lens } from "@com.mgmtp.a12.client/client-core";

import type { Lens } from "@com.mgmtp.a12.client/client-core";

/** @internal */
export function atKey<V>(key: string, fallback: V): Lens<Partial<Record<string, V>>, V> {
	return {
		get: (record) => record[key] ?? fallback,
		set: (value) => (record) => ({ ...record, [key]: value })
	};
}

/** @internal */
export function compose<S, A, B>(a: Lens<S, A>, b: Lens<A, B>): Lens<S, B>;
/** @internal */
export function compose<S, A, B, C>(a: Lens<S, A>, b: Lens<A, B>, c: Lens<B, C>): Lens<S, C>;
/** @internal */
export function compose<S, A, B, C, D>(a: Lens<S, A>, b: Lens<A, B>, c: Lens<B, C>, d: Lens<C, D>): Lens<S, D>;
/** @internal */
export function compose<S, A, B, C, D, E>(
	a: Lens<S, A>,
	b: Lens<A, B>,
	c: Lens<B, C>,
	d: Lens<C, D>,
	e: Lens<D, E>
): Lens<S, E>;
/** @internal */
export function compose(...lenses: Lens<unknown, unknown>[]): Lens<unknown, unknown> {
	return lenses.reduce((outer, inner) => ({
		get: (s: unknown) => inner.get(outer.get(s)),
		set: (b: unknown) => (s: unknown) => outer.set(inner.set(b)(outer.get(s)))(s)
	}));
}

/** @internal */
export function pipe<T>(value: T, ...transforms: Array<(input: T) => T>): T {
	return transforms.reduce((current, transform) => transform(current), value);
}
