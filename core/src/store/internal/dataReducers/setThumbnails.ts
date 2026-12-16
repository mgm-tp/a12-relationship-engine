// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { THUMBNAIL_SLICE } from "@com.mgmtp.a12.client/client-core/a12internal";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import type { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";

/**
 * Merges incoming thumbnails into the default, selected-items, and available-items data holders.
 * @internal
 */
export function handleSetThumbnails(
	dataHolders: Activity.DataHolder[],
	action: Action<RelationshipEngineActions.Commands.SetThumbnailsPayload>
): Activity.DataHolder[] {
	const { thumbnails } = action.payload;

	return dataHolders.map(function propagateThumbnail(dh) {
		const isEligible =
			!RelationshipEngineDataHolder.ChangelogDataHolder.isInstance(dh) &&
			!RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dh) &&
			!RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dh);

		if (!isEligible) {
			return dh;
		}

		const existingThumbnails: Record<string, string> = (dh.slices[THUMBNAIL_SLICE] as Record<string, string>) ?? {};

		return {
			...dh,
			slices: {
				...dh.slices,
				[THUMBNAIL_SLICE]: { ...existingThumbnails, ...thumbnails }
			}
		};
	});
}
