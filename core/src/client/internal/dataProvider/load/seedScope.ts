// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentGraph } from "../../../../store/index.js";
import {
	findDistinctTargetEntity,
	isRelationshipGroup,
	dmGroup2RelationshipGroupInfo
} from "../../../../store/index.js";

/**
 * One hop a child activity declared it needs: follow `relationship` from `sourceRole` to `targetRole`,
 * then continue with `children` from the document it lands on.
 * @internal
 */
export interface SeedScopeHop {
	readonly relationship: string;
	readonly sourceRole: string;
	readonly targetRole: string;
	readonly children: readonly SeedScopeHop[];
}

/** What a scope walk reached: documents to copy (link documents included) and the links between them. @internal */
export interface SeedSelection {
	readonly docRefs: ReadonlySet<string>;
	readonly linkIds: ReadonlySet<string>;
}

/**
 * Scope of a CDM activity: its relationship groups become hops, nested ones become their children.
 * Any other kind of group adds no level of its own.
 * @internal
 */
export function seedScopeFromCdm(rootGroup: DocumentModel.Group): SeedScopeHop[] {
	const hops: SeedScopeHop[] = [];

	for (const element of rootGroup.elements) {
		if (element.type !== "Group") {
			continue;
		}

		if (!isRelationshipGroup(element)) {
			hops.push(...seedScopeFromCdm(element));
			continue;
		}

		const { relationship, sourceRole, targetRole } = dmGroup2RelationshipGroupInfo(element);

		hops.push({ relationship, sourceRole, targetRole, children: seedScopeFromCdm(element) });
	}

	return hops;
}

/**
 * Scope of a non-CDM activity, read from its Relationship UI Models. A UI model names only the target
 * role; the source role is the relationship model's other one. Always one hop deep — clicking a row
 * opens a new activity instead of nesting.
 * @internal
 */
export function seedScopeFromUiModels(
	uiModels: ReadonlyArray<{ readonly relationshipName: string; readonly targetRole: string }>,
	relationshipModelByName: (name: string) => RelationshipModel | undefined
): SeedScopeHop[] {
	const hops: SeedScopeHop[] = [];

	for (const { relationshipName, targetRole } of uiModels) {
		const sourceRole = relationshipModelByName(relationshipName)?.content.entityCharacteristics.find(
			(characteristic) => characteristic.role !== targetRole
		)?.role;

		if (sourceRole) {
			hops.push({ relationship: relationshipName, sourceRole, targetRole, children: [] });
		}
	}

	return hops;
}

/**
 * Walks `scope` through the parent's Document Graph from `rootDocRef`, collecting only what the hops
 * name — the rest of the parent's graph is never looked up.
 *
 * `duplicateLinkId` names the opened link: a model declares only the relationship, so when several links
 * of it exist, only the click says which one.
 * @internal
 */
export function collectSeedSelection(
	documentGraph: DocumentGraph,
	rootDocRef: string,
	scope: readonly SeedScopeHop[],
	duplicateLinkId?: string
): SeedSelection {
	const docRefs = new Set<string>([rootDocRef]);
	const linkIds = new Set<string>();

	walk(rootDocRef, scope, true);

	return { docRefs, linkIds };

	function walk(currentDocRef: string, hops: readonly SeedScopeHop[], atRoot: boolean): void {
		for (const hop of hops) {
			for (const linkId of hopLinkIds(currentDocRef, hop, atRoot)) {
				const link = documentGraph.links.byId[linkId];
				// A self-referencing relationship has both ends on one document model; requiring two distinct
				// entities keeps the hop pointing the declared way.
				const target =
					link &&
					findDistinctTargetEntity(
						link.linkRef.linkDescriptor.entities,
						(entity) => entity.docRef === currentDocRef && entity.role === hop.sourceRole,
						(entity) => entity.role === hop.targetRole
					);

				if (!link || !target?.docRef) {
					continue;
				}

				linkIds.add(linkId);

				if (link.linkDocRef) {
					docRefs.add(link.linkDocRef);
				}

				docRefs.add(target.docRef);

				// No visited-set: recursion descends the finite scope tree, so it ends even on a cyclic graph.
				// Two hops may reach the same document with different `children` — skipping one loses its subtree.
				walk(target.docRef, hop.children, false);
			}
		}
	}

	/** The links at `currentDocRef` this hop may follow, narrowed to the opened one when duplicates exist. */
	function hopLinkIds(currentDocRef: string, hop: SeedScopeHop, atRoot: boolean): readonly string[] {
		const ofRelationship = (documentGraph.links.linkIdsByDocId[currentDocRef] ?? []).filter(
			(linkId) => documentGraph.links.byId[linkId]?.linkRef.linkDescriptor.relationshipModel === hop.relationship
		);

		return atRoot && duplicateLinkId && ofRelationship.includes(duplicateLinkId) ? [duplicateLinkId] : ofRelationship;
	}
}
