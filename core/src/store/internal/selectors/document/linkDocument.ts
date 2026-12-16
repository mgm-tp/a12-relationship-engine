// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { resolveLoadedDocumentByDocRef } from "../documentGraph/utils.js";
import { linkByLinkDocRef } from "../link/linkByLinkDocRef.js";
import { createSelector } from "../selector.js";

/**
 * Resolves the link document identified by the given `linkDocRef`, i.e. the document it references.
 *
 * @remarks See `LinkSelectors.linkDocument` to resolve a link document by `linkId` instead.
 * @experimental
 */
export function linkDocument(activityId: string, linkDocRef: string): Selector<object | undefined> {
	return (state) => linkDocumentReselect(state, activityId, linkDocRef);
}

const linkDocumentReselect = createSelector(
	[
		(state: object, activityId: string, linkDocRef: string) => linkByLinkDocRef(activityId, linkDocRef)(state),
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, linkDocRef: string) => linkDocRef
	],
	(linkRef, documentGraphValue, linkDocRef): object | undefined => {
		if (!linkRef || !documentGraphValue) {
			return undefined;
		}

		return resolveLoadedDocumentByDocRef(documentGraphValue, linkDocRef);
	}
);
