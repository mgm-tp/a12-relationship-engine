// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Icon, type DropDownItem as WidgetDropDownItem } from "@com.mgmtp.a12.widgets/widgets-core";

import type { DropDownItem } from "./useDropDownSelectionData.js";

const selectedIcon = <Icon iconTheme="filled">check</Icon>;
/**
 * Converts a resolved (label-bearing) DropDownItem to an AutocompleteDropDownItem for the widget.
 * Pass `selectedGraphic` (JSX from the caller) to display a check icon on the selected item.
 * @internal
 */
export function toAutocompleteItem(item: DropDownItem, selected?: boolean): WidgetDropDownItem {
	return {
		label: item.label.trim().length === 0 ? "- NO LABEL -" : item.label,
		value: item.docRef || "",
		graphic: selected ? selectedIcon : undefined,
		selected
	};
}

/**
 * Builds the full list of autocomplete candidates from available items,
 * placing the selected item on top if it is not present in available.
 * @internal
 */
export function buildAutocompleteCandidates(
	available: ReadonlyArray<DropDownItem>,
	selected: WidgetDropDownItem | undefined
): WidgetDropDownItem[] {
	const result: WidgetDropDownItem[] = [];

	for (const item of available) {
		const isSelected = selected?.value === item.docRef;
		result.push(toAutocompleteItem(item, isSelected));
	}

	// Place the selected on top if not found in availableItems
	if (selected && !result.find((item) => selected.value === item.value)) {
		result.unshift(selected);
	}

	return result;
}
