// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React, { useContext } from "react";
import { useSelector } from "react-redux";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import type { DataTableHighlightVariant, RowStyles, RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import { UiStateSelectors, type ChangelogSelectors } from "../../../../store/index.js";
import { RESOURCE_KEYS, createLocalizable } from "../../languages/index.js";

/**
 * Class names marking a selected items row with a pending change, so applications can style it and tests
 * can find it.
 * @internal
 */
export const SelectedItemsRowClassName = {
	added: "relationship-engine-row--added",
	removed: "relationship-engine-row--removed"
} as const;

/**
 * The DataTable highlight of a removed row: greyed like a disabled row, but enabled. Overview Engine still types
 * `rowStyling` with the legacy `Table`'s `RowStyles`, which lacks the variant, though it passes it on to the
 * `DataTable` unchanged.
 */
const INACTIVE = "inactive" satisfies DataTableHighlightVariant as unknown as RowStyles["highlightVariant"];

/**
 * Row styling for the selected items (link) pane.
 *
 * Highlights newly added rows as "success". In exclude mode, rows are matched by their `linkId` sidecar field
 * rather than the document `id`.
 *
 * A removed or withdrawn row is greyed through the "inactive" highlight, not disabled: the `DataTable` disables a
 * disabled row's controls too, its Restore row action included. It is non-interactive instead and described by its
 * `title`. It sets `disabled: false` explicitly, so a consumer's `rowStyling` cannot disable it either: the
 * internal styling wins wherever it sets a value.
 * @internal
 */
export function useSelectedItemsRowStyling(
	activityId: string,
	lifecycle: ChangelogSelectors.LifecycleSets,
	excludeMode: boolean
): RowStyleGetter<JSONDocument> {
	const selectedItem = useSelector(UiStateSelectors.selectedItem(activityId));
	const { localizer } = useContext(LocalizerContext);
	const removedDescription = React.useMemo(
		() => localizer(createLocalizable(RESOURCE_KEYS.relationshipengine.row.removed)),
		[localizer]
	);

	return React.useCallback(
		({ row }): RowStyles => {
			const selected = row.linkId === selectedItem?.linkId && row.id === selectedItem?.docRef;
			const id = excludeMode ? row.linkId : row.id;

			if (id === undefined) {
				return { selected };
			}

			if (lifecycle.added.includes(id)) {
				return { selected, highlightVariant: "success", className: SelectedItemsRowClassName.added };
			}

			if (lifecycle.removed.includes(id) || lifecycle.withdrawn.includes(id)) {
				return {
					selected,
					disabled: false,
					highlightVariant: INACTIVE,
					interactive: false,
					title: removedDescription,
					className: SelectedItemsRowClassName.removed
				};
			}

			return { selected };
		},
		[
			excludeMode,
			lifecycle.added,
			lifecycle.removed,
			lifecycle.withdrawn,
			removedDescription,
			selectedItem?.docRef,
			selectedItem?.linkId
		]
	);
}
