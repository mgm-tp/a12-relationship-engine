// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm
 * @experimental
 */

import type { Change } from "@com.mgmtp.a12.formengine/formengine-core";

/** @internal */
export function flatten<T>(map: { [key: string]: T[] }): T[] {
	return Object.values(map).reduce((current, next) => [...current, ...next], []);
}

/** @internal */
export function addToMapOfArrays<T>(map: { [key: string]: T[] }, key: string, value: T): { [key: string]: T[] } {
	if (!(key in map)) {
		map[key] = [];
	}

	map[key].push(value);

	return map;
}

/** @internal */
export function addToMapOfSets<T>(map: { [key: string]: Set<T> }, key: string, value: T): { [key: string]: Set<T> } {
	if (!(key in map)) {
		map[key] = new Set<T>();
	}

	map[key].add(value);

	return map;
}

/**
 * @internal
 */
export function toChangeMap(changes: readonly Change[]) {
	return changes.reduce(
		(changeMap, change, idx) => {
			changeMap[idx] = change;

			return changeMap;
		},
		{} as Record<number, Change>
	);
}

/** @internal */
export function notUndefined<T>(value: T | undefined): value is T {
	return value !== undefined;
}
