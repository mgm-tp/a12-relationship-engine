// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

const UNITLESS_NUMBER = /^\d+(\.\d+)?$/;

/**
 * Normalizes a CSS length coming from a model configuration. SME may store a height as a unitless
 * number (e.g. `"600"`), which is invalid CSS and ignored by the renderer; such a value is
 * interpreted as pixels. Any value that already carries a unit or keyword is returned unchanged.
 *
 * @internal
 */
export function normalizeCssLength(value: string): string {
	const trimmed = value.trim();

	return UNITLESS_NUMBER.test(trimmed) ? `${trimmed}px` : value;
}
