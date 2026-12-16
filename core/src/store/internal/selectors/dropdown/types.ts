// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Item representation for dropdown selection. Label resolution is a view-layer concern
 * (see `resolveDropdownItemLabel`); this selector only resolves the item's loaded document.
 * @experimental
 */
export interface DropDownItem {
	/** The document reference identifying this dropdown item. */
	readonly docRef: string;
	/** The loaded document object for this dropdown item. */
	readonly document: object;
	/**
	 * The resolved source document reference this item's relationship was resolved from.
	 * Always the data holder's own resolved source — the dropdown selectors resolve no data
	 * holder at all while a source is unresolved, so this field is never populated from one.
	 */
	readonly sourceDocRef?: string;
}
