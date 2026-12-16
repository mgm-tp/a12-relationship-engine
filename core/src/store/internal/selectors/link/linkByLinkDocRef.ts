// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

/** Resolves the link whose `linkDocRef` matches the given document reference. @experimental */
export function linkByLinkDocRef(activityId: string, linkDocRef: string): Selector<Relationship.LinkRef | undefined> {
	return (state) => linkByLinkDocRefReselect(state, activityId, linkDocRef);
}

const linkByLinkDocRefReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, linkDocRef: string) => linkDocRef
	],
	(documentGraph, linkDocRef): Relationship.LinkRef | undefined => {
		if (!linkDocRef) {
			return undefined;
		}

		if (documentGraph) {
			for (const link of Object.values(documentGraph.links.byId)) {
				if (link.linkDocRef === linkDocRef) {
					return link.linkRef;
				}
			}
		}

		return undefined;
	}
);
