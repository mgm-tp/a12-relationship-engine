// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RowStyles, RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

/**
 * Merges internal and consumer row style getters. Internal wins for `disabled`, `selected`,
 * `highlightVariant`, `interactive` and `title` when set; consumer wins otherwise. Class names of both are kept.
 *
 * A style neither side sets stays absent rather than `undefined`: Overview Engine spreads the result over its
 * own defaults (e.g. `interactive: false` for a non-interactive overview), which an `undefined` would clear.
 * @internal
 */
export function mergeRowStyleGetters<RowType>(
	internalStyleGetter: RowStyleGetter<RowType>,
	consumerStyleGetter: RowStyleGetter<RowType> | undefined
): RowStyleGetter<RowType> {
	if (consumerStyleGetter === undefined) {
		return internalStyleGetter;
	}

	return function mergedRowStyleGetter(params): RowStyles {
		const internalStyles = internalStyleGetter(params);
		const consumerStyles = consumerStyleGetter(params);
		const className = [consumerStyles.className, internalStyles.className].filter(Boolean).join(" ") || undefined;

		return {
			...consumerStyles,
			...definedStyles({
				disabled: internalStyles.disabled ?? consumerStyles.disabled,
				selected: internalStyles.selected ?? consumerStyles.selected,
				highlightVariant: internalStyles.highlightVariant ?? consumerStyles.highlightVariant,
				interactive: internalStyles.interactive ?? consumerStyles.interactive,
				title: internalStyles.title ?? consumerStyles.title,
				className
			})
		};
	};
}

/** Drops the styles that are `undefined`, so they do not override the ones spread underneath. */
function definedStyles(styles: RowStyles): RowStyles {
	return Object.fromEntries(
		Object.entries(styles).filter(function isDefined([, value]) {
			return value !== undefined;
		})
	) as RowStyles;
}
