// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import { ChangelogSelectors } from "../selectors/changelog.js";

import { nextDraftingDocRef } from "./linkIdAndDocRef.js";

/**
 * Returns the `descriptor.instance` value to use when opening a new child activity.
 *
 * If `parentActivityId` has an RE `ChangelogDataHolder` (i.e. the new activity will be
 * a nested child under an existing RE CDM context), returns a unique `nextDraftingDocRef`
 * so that sibling NEW children each get a distinct docRef in the parent's DocumentGraph.
 * @internal
 */
export function newChildInstanceDocRef(
	state: object,
	parentActivityId: string | undefined,
	documentModelId: string
): string {
	if (parentActivityId) {
		const parentChangelog = ChangelogSelectors.changelog(parentActivityId)(state);

		if (parentChangelog) {
			return nextDraftingDocRef(documentModelId);
		}
	}

	return NEW_INSTANCE_IDENTIFIER;
}
