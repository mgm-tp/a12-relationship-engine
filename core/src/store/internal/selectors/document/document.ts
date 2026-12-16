// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

/** Selects the live document object for a given docRef from the DocumentGraph. @experimental */
export function document(activityId: string, docRef: string): Selector<object | undefined> {
	return (state) => documentReselect(state, activityId, docRef);
}

const documentReselect: (state: object, activityId: string, docRef: string) => object | undefined = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, docRef: string) => docRef
	],
	(documentGraphValue, docRef): object | undefined => {
		if (!documentGraphValue) {
			return undefined;
		}

		if (documentGraphValue.documents.byDocRef[docRef]?.loadingState !== "loaded") {
			return undefined;
		}

		return documentGraphValue.documents.byDocRef[docRef].document;
	}
);
