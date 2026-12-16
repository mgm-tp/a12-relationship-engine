// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { shallowEqual } from "react-redux";

import { weakMapMemoize, createSelectorCreator } from "reselect";

/**
 * @internal
 * Creates a memoized selector using WeakMap-based memoization (unbounded, GC-friendly).
 */
export const createSelector = createSelectorCreator({
	memoize: weakMapMemoize,
	argsMemoize: weakMapMemoize,
	memoizeOptions: { resultEqualityCheck: extendedShallowEqual },
	argsMemoizeOptions: { resultEqualityCheck: extendedShallowEqual }
});

function extendedShallowEqual(a: unknown, b: unknown): boolean {
	if (a instanceof Array && b instanceof Array) {
		if (a.length !== b.length) {
			return false;
		}

		return a.every((item, index) => shallowEqualWithDate(item, b[index]));
	}

	return shallowEqualWithDate(a, b);
}

function shallowEqualWithDate(a: unknown, b: unknown): boolean {
	if (a instanceof Date && b instanceof Date) {
		return a.getTime() === b.getTime();
	}

	return shallowEqual(a, b);
}
