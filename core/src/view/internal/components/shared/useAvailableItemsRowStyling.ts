// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { ChangelogSelectors } from "../../../../store/index.js";

/**
 * Row styling for the available items (candidate) pane.
 *
 * Disables rows that are already linked or have been added in the current session,
 * unless the relationship model allows duplicates.
 * @internal
 */
export function useAvailableItemsRowStyling(
	lifecycle: ChangelogSelectors.LifecycleSets,
	alreadyLinked: ReadonlySet<string>,
	duplicatesAllowed: boolean
): RowStyleGetter<JSONDocument> {
	return React.useCallback(
		(doc) => {
			if (duplicatesAllowed) {
				return {};
			}

			const id = doc.row.id;

			if (lifecycle.added.includes(id)) {
				return { disabled: true };
			}

			if (alreadyLinked.has(id) && !lifecycle.removed.includes(id) && !lifecycle.withdrawn.includes(id)) {
				return { disabled: true };
			}

			return {};
		},
		[duplicatesAllowed, lifecycle.added, lifecycle.removed, lifecycle.withdrawn, alreadyLinked]
	);
}
