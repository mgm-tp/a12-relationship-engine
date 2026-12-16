// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import type { DocumentGraph } from "../../state.js";

/**
 * Selects the DocumentGraph data holder for the given activity.
 * @internal
 */
export function documentGraph(activityId: string): Selector<DocumentGraph | undefined> {
	return (state) => documentGraphReselect(state, activityId);
}

const documentGraphReselect = (state: object, activityId: string) =>
	ActivitySelectors.activityPropById(
		activityId,
		(a) => a.dataHolders.find(RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance)?.data
	)(state);
