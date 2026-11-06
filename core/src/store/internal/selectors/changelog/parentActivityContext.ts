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
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import type { Changelog } from "../../state.js";
import type { DocumentGraph } from "../../state.js";
import { DocumentSelectors } from "../document.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";

import { changelog } from "./changelog.js";

/**
 * Result of resolving the immediate parent activity's changelog, document graph, and root doc ref.
 * @internal
 */
export interface ParentActivityContext {
	/** The immediate parent activity's changelog. */
	readonly changelog: Changelog;
	/** @internal */
	readonly documentGraph?: DocumentGraph;
	/** The immediate parent activity's root document reference, if any. */
	readonly rootDocRef?: string;
}

/**
 * Resolves the given activity's immediate parent (via `initiatingActivityId`) and returns its
 * changelog, document graph, and root doc ref. This is a single hop, not an ancestor-chain walk —
 * it returns `undefined` if the immediate parent has no RE changelog. This is not a document-graph
 * parent lookup — for resolving the parent *document* within a relationship, see `DocumentSelectors.parent`.
 * @internal
 */
export function parentActivityContext(activityId: string): Selector<ParentActivityContext | undefined> {
	return (state) => parentReselect(state, activityId);
}

const parentReselect = createSelector(
	[
		(state: object, activityId: string) => ActivitySelectors.activityById(activityId)(state)?.initiatingActivityId,
		(state: object, activityId: string) => {
			const parentId = ActivitySelectors.activityById(activityId)(state)?.initiatingActivityId;

			return parentId ? changelog(parentId)(state) : undefined;
		},
		(state: object, activityId: string) => {
			const parentId = ActivitySelectors.activityById(activityId)(state)?.initiatingActivityId;

			return parentId ? (DocumentGraphSelectors.documentGraph(parentId)(state) ?? undefined) : undefined;
		},
		(state: object, activityId: string) => {
			const parentId = ActivitySelectors.activityById(activityId)(state)?.initiatingActivityId;

			return parentId ? DocumentSelectors.rootDocRef(parentId)(state) : undefined;
		}
	],
	(_parentId, parentChangelog, documentGraph, rootDocRef): ParentActivityContext | undefined => {
		if (!parentChangelog) {
			return undefined;
		}

		return {
			changelog: parentChangelog,
			documentGraph,
			rootDocRef: rootDocRef ?? undefined
		};
	}
);
