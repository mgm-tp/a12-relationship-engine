// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { Changelog } from "../../state.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";

/**
 * Returns the activity's raw changelog entries, excluding the two internal-only kinds
 * (`CdmRootComputed`, `SubDocumentGraphAdded`).
 * @experimental
 */
export function changes(activityId: string): Selector<readonly Changelog.Change[]> {
	return (state) => changesReselect(state, activityId);
}

const changesReselect = createSelector(
	[(state: object, activityId: string) => changelog(activityId)(state)],
	(changelogEntry): readonly Changelog.Change[] => {
		if (!changelogEntry) {
			return [];
		}

		return changelogEntry.changes.filter(
			(change) => !Changelog.CdmRootComputed.isInstance(change) && !Changelog.SubDocumentGraphAdded.isInstance(change)
		);
	}
);
