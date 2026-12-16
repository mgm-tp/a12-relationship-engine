// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { ChangelogSelectors } from "../../../../../store/index.js";

/**
 * The rows built per drafting document, keyed by row identity: the selectors rebuild their entries on every
 * changelog change, so a row is reused while its document and identity stay the same, and the DataTable
 * re-renders only changed rows. Several links to one target (exclude mode) share the document, hence the key.
 */
type DraftingSource =
	| ChangelogSelectors.DraftingDocumentEntry["document"]
	| ChangelogSelectors.DraftingLinkEntry["targetDocument"];

const draftingRows = new WeakMap<DraftingSource, Map<string, JSONDocument>>();

function cachedRow(document: DraftingSource, key: string, build: () => JSONDocument): JSONDocument {
	let rowsByKey = draftingRows.get(document);

	if (!rowsByKey) {
		rowsByKey = new Map();
		draftingRows.set(document, rowsByKey);
	}

	let row = rowsByKey.get(key);

	if (!row) {
		row = build();
		rowsByKey.set(key, row);
	}

	return row;
}

/**
 * Converts a `DraftingDocumentEntry` (locally created, not yet in DS) to an OE-compatible
 * `JSONDocument` that can be prepended to the link pane table data.
 * @internal
 */
export function toDraftingDocument(entry: ChangelogSelectors.DraftingDocumentEntry): JSONDocument {
	const key = `document|${entry.docRef}|${entry.documentModelName}|${entry.linkId ?? ""}`;

	return cachedRow(entry.document, key, function buildDraftingDocument() {
		return buildDocumentRow(entry);
	});
}

function buildDocumentRow(entry: ChangelogSelectors.DraftingDocumentEntry): JSONDocument {
	const doc = entry.document as Record<string, unknown>;
	const existingMeta = (doc["__meta"] ?? {}) as Record<string, unknown>;

	return {
		...doc,
		id: entry.docRef,
		modelId: entry.documentModelName,
		linkId: entry.linkId,
		__meta: {
			...existingMeta,
			docRef: entry.docRef,
			documentModelName: entry.documentModelName,
			__drafting: true
		}
	} satisfies JSONDocument;
}

/**
 * Converts a `DraftingLinkEntry` (link added in exclude mode with a target document snapshot)
 * to an OE-compatible `JSONDocument` for prepending to the link pane table data.
 * @internal
 */
export function toDraftingLink(entry: ChangelogSelectors.DraftingLinkEntry): JSONDocument {
	const key = `link|${entry.targetDocRef}|${entry.targetDocumentModelName}|${entry.linkId}`;

	return cachedRow(entry.targetDocument, key, function buildDraftingLink() {
		return buildLinkRow(entry);
	});
}

function buildLinkRow(entry: ChangelogSelectors.DraftingLinkEntry): JSONDocument {
	const doc = entry.targetDocument as Record<string, unknown>;
	const existingMeta = (doc["__meta"] ?? {}) as Record<string, unknown>;

	return {
		...doc,
		id: entry.targetDocRef,
		modelId: entry.targetDocumentModelName,
		linkId: entry.linkId,
		__meta: {
			...existingMeta,
			docRef: entry.targetDocRef,
			documentModelName: entry.targetDocumentModelName,
			__drafting: true,
			__draftingLink: true
		}
	} satisfies JSONDocument;
}
