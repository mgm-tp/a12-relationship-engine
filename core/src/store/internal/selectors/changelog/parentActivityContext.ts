// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import type { Changelog } from "../../state.js";
import type { DocumentGraph } from "../../state.js";
import { DocumentSelectors } from "../document.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { createSelector } from "../selector.js";
import { ThumbnailSelectors } from "../thumbnail.js";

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
	/** The immediate parent activity's already-resolved thumbnail URLs, keyed by attachment id. */
	readonly thumbnails?: Record<string, string>;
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
		},
		(state: object, activityId: string) => {
			const parentId = ActivitySelectors.activityById(activityId)(state)?.initiatingActivityId;

			return parentId ? ThumbnailSelectors.thumbnails(parentId)(state) : undefined;
		}
	],
	(_parentId, parentChangelog, documentGraph, rootDocRef, thumbnails): ParentActivityContext | undefined => {
		if (!parentChangelog) {
			return undefined;
		}

		return {
			changelog: parentChangelog,
			documentGraph,
			rootDocRef: rootDocRef ?? undefined,
			thumbnails
		};
	}
);
