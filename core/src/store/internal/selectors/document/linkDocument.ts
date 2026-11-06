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
