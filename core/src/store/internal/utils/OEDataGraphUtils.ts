// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Relationship, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { JSONDocument, DataGraph as OEDataGraph } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { ChangelogSelectors } from "../selectors/changelog.js";
import type { DocumentGraph } from "../state.js";

/** Keys that make up an OE row's identity and are never taken from the Document Graph. */
const ROW_IDENTITY_KEYS = new Set(["id", "modelId", "linkId"]);

/**
 * The last merge per OE row: the same row meeting the same Document Graph document returns the same patched row,
 * so a table re-renders only the rows whose document changed (the DataTable re-renders a row when its object
 * changes). Without it every merge built a new row, as nested values of the two copies never compare equal.
 */
const patchedRows = new WeakMap<JSONDocument, { readonly latestDocument: object; readonly patched: JSONDocument }>();

/**
 * Centralized traversal/query/extension utilities for the experimental OE Link API.
 * @internal
 */
export namespace OEDataGraphUtils {
	export function findLinkEntry(
		oeDataGraph: OEDataGraph,
		params: {
			readonly relationshipName: string;
			readonly source: { readonly role: string; readonly docRef: string };
			readonly target: { readonly role: string; readonly docRef: string };
		}
	): [Relationship.LinkRef, JSONDocument | undefined] | [undefined, undefined] {
		const hit = OEDataGraph.findEntryByEntities({
			relationship: params.relationshipName,
			source: params.source,
			target: params.target
		})(oeDataGraph);

		if (!hit) {
			return [undefined, undefined];
		}

		const linkRef: Relationship.LinkRef = {
			id: hit.entry.linkId,
			linkDescriptor: {
				relationshipModel: params.relationshipName,
				entities: [
					{ role: params.source.role, docRef: params.source.docRef },
					{ role: params.target.role, docRef: params.target.docRef }
				]
			}
		};

		return [linkRef, findLinkDocument(oeDataGraph, hit.entry.linkId)];
	}

	/**
	 * Looks up a link entry by ID with a direct-lookup-first, fallback-scan strategy.
	 * The fallback scan handles exclude mode where OE indexes by the listed (target) entity.
	 * TODO: replace fallback scan once OE exposes a lens-based ID lookup API.
	 */
	export function findLinkEntryById(
		oeDataGraph: OEDataGraph,
		linkId: string,
		sourceRole: string,
		sourceDocRef: string,
		relationshipName: string,
		targetRole: string
	): [Relationship.LinkRef, JSONDocument | undefined] | [undefined, undefined] {
		// Direct lookup: works in normal mode where sourceDocRef is the OE index key.
		const directEntry =
			oeDataGraph.links?.linksBySourceId[sourceDocRef]?.[relationshipName]?.[targetRole]?.linkEntries?.[linkId];

		if (directEntry) {
			const linkRef: Relationship.LinkRef = {
				id: linkId,
				linkDescriptor: {
					relationshipModel: relationshipName,
					entities: [
						{ role: sourceRole, docRef: sourceDocRef },
						{ role: targetRole, docRef: directEntry.targetDocRef }
					]
				}
			};

			return [linkRef, oeDataGraph.links?.documentsById[directEntry.targetDocRef]];
		}

		// Fallback scan: handles exclude mode where the OE indexes by the target (listed) entity.
		const links = oeDataGraph.links;

		if (!links) {
			return [undefined, undefined];
		}

		for (const [candidateDocRef, relationships] of Object.entries(links.linksBySourceId)) {
			const linkEntry = relationships?.[relationshipName]?.[targetRole]?.linkEntries?.[linkId];

			if (!linkEntry) {
				continue;
			}

			const linkRef: Relationship.LinkRef = {
				id: linkId,
				linkDescriptor: {
					relationshipModel: relationshipName,
					entities: [
						{ role: sourceRole, docRef: sourceDocRef },
						{ role: targetRole, docRef: candidateDocRef }
					]
				}
			};

			return [linkRef, links.documentsById[linkEntry.targetDocRef]];
		}

		return [undefined, undefined];
	}

	export function findLinkDocument(oeDataGraph: OEDataGraph, linkId: string): JSONDocument | undefined {
		const links = oeDataGraph.links;

		if (!links) {
			return undefined;
		}

		for (const relationships of Object.values(links.linksBySourceId)) {
			for (const roles of Object.values(relationships ?? {})) {
				for (const slot of Object.values(roles ?? {})) {
					const linkEntry = slot?.linkEntries?.[linkId];

					if (linkEntry) {
						return links.documentsById[linkEntry.targetDocRef];
					}
				}
			}
		}

		return undefined;
	}

	export function patchLinks(
		oeDataGraph: OEDataGraph,
		addedLinks: readonly ChangelogSelectors.AddedLinkDetail[],
		targetRole: string,
		relationshipModel: RelationshipModel
	): OEDataGraph {
		if (addedLinks.length === 0) {
			return oeDataGraph;
		}

		const { linkDocumentModel } = relationshipModel.content;

		const targetEntityCharacteristics = relationshipModel.content.entityCharacteristics.find(
			(e) => e.role === targetRole
		);

		if (!targetEntityCharacteristics) {
			return oeDataGraph;
		}

		let dataGraph: OEDataGraph = oeDataGraph;
		const linkDocEntries: { docRef: string; document: JSONDocument }[] = [];

		for (const added of addedLinks) {
			const { linkDescriptor } = added.linkRef;

			const targetIndex = linkDescriptor.entities.findIndex((e) => e.role === targetRole);
			const targetEntity = linkDescriptor.entities[targetIndex];

			if (!targetEntity) {
				continue;
			}

			dataGraph = OEDataGraph.patchLinks(
				{
					sourceDocRef: targetEntity.docRef,
					relationship: linkDescriptor.relationshipModel,
					targetRole,
					type: "CHILD"
				},
				{
					linkId: added.linkId,
					targetDocRef: targetEntity.docRef,
					documentModelName: targetEntityCharacteristics.documentModel
				}
			)(dataGraph);

			if (added.linkDocument && linkDocumentModel) {
				// The consuming overview column may declare either participating role as its targetRole.
				for (const role of participatingRoles(linkDescriptor.entities)) {
					dataGraph = OEDataGraph.patchLinks(
						{
							sourceDocRef: targetEntity.docRef,
							relationship: linkDescriptor.relationshipModel,
							targetRole: role,
							type: "LINK"
						},
						{
							linkId: added.linkId,
							targetDocRef: added.linkId,
							documentModelName: linkDocumentModel
						}
					)(dataGraph);
				}

				linkDocEntries.push({ docRef: added.linkId, document: added.linkDocument as JSONDocument });
			}
		}

		if (linkDocEntries.length > 0) {
			dataGraph = OEDataGraph.patchLinkDocuments(linkDocEntries)(dataGraph);
		}

		return dataGraph;
	}

	function participatingRoles(entities: readonly { readonly role: string }[]): readonly string[] {
		return [...new Set(entities.map((e) => e.role).filter(Boolean))];
	}

	export function patchLinkDocuments(oeDataGraph: OEDataGraph, documentGraph: DocumentGraph): OEDataGraph {
		const entries: { docRef: string; document: JSONDocument }[] = [];

		for (const link of Object.values(documentGraph.links.byId)) {
			const { linkDocRef } = link;

			if (!linkDocRef) {
				continue;
			}

			const dgDoc = documentGraph.documents.byDocRef[linkDocRef];

			if (dgDoc?.loadingState !== "loaded") {
				continue;
			}

			// Cannot be type guarded because link document has different handling so it doesn't come with a default id & modelId prop
			const linkDocument = dgDoc.document as JSONDocument;
			entries.push({ docRef: linkDocRef, document: linkDocument });
			const linkId = link.linkRef.id;

			if (linkId !== linkDocRef) {
				entries.push({ docRef: linkId, document: linkDocument });
			}
		}

		if (entries.length === 0) {
			return oeDataGraph;
		}

		return OEDataGraph.patchLinkDocuments(entries)(oeDataGraph);
	}

	/**
	 * Merges the latest loaded Document Graph version of each row's document into the row, so edits not yet
	 * saved show immediately. The row identity (`id`, `modelId`, `linkId`) is kept. Rows without a loaded
	 * document stay as they are; returns the given graph when nothing changed.
	 */
	export function patchDocuments(oeDataGraph: OEDataGraph, documentGraph: DocumentGraph): OEDataGraph {
		let changed = false;
		const documents = oeDataGraph.documents.map(function patchRow(row) {
			if (!row) {
				return row;
			}

			const dgDocument = documentGraph.documents.byDocRef[row.id];

			if (dgDocument?.loadingState !== "loaded") {
				return row;
			}

			const patched = patchRowCached(row, dgDocument.document);

			if (patched !== row) {
				changed = true;
			}

			return patched;
		});

		return changed ? { ...oeDataGraph, documents } : oeDataGraph;
	}

	/**
	 * Puts rows not yet known to Data Services (drafting documents and links) in front of the loaded rows,
	 * in the given order. A row already present (same `id` and `linkId`) is replaced in place instead.
	 */
	export function prependDocuments(oeDataGraph: OEDataGraph, rows: readonly JSONDocument[]): OEDataGraph {
		if (rows.length === 0) {
			return oeDataGraph;
		}

		return OEDataGraph.patchDocuments(rows)(oeDataGraph);
	}

	/**
	 * Drops the rows whose key — the document id, or the link id in exclude mode — is in `removedKeys`.
	 * Rows without that key are kept; returns the given graph when nothing was dropped.
	 */
	export function removeDocuments(
		oeDataGraph: OEDataGraph,
		removedKeys: readonly string[],
		keyOf: "id" | "linkId"
	): OEDataGraph {
		if (removedKeys.length === 0) {
			return oeDataGraph;
		}

		const removed = new Set(removedKeys);
		const documents = oeDataGraph.documents.filter(function isNotRemoved(row) {
			const key = row?.[keyOf];

			return key === undefined || !removed.has(key);
		});

		return documents.length === oeDataGraph.documents.length ? oeDataGraph : { ...oeDataGraph, documents };
	}

	function patchRowCached(row: JSONDocument, latestDocument: object): JSONDocument {
		const cached = patchedRows.get(row);

		if (cached?.latestDocument === latestDocument) {
			return cached.patched;
		}

		const patched = mergeLatestDocument(row, latestDocument);
		patchedRows.set(row, { latestDocument, patched });

		return patched;
	}

	function mergeLatestDocument(row: JSONDocument, latestDocument: object): JSONDocument {
		const patched: { -readonly [K in keyof JSONDocument]?: JSONDocument[K] } = { ...row };
		let changed = false;

		for (const [key, value] of Object.entries(latestDocument)) {
			if (ROW_IDENTITY_KEYS.has(key)) {
				continue;
			}

			if (patched[key] !== value) {
				patched[key] = value;
				changed = true;
			}
		}

		return changed && JSONDocument.isInstance(patched) ? patched : row;
	}
}
