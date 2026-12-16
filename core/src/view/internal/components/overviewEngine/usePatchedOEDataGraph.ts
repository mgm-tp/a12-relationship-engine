// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { useSelector } from "react-redux";

import type { DataGraph as OEDataGraph } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { RelationshipUiModel } from "../../../../models/index.js";
import {
	ModelSelectors,
	OEDataGraphUtils,
	ChangelogSelectors,
	DocumentGraphSelectors
} from "../../../../store/index.js";

import { toDraftingLink, toDraftingDocument } from "./draftingRows/draftingEntry.js";

/** The pane an Overview Engine instance renders. */
type PaneType = "candidate" | "link" | "tableList";

// Stable references: useSelector warns when a selector returns a new empty array on every call.
const NO_ADDED_LINKS: ReturnType<ReturnType<typeof ChangelogSelectors.addedLinks>> = [];
const NO_DRAFTING_DOCS: ReturnType<ReturnType<typeof ChangelogSelectors.draftingDocs>> = [];
const NO_DRAFTING_LINKS: ReturnType<ReturnType<typeof ChangelogSelectors.draftingLinks>> = [];
const NO_REMOVED: readonly string[] = [];

/**
 * Applies the changes not yet saved to the rows an Overview Engine pane shows, so they render the same with
 * either table renderer of Overview Engine.
 *
 * Link and Table List panes: merges added links from the changelog, puts drafting documents and links (created
 * but not saved) in front of the loaded rows, and patches rows and link documents with live Document Graph data.
 * Table List panes also drop rows removed but not saved. Candidate panes are passed through.
 * Returns the given DataGraph when nothing changed.
 * @internal
 */
export function usePatchedOEDataGraph(
	paneType: PaneType,
	uiModel: RelationshipUiModel,
	activityId: string,
	oeDataGraph: OEDataGraph | undefined,
	sourceDocRef: string | undefined
): OEDataGraph | undefined {
	const isLinkPane = paneType === "link" || paneType === "tableList";
	const isTableList = paneType === "tableList";
	const { relationshipName, targetRole } = uiModel.content;

	const relationshipModel = useSelector(
		React.useMemo(() => ModelSelectors.relationshipModel(relationshipName), [relationshipName])
	);

	const addedLinks = useSelector(
		React.useMemo(() => {
			if (!isLinkPane) {
				return () => NO_ADDED_LINKS;
			}

			return ChangelogSelectors.addedLinks(activityId, sourceDocRef, relationshipName, targetRole);
		}, [activityId, relationshipName, targetRole, isLinkPane, sourceDocRef])
	);

	const draftingDocs = useSelector(
		React.useMemo(() => {
			if (!isLinkPane) {
				return () => NO_DRAFTING_DOCS;
			}

			return ChangelogSelectors.draftingDocs(activityId, sourceDocRef, relationshipName, targetRole);
		}, [activityId, relationshipName, targetRole, isLinkPane, sourceDocRef])
	);

	const draftingLinks = useSelector(
		React.useMemo(() => {
			if (!isLinkPane) {
				return () => NO_DRAFTING_LINKS;
			}

			return ChangelogSelectors.draftingLinks(activityId, sourceDocRef, relationshipName, targetRole);
		}, [activityId, relationshipName, targetRole, isLinkPane, sourceDocRef])
	);

	const documentGraph = useSelector(
		React.useMemo(() => {
			if (!isLinkPane) {
				return () => undefined;
			}

			return DocumentGraphSelectors.documentGraph(activityId);
		}, [isLinkPane, activityId])
	);

	const excludeMode = useSelector(
		React.useMemo(() => ModelSelectors.isExcludeMode(activityId, relationshipName), [activityId, relationshipName])
	);

	// Exclude mode lists a document once per link, so a removal is keyed by link there.
	const removedKeys = useSelector(
		React.useMemo(() => {
			if (!isTableList) {
				return () => NO_REMOVED;
			}

			const lifecycleStates = excludeMode
				? ChangelogSelectors.lifecycleStatesByLink(activityId, sourceDocRef, relationshipName, targetRole)
				: ChangelogSelectors.lifecycleStatesByDoc(activityId, sourceDocRef, relationshipName, targetRole);

			return (state: Parameters<typeof lifecycleStates>[0]) => lifecycleStates(state).removed;
		}, [isTableList, excludeMode, activityId, sourceDocRef, relationshipName, targetRole])
	);

	return React.useMemo(() => {
		if (!oeDataGraph) {
			return undefined;
		}

		let dataGraph = oeDataGraph;

		if (isLinkPane && relationshipModel) {
			dataGraph = OEDataGraphUtils.patchLinks(dataGraph, addedLinks, targetRole, relationshipModel);
		}

		// Drafting documents first, then drafting links
		dataGraph = OEDataGraphUtils.prependDocuments(dataGraph, [
			...draftingDocs.map(toDraftingDocument),
			...draftingLinks.map(toDraftingLink)
		]);

		if (documentGraph) {
			dataGraph = OEDataGraphUtils.patchDocuments(dataGraph, documentGraph);
		}

		dataGraph = OEDataGraphUtils.removeDocuments(dataGraph, removedKeys, excludeMode ? "linkId" : "id");

		if (documentGraph) {
			dataGraph = OEDataGraphUtils.patchLinkDocuments(dataGraph, documentGraph);
		}

		return dataGraph;
	}, [
		oeDataGraph,
		isLinkPane,
		relationshipModel,
		addedLinks,
		targetRole,
		draftingDocs,
		draftingLinks,
		documentGraph,
		removedKeys,
		excludeMode
	]);
}
