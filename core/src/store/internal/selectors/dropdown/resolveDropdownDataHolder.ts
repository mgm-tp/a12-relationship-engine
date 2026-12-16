// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import type { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DataHolderSelectors } from "../dataHolder.js";

/**
 * Resolves the dropdown selection data holder matching `relationshipName` + `targetRole` +
 * `sourceDocRef`. Returns `undefined` immediately when `sourceDocRef` is `undefined` — no data
 * holder resolved. If multiple holders share the same relationship/role/source triple, the first
 * one in the activity's data holder order wins — a known, accepted limitation (mirrors the
 * duplicate-UI-model behavior documented on the public dropdown selectors).
 * @internal
 */
export function resolveDropdownDataHolder(
	activityId: string,
	sourceDocRef: string | undefined,
	relationshipName: string,
	targetRole: string
): Selector<RelationshipEngineDataHolder.DropdownSelectionDataHolder | undefined> {
	return (state) => {
		if (sourceDocRef === undefined) {
			return undefined;
		}

		const holders = DataHolderSelectors.dropdownSelectionDataHolders(activityId)(state);

		return holders.find(
			(dataHolder) =>
				dataHolder.slices.uiConfiguration.relationshipName === relationshipName &&
				dataHolder.slices.uiConfiguration.targetRole === targetRole &&
				dataHolder.slices.sourceEntity.docRef === sourceDocRef
		);
	};
}
