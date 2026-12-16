// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { select, type SagaGenerator } from "typed-redux-saga";

import { Model, ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { isRelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	Changelog,
	ChangelogSelectors,
	DocumentGraph,
	ModelSelectors as REModelSelectors,
	ParentLinkDescriptor
} from "../../../../store/index.js";

import { collectSeedSelection, seedScopeFromCdm, seedScopeFromUiModels, type SeedScopeHop } from "./seedScope.js";

export interface ChildData {
	/** Seed changelog entries (all marked `inherited: true`). */
	readonly changes: Changelog.Change[];
	/** The parent-seeded DG slice. `undefined` when the parent holds no graph of its own; the child then loads one independently. */
	readonly documentGraph?: DocumentGraph;
	/** The parent activity's already-resolved thumbnail URLs, carried over since the seeded documents are not re-fetched. */
	readonly thumbnails?: Record<string, string>;
}

interface ParentSeedContext {
	readonly changes: Changelog.Change[];
	readonly parentDocumentGraph: DocumentGraph | undefined;
	readonly parentThumbnails: Record<string, string> | undefined;
	readonly effectiveTargetDocRef: string;
	readonly targetDocumentModel: string;
	/** Parent document named by a {@link ParentLinkDescriptor}; the only clue a child opened to *create* has. */
	readonly declaredParentInstance: string | undefined;
}

export interface ResolveSeedFromParentOptions {
	/** The child activity whose parent chain is traversed. */
	readonly activityId: string;
	/** The child's document reference. If omitted, read from `descriptor.instance`. */
	readonly targetDocRef?: string;
	/** The CDM document model name, when the child has one: it selects the scope source and adds the technical root document. */
	readonly cdmName?: string;
	/**
	 * When navigating an existing link (duplicate entries), the specific link to isolate: at the first hop
	 * its siblings of the same relationship model are left out. Omitted for new/drafting links.
	 */
	readonly duplicateLinkId?: string;
}

/**
 * Resolves the parent seed state: the changelog changes, plus the context needed to build the document graph.
 * @internal
 */
function* resolveParentSeedContext(
	options: Pick<ResolveSeedFromParentOptions, "activityId" | "targetDocRef" | "duplicateLinkId">
): SagaGenerator<ParentSeedContext | undefined> {
	const { activityId, targetDocRef } = options;
	const activityDescriptor = yield* select(ActivitySelectors.activityPropById(activityId, (a) => a?.descriptor));
	const effectiveTargetDocRef = targetDocRef ?? activityDescriptor?.instance;
	const targetDocumentModel = activityDescriptor?.model;

	if (!effectiveTargetDocRef || !targetDocumentModel) {
		return undefined;
	}

	const parentResult = yield* select(ChangelogSelectors.parentActivityContext(activityId));

	if (!parentResult) {
		return undefined;
	}

	const markInherited = (change: Changelog.Change): Changelog.Change => {
		const inheritedChange: Changelog.Change & { inherited: boolean } = { ...change, inherited: true };

		return inheritedChange;
	};

	const changes: Changelog.Change[] = parentResult.changelog.changes
		.filter((c) => !Changelog.CdmRootComputed.isInstance(c))
		.map(markInherited);

	return {
		changes,
		parentDocumentGraph: parentResult.documentGraph,
		parentThumbnails: parentResult.thumbnails,
		effectiveTargetDocRef,
		targetDocumentModel,
		declaredParentInstance: ParentLinkDescriptor.isAssignableFrom(activityDescriptor)
			? activityDescriptor.parentInstance
			: undefined
	};
}

/**
 * Resolves the seed data (changelog changes + document graph slice) for a child activity
 * from the nearest RE ancestor. The returned document graph is the slice the child's own model declares,
 * walked outward from its docRef — never the parent's broader graph.
 */
export function* resolveSeedFromParent(options: ResolveSeedFromParentOptions): SagaGenerator<ChildData | undefined> {
	const { activityId, targetDocRef, cdmName, duplicateLinkId } = options;
	const context = yield* resolveParentSeedContext({ activityId, targetDocRef, duplicateLinkId });

	if (!context) {
		return undefined;
	}

	const {
		changes,
		parentDocumentGraph,
		parentThumbnails,
		effectiveTargetDocRef,
		targetDocumentModel,
		declaredParentInstance
	} = context;

	if (!parentDocumentGraph) {
		return { changes, documentGraph: undefined };
	}

	// The slice follows what the child's model declares, instead of sweeping the parent's graph.
	const scope = yield* resolveSeedScope(activityId, cdmName);
	const selection = collectSeedSelection(parentDocumentGraph, effectiveTargetDocRef, scope, duplicateLinkId);

	const reachableDocRefs = new Set(selection.docRefs);
	const reachableLinkIds = selection.linkIds;

	// A child opened to *create* has no link in the parent's graph for the walk to find;
	// only the descriptor names its parent document.
	if (declaredParentInstance) {
		reachableDocRefs.add(declaredParentInstance);
	}

	const byDocRef: Record<string, DocumentGraph.Document> = cdmName
		? {
				[DocumentGraph.ROOT_DOC_REF]: {
					docRef: DocumentGraph.ROOT_DOC_REF,
					document: {},
					documentModelName: cdmName,
					loadingState: "loaded"
				}
			}
		: {};

	for (const ref of reachableDocRefs) {
		const parentEntry = parentDocumentGraph.documents.byDocRef[ref];

		if (parentEntry) {
			byDocRef[ref] = parentEntry;
		}
	}

	if (!byDocRef[effectiveTargetDocRef]) {
		byDocRef[effectiveTargetDocRef] = {
			docRef: effectiveTargetDocRef,
			document: {},
			documentModelName: targetDocumentModel,
			loadingState: "loaded"
		};
	}

	const linksById: Record<string, DocumentGraph.Link> = {};
	const linkIdsByDocId: Record<string, string[]> = {};

	const indexLink = (linkId: string, link: DocumentGraph.Link): void => {
		linksById[linkId] = link;

		for (const entity of link.linkRef.linkDescriptor.entities) {
			if (!entity.docRef) {
				continue;
			}

			const bucket = linkIdsByDocId[entity.docRef] ?? [];
			bucket.push(linkId);
			linkIdsByDocId[entity.docRef] = bucket;
		}
	};

	for (const linkId of reachableLinkIds) {
		const parentLink = parentDocumentGraph.links.byId[linkId];

		if (parentLink) {
			indexLink(linkId, parentLink);
		}
	}

	// The seed replaces the graph `initDataHolders` built, so the link it synthesized — recorded only in the
	// child's changelog — has to be put back, or the composed document has no repetition for the parent's data.
	for (const change of (yield* select(ChangelogSelectors.changelog(activityId)))?.changes ?? []) {
		if (Changelog.LinkAdded.isInstance(change) && change.inherited && !linksById[change.linkId]) {
			indexLink(change.linkId, { linkRef: change.linkRef });
		}
	}

	const documentGraph: DocumentGraph = {
		documents: { byDocRef },
		links: { byId: linksById, linkIdsByDocId },
		changelogIndex: changes.length
	};

	return { changes, documentGraph, thumbnails: parentThumbnails };
}

/** The child's declaration of what it needs — its Composed Document Model, or its UI models when it has none. */
function* resolveSeedScope(activityId: string, cdmName: string | undefined): SagaGenerator<SeedScopeHop[]> {
	if (cdmName) {
		const cdmModel = yield* select(ClientModelSelectors.modelByName(cdmName, Model.isDocumentModel));

		return cdmModel ? seedScopeFromCdm(cdmModel.content.modelRoot) : [];
	}

	const uiModels = yield* select(REModelSelectors.uiModels(activityId));

	return yield* select((state) =>
		seedScopeFromUiModels(
			uiModels.map(({ content }) => content),
			(name) => ClientModelSelectors.modelByName(name, isRelationshipModel)(state)
		)
	);
}
