// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";
import type { ValueChanged } from "@com.mgmtp.a12.formengine/formengine-core";
import type {
	DocumentModel,
	GroupInstance,
	EntityInstancePath,
	FieldInstanceValue
} from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { DocumentSelectors } from "../selectors/document.js";
import { DocumentGraph } from "../state.js";
import type { Changelog } from "../state.js";

import { DOCUMENT_SERVICE } from "./documentService.js";
import { DocumentUtils } from "./documentUtils.js";

/**
 * Turns SCDM computation results into changelog entries: values on the technical CDM root collapse
 * into one `cdmRootComputed` cache entry, values on a real document become a `docChanged`.
 *
 * The latter carry `computed: true`: real data that merges and persists, but that
 * `marksActivityDirty` ignores — a computation fires on load, before anyone edits anything.
 * @internal
 */
export function toComputedChanges(
	resolvedEntries: [ValueChanged, DocumentSelectors.DocumentResult][],
	updatedDocument: GroupInstance,
	isFullPass: boolean,
	documentModel: DocumentModel
): Changelog.Change[] {
	if (resolvedEntries.length === 0) {
		return [];
	}

	const nonRootChanges: Changelog.DocChanged[] = [];
	const rootDocPatches: Array<{ path: EntityInstancePath; value: FieldInstanceValue }> = [];
	let rootDocumentModelName: string | undefined;

	for (const [change, docRefResult] of resolvedEntries) {
		const rawValue = DOCUMENT_SERVICE.getAssignedObject(updatedDocument, change.path);
		const value = rawValue as FieldInstanceValue;

		if (docRefResult.docRef === DocumentGraph.ROOT_DOC_REF) {
			rootDocPatches.push({ path: DocumentPath.fromString(docRefResult.targetInstancePath), value });
			rootDocumentModelName ??= documentModel.header.id;
		} else {
			nonRootChanges.push({
				kind: "docChanged",
				docRef: docRefResult.docRef,
				documentModelName: docRefResult.documentModelName,
				path: DocumentPath.fromString(docRefResult.targetInstancePath),
				value,
				computed: true
			});
		}
	}

	const result: Changelog.Change[] = [...nonRootChanges];

	if (rootDocPatches.length > 0 && rootDocumentModelName) {
		const currentRootDocument = {};
		result.push(
			buildDocumentFromChangelogs(rootDocPatches, currentRootDocument, isFullPass, documentModel, rootDocumentModelName)
		);
	}

	return result;
}

function buildDocumentFromChangelogs(
	rootDocPatches: ReadonlyArray<{ readonly path: EntityInstancePath; readonly value: FieldInstanceValue }>,
	currentRootDocument: object | undefined,
	isFullPass: boolean,
	documentModel: DocumentModel,
	documentModelName: string
): Changelog.CdmRootComputed {
	const initialDocument: object = isFullPass ? {} : (currentRootDocument ?? {});

	const document = rootDocPatches.reduce<object>((accumulator, { path, value }) => {
		return DocumentUtils.setField(accumulator, path, value, documentModel);
	}, initialDocument);

	return { kind: "cdmRootComputed", document, documentModelName };
}
