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
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentGraph } from "../../state.js";
import type { FormModelIndex } from "../../utils/formModelLookup.js";
import { DocumentSelectors } from "../document.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import { ModelSelectors } from "../model.js";
import { createSelector } from "../selector.js";

import { resolveDocRefFromCdmHierarchy } from "./cdmHierarchy.js";
import { getUiModelId, findAncestorDetachedRepeatChain } from "./formModelLookup.js";
import { findDocRefFromLinks, resolveDocRefFromDetachedRepeatChain } from "./linkScan.js";
import type { SourceEntityHolder } from "./types.js";

/**
 * @internal
 * Resolves the source entity docRef for a specific data holder; returns `fallbackDocRef` when the form model is not yet loaded.
 */
export function resolvedDocRef(
	activityId: string,
	holder: SourceEntityHolder,
	fallbackDocRef?: string
): Selector<string | undefined> {
	return (state) => resolvedDocRefReselect(state, activityId, holder, fallbackDocRef);
}

const resolvedDocRefReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(state: object, activityId: string) => ModelSelectors.formModelIndex(activityId)(state),
		(state: object, activityId: string) => DocumentSelectors.rootDocRef(activityId)(state),
		(state: object, activityId: string) => ModelSelectors.rootDocumentModel(activityId)(state),
		(_state: object, _activityId: string, holder: SourceEntityHolder) => holder,
		(_state: object, _activityId: string, _holder: SourceEntityHolder, fallbackDocRef?: string) => fallbackDocRef
	],
	(documentGraph, fmIndex, rootDocRef, rootDocumentModel, holder, fallbackDocRef): string | undefined => {
		if (!fmIndex) {
			return fallbackDocRef;
		}

		const documentModel = rootDocumentModel?.documentModel;

		if (!documentGraph) {
			return fallbackDocRef;
		}

		return resolveSourceDocRefForHolder(
			holder,
			documentGraph,
			fmIndex,
			documentModel,
			fallbackDocRef,
			rootDocRef ?? undefined
		);
	}
);

/**
 * @internal
 * Resolves the source entity docRef for a single data holder using the document graph, trying
 * strategies in order: DetachedRepeat anchor, CDM hierarchy walk, global link scan.
 */
export function resolveSourceDocRefForHolder(
	holder: SourceEntityHolder,
	documentGraph: DocumentGraph,
	fmIndex: FormModelIndex,
	documentModel: DocumentModel | undefined,
	fallbackDocRef: string | undefined,
	rootDocRef: string | undefined
): string | undefined {
	const relationshipName = holder.slices.uiConfiguration.relationshipName;
	const sourceRole = holder.slices.sourceEntity.role;

	const uiModelId = getUiModelId(holder);
	const ancestorChain = findAncestorDetachedRepeatChain(uiModelId, fmIndex);
	const ancestorGroupRefs = ancestorChain
		.map((repeat) => repeat.groupRef)
		.filter((groupRef): groupRef is string => Boolean(groupRef));

	// Strategy 1: Anchor via the nested-repeat groupRef chain (outermost to innermost)
	if (ancestorChain.length > 0) {
		const docRefFromGroup = resolveDocRefFromDetachedRepeatChain(
			ancestorChain,
			documentGraph,
			fallbackDocRef,
			rootDocRef
		);

		if (docRefFromGroup) {
			return docRefFromGroup;
		}
	}

	// Strategy 2: Walk CDM hierarchy to resolve through parent relationship links.
	if (documentModel && rootDocRef) {
		const docRefFromCdm = resolveDocRefFromCdmHierarchy(
			documentGraph,
			documentModel,
			relationshipName,
			sourceRole,
			rootDocRef,
			ancestorGroupRefs
		);

		if (docRefFromCdm) {
			return docRefFromCdm;
		}
	}

	// Strategy 3: Global link scan (least specific)
	const docRefFromLinks = findDocRefFromLinks(
		documentGraph,
		relationshipName,
		sourceRole,
		rootDocRef,
		ancestorGroupRefs
	);

	return docRefFromLinks ?? fallbackDocRef;
}
