// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { RelationshipEngineDataHolder } from "../../../../store/index.js";

import { alreadyLinkedDocRefs } from "./alreadyLinkedDocRefs.js";

const EMPTY_SET: ReadonlySet<string> = new Set<string>();

/**
 * Returns the set of candidate docRefs already linked for the given relationship,
 * read from the DocumentGraph (DG-backed, works for both CDM and non-CDM activities).
 * @internal
 */
export function useAlreadyLinkedDocRefs(
	activityId: string,
	availableItemsDataHolderDescriptor: Activity.DataHolderDescriptor,
	relationshipName: string
): ReadonlySet<string> {
	const selector = React.useMemo(() => {
		return ActivitySelectors.activityPropById(activityId, function selectAlreadyLinked(activity) {
			if (!activity) {
				return EMPTY_SET;
			}

			const availableDataHolder = activity.dataHolders
				.filter(Activity.DataHolder.hasDescriptor(availableItemsDataHolderDescriptor))
				.find(RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance);

			const targetRole = availableDataHolder?.slices.uiConfiguration.targetRole;

			if (!targetRole) {
				return EMPTY_SET;
			}

			const documentGraph = activity.dataHolders.find(
				RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance
			)?.data;

			if (!documentGraph) {
				return EMPTY_SET;
			}

			const sourceDocRef = availableDataHolder?.slices.sourceEntity.docRef ?? undefined;
			const sourceRole = availableDataHolder?.slices.sourceEntity.role;
			const linkedDocRefs = alreadyLinkedDocRefs(documentGraph, relationshipName, targetRole, sourceDocRef, sourceRole);

			return linkedDocRefs.size > 0 ? linkedDocRefs : EMPTY_SET;
		});
	}, [activityId, availableItemsDataHolderDescriptor, relationshipName]);

	return useSelector(selector) ?? EMPTY_SET;
}
