// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @internal
 */
export const toPixelString = (value?: string) => (value !== undefined && /^\d+$/.test(value) ? `${value}px` : value);

/**
 * Computes container style properties for the edit dialog.
 * @internal export for test
 */
export function resolveDialogContainerStyle(
	dialogWidth?: string,
	dialogMaxWidth?: string,
	dialogMaxHeight?: string
): React.CSSProperties {
	return {
		maxWidth: toPixelString(dialogMaxWidth ?? dialogWidth),
		width: toPixelString(dialogWidth),
		maxHeight: toPixelString(dialogMaxHeight)
	};
}
