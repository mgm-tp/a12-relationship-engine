// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineEvents } from "../../../../models/index.js";
import type { ChangelogSelectors } from "../../../../store/index.js";

/**
 * Row action styling for the available items (candidate) pane.
 *
 * Disables the ADD_LINK button for rows that are already linked or have been
 * added in the current session, unless the relationship model allows duplicates.
 * @internal
 */
export function useAvailableItemsRowActionStyling(
	lifecycle: ChangelogSelectors.LifecycleSets,
	alreadyLinked: ReadonlySet<string>,
	duplicatesAllowed: boolean
): OverviewEngineApi.RowActionStyling {
	return React.useCallback(
		({ row, button }) => {
			if (button.event !== RelationshipEngineEvents.ADD_LINK) {
				return undefined;
			}

			if (duplicatesAllowed) {
				return undefined;
			}

			const id = row.id;

			if (lifecycle.added.includes(id)) {
				return { disabled: true };
			}

			if (alreadyLinked.has(id) && !lifecycle.removed.includes(id) && !lifecycle.withdrawn.includes(id)) {
				return { disabled: true };
			}

			return undefined;
		},
		[alreadyLinked, duplicatesAllowed, lifecycle.added, lifecycle.removed, lifecycle.withdrawn]
	);
}
