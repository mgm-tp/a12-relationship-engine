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
import { createSelector } from "../selector.js";

import { matches, resolveLinkDocument, normalizeEntityOrder } from "./base.js";
import type { FindLinkParams, FindLinkResult } from "./types.js";

/** Resolves a link between two known entity participants from the activity's current document and link state. @experimental */
export function linkByParticipants(activityId: string, params: FindLinkParams): Selector<FindLinkResult> {
	return (state) =>
		linkByParticipantsReselect(
			state,
			activityId,
			params.relationshipName,
			params.source.role,
			params.source.docRef,
			params.target.role,
			params.target.docRef
		);
}

const linkByParticipantsReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, relationshipName: string) => relationshipName,
		(_state: object, _activityId: string, _rm: string, sourceRole: string) => sourceRole,
		(_state: object, _activityId: string, _rm: string, _sr: string, sourceDocRef: string) => sourceDocRef,
		(_state: object, _activityId: string, _rm: string, _sr: string, _sd: string, targetRole: string) => targetRole,
		(_state: object, _activityId: string, _rm: string, _sr: string, _sd: string, _tr: string, targetDocRef: string) =>
			targetDocRef
	],
	(documentGraph, relationshipName, sourceRole, sourceDocRef, targetRole, targetDocRef): FindLinkResult => {
		const params: FindLinkParams = {
			relationshipName,
			source: { role: sourceRole, docRef: sourceDocRef },
			target: { role: targetRole, docRef: targetDocRef }
		};

		if (documentGraph) {
			for (const link of Object.values(documentGraph.links.byId)) {
				const descriptor = link.linkRef.linkDescriptor;

				if (descriptor.relationshipModel !== params.relationshipName) {
					continue;
				}

				if (matches(descriptor, params)) {
					const linkDocument = resolveLinkDocument(documentGraph, link);

					return [normalizeEntityOrder(link.linkRef, params.source.role), linkDocument];
				}
			}
		}

		return [undefined, undefined];
	}
);
