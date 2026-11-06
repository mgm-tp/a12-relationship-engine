/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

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
