// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

import { resolveLinkDocument } from "./base.js";
import type { FindLinkResult } from "./types.js";

/** Resolves a link by its `linkId` from the activity's current document and link state. @experimental */
export function link(activityId: string, linkId: string): Selector<FindLinkResult> {
	return (state) => linkReselect(state, activityId, linkId);
}

const linkReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(_state: object, _activityId: string, linkId: string) => linkId
	],
	(documentGraph, linkId): FindLinkResult => {
		const link = documentGraph?.links.byId[linkId];

		if (link) {
			const linkDocument = resolveLinkDocument(documentGraph, link);

			return [link.linkRef, linkDocument];
		}

		return [undefined, undefined];
	}
);
