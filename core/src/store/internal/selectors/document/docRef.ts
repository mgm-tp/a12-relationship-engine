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

import type { Annotation } from "@com.mgmtp.a12.base/base-model-api";
import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { Relationship, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { DocumentGraph } from "../../state.js";
import { DocumentGraphSelectors } from "../documentGraph.js";
import type {
	CdmMeta,
	LinkResolution,
	DocumentResult,
	DocumentBoundary,
	RootDocumentContext
} from "../documentGraph/types.js";
import {
	getRelationshipMeta,
	createRootDocumentContext,
	resolveRootDocumentModelName
} from "../documentGraph/utils.js";
import { ModelSelectors } from "../model.js";
import { createSelector } from "../selector.js";

import { rootDocRef } from "./rootDocRef.js";

/**
 * Resolves the document reference, model name, and remaining field path for a given entity
 * instance path, by traversing the activity's document model (CDM or non-CDM) and following
 * link/relationship boundaries through the activity's current document and link state.
 *
 * A path that falls under an active detached-repeat row resolves to that row's own `docRef` and
 * skips the model traversal entirely: while the row is open the Form Engine reports a
 * screen-local row path that the model walk would attribute to the source document, so the
 * row's recorded mapping wins. Otherwise, when the activity's document and link state has not
 * loaded yet, or there are no document models to traverse, the path resolves directly against
 * the root document data instead of walking the CDM.
 *
 * @param activityId - the activity whose document model and current link state are queried
 * @param entityInstancePath - the entity instance path to resolve, relative to the activity root
 * @returns the resolved `DocumentResult`, or `undefined` if no document/model exists for the path
 * @experimental
 */
export function docRef(
	activityId: string,
	entityInstancePath: EntityInstancePath
): Selector<DocumentResult | undefined> {
	return (state) => docRefReselect(state, activityId, entityInstancePath);
}

const docRefReselect = createSelector(
	[
		(state: object, activityId: string) => DocumentGraphSelectors.documentGraph(activityId)(state),
		(state: object, activityId: string) => rootDocRef(activityId)(state),
		(state: object, activityId: string) => ModelSelectors.rootDocumentModel(activityId)(state),
		(state: object, activityId: string) =>
			ActivitySelectors.activityPropById(activityId, (activity) =>
				activity.dataHolders
					.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
					.map((dh) => dh.slices.activeDetachedRepeatRow)
					.filter((row): row is NonNullable<typeof row> => row !== undefined)
			)(state),
		(state: object, activityId: string) =>
			ActivitySelectors.activityPropById(activityId, (a) => a?.descriptor.instance)(state),
		(state: object) => (modelId: string) =>
			ClientModelSelectors.modelByName(modelId, Model.isDocumentModel)(state) ?? undefined,
		(state: object) => ClientModelSelectors.modelGraph()(state).relationshipModels,
		(_state: object, _activityId: string, entityInstancePath: EntityInstancePath) => entityInstancePath
	],
	(
		documentGraph,
		rootDocRefValue,
		documentModels,
		activeDetachedRepeatRows,
		activityInstance,
		getModelById,
		relModels,
		entityInstancePath
	): DocumentResult | undefined => {
		// 1. Drafting documents take priority
		const draftingResult = resolveActiveDetachedRepeatDoc(activeDetachedRepeatRows, entityInstancePath);

		if (draftingResult) {
			return draftingResult;
		}

		// 2. No document/link state or no document models: resolve directly from root document data
		if (!documentGraph || !documentModels) {
			return resolveFromRootDocData(activityInstance, documentModels?.documentModel.header.id, entityInstancePath);
		}

		const rootDocumentModel = documentModels.documentModel;
		const cddRootEntry = documentGraph.documents.byDocRef[DocumentGraph.ROOT_DOC_REF];

		const resolveDocumentModel = (modelId: string): DocumentModel | undefined => {
			if (modelId === rootDocumentModel.header.id) {
				return rootDocumentModel;
			}

			return getModelById(modelId);
		};

		const initialDocumentModelName = resolveRootDocumentModelName(cddRootEntry, rootDocumentModel.header.id);
		const initialDocumentModel = resolveDocumentModel(initialDocumentModelName) ?? rootDocumentModel;

		const rootDocumentContext = createRootDocumentContext({
			documentGraph: documentGraph,
			rootDocRef: rootDocRefValue,
			resolveDocumentModel
		});

		// 3. Model-based traversal: find all document boundaries along the path
		const boundaries = findDocumentBoundaries(
			initialDocumentModel.content.modelRoot,
			initialDocumentModel.header.annotations,
			entityInstancePath
		);

		if (!boundaries || boundaries.length === 0) {
			return undefined;
		}

		// 4. Chain-resolve docRefs through boundaries.
		// Cache relationship resolutions by boundary index so link document boundaries
		// can look up the parent link's linkDocRef without re-resolving.
		const relResolutions = new Map<number, LinkResolution>();
		let currentSourceDocRef: string = rootDocumentContext?.docRef ?? DocumentGraph.ROOT_DOC_REF;
		let currentDocRef: string = DocumentGraph.ROOT_DOC_REF;
		let documentModelName: string = initialDocumentModel.header.id;
		let pathOffset = 0;
		let resolved = false;

		for (const [index, boundary] of boundaries.entries()) {
			if (boundary.isCdmNative) {
				// Back in CDM root context — reset both docRef and source chain
				currentDocRef = DocumentGraph.ROOT_DOC_REF;
				currentSourceDocRef = rootDocumentContext?.docRef ?? DocumentGraph.ROOT_DOC_REF;
				documentModelName = initialDocumentModel.header.id;
				pathOffset = 0;
				resolved = true;
			} else if (boundary.isLinkDocument) {
				// Link document boundaries are always direct children of a relationship group
				// (enforced by the traversal walk via isDirectChildOfRel + LINKDOC_GROUPNAME check).
				const parentRelBoundary = findPrecedingRelBoundary(boundaries, index);

				if (!parentRelBoundary?.relationshipMeta) {
					return undefined;
				}

				const parentIdx = boundaries.indexOf(parentRelBoundary);
				const parentResolution = relResolutions.get(parentIdx);

				if (!parentResolution?.linkDocRef) {
					return undefined;
				}

				const relModel = resolveRelModel(relModels, parentRelBoundary.relationshipMeta.relationship);
				const linkDocModelName = relModel?.content.linkDocumentModel;

				if (!linkDocModelName) {
					return undefined;
				}

				currentDocRef = parentResolution.linkDocRef;
				documentModelName = linkDocModelName;
				pathOffset = boundary.pathIndex + 1;
				resolved = true;
			} else if (boundary.relationshipMeta) {
				const resolution = resolveDocRefViaLink(
					documentGraph,
					currentSourceDocRef,
					boundary.relationshipMeta,
					entityInstancePath[boundary.pathIndex]?.index ?? 0,
					rootDocumentContext
				);

				if (!resolution) {
					return undefined;
				}

				relResolutions.set(index, resolution);

				// The resolved target becomes the source for the next nested boundary
				currentSourceDocRef = resolution.docRef;
				currentDocRef = resolution.docRef;
				documentModelName = boundary.documentModelName;
				pathOffset = boundary.pathIndex + 1;
				resolved = true;
			} else {
				// Root document boundary
				currentDocRef = rootDocRefValue ?? DocumentGraph.ROOT_DOC_REF;
				documentModelName = boundary.documentModelName || initialDocumentModel.header.id;
				resolved = true;
			}
		}

		if (!resolved) {
			return undefined;
		}

		return {
			docRef: currentDocRef,
			documentModelName,
			targetInstancePath: DocumentPath.toString(entityInstancePath.slice(pathOffset) as EntityInstancePath)
		};
	}
);

/**
 * Find the relationship boundary immediately preceding the given index.
 * Link document boundaries depend on their parent relationship group's metadata.
 */
function findPrecedingRelBoundary(
	boundaries: readonly DocumentBoundary[],
	currentIdx: number
): DocumentBoundary | undefined {
	for (let i = currentIdx - 1; i >= 0; i--) {
		if (boundaries[i].relationshipMeta) {
			return boundaries[i];
		}
	}

	return undefined;
}

function resolveFromRootDocData(
	rootDocRef: string | undefined,
	documentModelName: string | undefined,
	entityInstancePath: EntityInstancePath
): DocumentResult | undefined {
	if (rootDocRef && documentModelName) {
		return {
			docRef: rootDocRef,
			documentModelName,
			targetInstancePath: DocumentPath.toString(entityInstancePath)
		};
	}

	return undefined;
}

function resolveRelModel(
	relModels: readonly RelationshipModel[],
	relationshipName: string
): RelationshipModel | undefined {
	return relModels.find((rm) => rm.header.id === relationshipName);
}

/**
 * Resolves the document reference for a path that falls within a drafting document:
 * a new row added via DetachedRepeat has a `docAdded` document tracked as
 * `activeDetachedRepeatRow` before its link is finalized on commit.
 * @internal
 */
function resolveActiveDetachedRepeatDoc(
	activeDetachedRepeatRows: RelationshipEngineDataHolder.ActiveDetachedRepeatRow[] | undefined,
	entityInstancePath: EntityInstancePath
): DocumentResult | undefined {
	if (!activeDetachedRepeatRows || activeDetachedRepeatRows.length === 0) {
		return undefined;
	}

	let bestMatch: (typeof activeDetachedRepeatRows)[number] | undefined;
	let bestMatchLength = 0;

	for (const pending of activeDetachedRepeatRows) {
		const prefixLength = pending.rowInstancePath.length;

		if (prefixLength > entityInstancePath.length || prefixLength <= bestMatchLength) {
			continue;
		}

		if (isPathPrefix(pending.rowInstancePath, entityInstancePath)) {
			bestMatch = pending;
			bestMatchLength = prefixLength;
		}
	}

	if (!bestMatch) {
		return undefined;
	}

	return {
		docRef: bestMatch.docRef,
		documentModelName: bestMatch.documentModelName,
		targetInstancePath: DocumentPath.toString(entityInstancePath.slice(bestMatchLength) as EntityInstancePath)
	};
}

function isPathPrefix(prefix: EntityInstancePath, fullPath: EntityInstancePath): boolean {
	for (let i = 0; i < prefix.length; i++) {
		const prefixSeg = prefix[i];
		const pathSeg = fullPath[i];

		if (prefixSeg.elementName !== pathSeg?.elementName || prefixSeg.index !== pathSeg?.index) {
			return false;
		}
	}

	return true;
}

/**
 * Resolve target docRef by filtering links and verifying the link descriptor.
 * Index is used as a hint; descriptor verification is authoritative.
 * @internal
 */
function resolveDocRefViaLink(
	documentGraph: DocumentGraph,
	sourceDocRef: string,
	relationshipMeta: CdmMeta,
	groupInstanceIndex: number,
	rootDocumentContext?: RootDocumentContext
): LinkResolution | undefined {
	// Adjust source docRef: ROOT_DOC_REF means use the actual root document context
	const effectiveSourceDocRef =
		sourceDocRef === DocumentGraph.ROOT_DOC_REF && rootDocumentContext ? rootDocumentContext.docRef : sourceDocRef;

	const links = findMatchingLinks(
		documentGraph,
		effectiveSourceDocRef,
		relationshipMeta.relationship,
		relationshipMeta.targetRole
	);

	if (links.length === 0) {
		return undefined;
	}

	// Use index as a hint (1-based from model, convert to 0-based).
	// Descriptor verification at the hinted index is authoritative —
	// if it fails, the index is genuinely wrong and we don't guess.
	const hintedIndex = typeof groupInstanceIndex === "number" && groupInstanceIndex > 0 ? groupInstanceIndex - 1 : 0;

	if (hintedIndex >= links.length) {
		return undefined;
	}

	const docRefValue = extractTargetDocRef(links[hintedIndex], relationshipMeta.targetRole);

	if (docRefValue === undefined) {
		return undefined;
	}

	return { docRef: docRefValue, linkDocRef: links[hintedIndex].linkDocRef };
}

/**
 * Find all links matching source docRef, relationship model, and target role.
 * All three are verified against the link descriptor, not just source/target matching.
 */
function findMatchingLinks(
	documentGraph: DocumentGraph,
	sourceDocRef: string,
	relationshipModel: string,
	targetRole: string
): DocumentGraph.Link[] {
	const linkIds = documentGraph.links.linkIdsByDocId[sourceDocRef] ?? [];
	const result: DocumentGraph.Link[] = [];

	for (const linkId of linkIds) {
		const link = documentGraph.links.byId[linkId];

		if (!link) {
			continue;
		}

		const descriptor = link.linkRef.linkDescriptor;

		// Verify relationship model matches
		if (descriptor.relationshipModel !== relationshipModel) {
			continue;
		}

		// Verify source docRef and target role are both present in entities
		let hasSource = false;
		let hasTargetRole = false;

		for (const entity of descriptor.entities as Relationship.LinkRef["linkDescriptor"]["entities"]) {
			if (entity.docRef === sourceDocRef) {
				hasSource = true;
			}

			if (entity.role === targetRole) {
				hasTargetRole = true;
			}
		}

		if (hasSource && hasTargetRole) {
			result.push(link);
		}
	}

	return result;
}

function extractTargetDocRef(link: DocumentGraph.Link, targetRole: string): string | undefined {
	for (const entity of link.linkRef.linkDescriptor.entities as Relationship.LinkRef["linkDescriptor"]["entities"]) {
		if (entity.role === targetRole) {
			return entity.docRef ?? undefined;
		}
	}

	return undefined;
}

/** Name of the group that wraps link document data in the CDM model. */
const LINKDOC_GROUPNAME = "relationship";

/**
 * Walk entity path through the CDM document model, collecting all document boundaries
 * along the path, ordered from outermost to innermost. Boundary kinds:
 * relationship groups, root document group, CDM-native groups, CDM-native
 * fields/computations (direct children of a relationship group), and link document
 * groups ("relationship" group inside a relationship group).
 *
 * Returns undefined if any path segment doesn't exist in the model.
 */
function findDocumentBoundaries(
	cdmModelRoot: DocumentModel.Group,
	cdmHeaderAnnotations: Annotation[] | undefined,
	entityInstancePath: EntityInstancePath
): DocumentBoundary[] | undefined {
	const queryRoot = cdmHeaderAnnotations?.find((a) => a.name === "cdm.queryRoot")?.value;
	const rootGroups = cdmModelRoot.elements;

	if (!rootGroups || rootGroups.length === 0) {
		return undefined;
	}

	const firstNonRelIdx = rootGroups.findIndex(
		(group) => group.type === "Group" && !group.annotations?.some((a) => a.name === "cdm.relationship")
	);

	const ctx: WalkContext = { firstNonRelIdx, queryRoot, boundaries: [] };
	const found = walk(rootGroups, entityInstancePath, 0, true, false, ctx);

	return found ? ctx.boundaries : undefined;
}

interface WalkContext {
	firstNonRelIdx: number;
	queryRoot: string | undefined;
	boundaries: DocumentBoundary[];
}

function walk(
	groups: readonly DocumentModel.Element[],
	path: EntityInstancePath,
	pathIndex: number,
	isTopLevel: boolean,
	isDirectChildOfRel: boolean,
	ctx: WalkContext
): boolean {
	if (pathIndex >= path.length) {
		return true;
	}

	const segment = path[pathIndex];
	const childElement = groups.find((e) => e.name === segment.elementName);

	if (!childElement) {
		return false;
	}

	if (childElement.type !== "Group") {
		if (isDirectChildOfRel) {
			ctx.boundaries.push({
				pathIndex,
				groupName: childElement.name,
				documentModelName: "",
				isCdmNative: true,
				isField: true,
				isLinkDocument: false
			});
		}

		return true;
	}

	const childGroup = childElement;
	const rmMeta = getRelationshipMeta(childGroup);

	if (rmMeta) {
		ctx.boundaries.push({
			pathIndex,
			groupName: childGroup.name,
			relationshipMeta: rmMeta,
			documentModelName: rmMeta.targetDocumentModel,
			isCdmNative: false,
			isField: false,
			isLinkDocument: false
		});

		return walk(childGroup.elements, path, pathIndex + 1, false, true, ctx);
	}

	// Link document wrapper: "relationship" group that is a direct child of a relationship group
	if (isDirectChildOfRel && childGroup.name === LINKDOC_GROUPNAME) {
		ctx.boundaries.push({
			pathIndex,
			groupName: childGroup.name,
			documentModelName: "",
			isCdmNative: false,
			isField: false,
			isLinkDocument: true
		});

		return walk(childGroup.elements, path, pathIndex + 1, false, false, ctx);
	}

	if (isTopLevel) {
		const groupIdx = groups.indexOf(childElement);

		if (groupIdx === ctx.firstNonRelIdx) {
			ctx.boundaries.push({
				pathIndex: -1,
				groupName: childGroup.name,
				documentModelName: ctx.queryRoot ?? "",
				isCdmNative: false,
				isField: false,
				isLinkDocument: false
			});
		} else {
			ctx.boundaries.push({
				pathIndex,
				groupName: childGroup.name,
				documentModelName: "",
				isCdmNative: true,
				isField: false,
				isLinkDocument: false
			});
		}
	}

	return walk(childGroup.elements, path, pathIndex + 1, false, false, ctx);
}
