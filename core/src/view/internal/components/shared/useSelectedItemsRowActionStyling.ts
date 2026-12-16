// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineEvents } from "../../../../models/index.js";
import type { ChangelogSelectors } from "../../../../store/index.js";

/**
 * Row action styling for the selected items (link) pane.
 *
 * Controls visibility and enabled state of DELETE_LINK, RESTORE_LINK, and
 * EDIT_LINK_DOCUMENT buttons based on each row's lifecycle state. In exclude
 * mode, rows are matched by their `linkId` sidecar field rather than `id`.
 * @internal
 */
export function useSelectedItemsRowActionStyling(
	lifecycle: ChangelogSelectors.LifecycleSets,
	excludeMode: boolean
): OverviewEngineApi.RowActionStyling {
	return React.useCallback(
		({ row, button }) => {
			const id = excludeMode ? row.linkId : row.id;

			if (id === undefined) {
				return undefined;
			}

			const isRemovedOrWithdrawn = lifecycle.removed.includes(id) || lifecycle.withdrawn.includes(id);
			const isInherited = lifecycle.inherited.includes(id);

			if (button.event === RelationshipEngineEvents.DELETE_LINK) {
				if (isInherited) {
					return { disabled: true };
				}

				if (isRemovedOrWithdrawn) {
					return { hidden: true };
				}

				return undefined;
			}

			if (button.event === RelationshipEngineEvents.RESTORE_LINK) {
				if (isRemovedOrWithdrawn) {
					return { hidden: false };
				}

				return { hidden: true };
			}

			if (button.event === RelationshipEngineEvents.EDIT_LINK_DOCUMENT) {
				if (isRemovedOrWithdrawn || isInherited) {
					return { disabled: true };
				}

				return undefined;
			}

			return undefined;
		},
		[excludeMode, lifecycle.inherited, lifecycle.removed, lifecycle.withdrawn]
	);
}
