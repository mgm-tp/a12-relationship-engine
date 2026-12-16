// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import {
	type DocumentModel,
	DocumentServiceFactory,
	type EntityInstancePath
} from "@com.mgmtp.a12.kernel/kernel-md-facade";

/**
 * Computes the document instance path for the rows of a repeat element.
 *
 * Walks `modelPath` segment by segment against `context` (the current FE screen path)
 * and resolves each segment to an index: 0 for repeatable groups (the container), 1
 * for non-repeatable groups.
 *
 * @internal
 */
export function makeRowsPathForRepeat(
	documentModel: DocumentModel,
	modelPath: ModelPath,
	context: EntityInstancePath
): EntityInstancePath {
	const documentPath: EntityInstancePath = [];
	const maxPrefix = Math.min(modelPath.length, context.length);

	for (let i = 0; i < maxPrefix; i += 1) {
		if (modelPath[i]?.elementName !== context[i]?.elementName) {
			break;
		}

		documentPath.push(context[i] as EntityInstancePath[number]);
	}

	const modelSearchService = new DocumentServiceFactory().getDocumentModelSearchService(documentModel);

	for (const segment of modelPath.slice(documentPath.length)) {
		const modelPathToSegment = modelPath.slice(0, documentPath.length + 1);
		const modelElement = modelSearchService.getByPath(modelPathToSegment);
		const isRepeatable = modelElement?.type === "Group" && modelElement.repeatability > 1;
		const index = isRepeatable ? 0 : 1;
		documentPath.push({ ...segment, index });
	}

	return documentPath;
}

/**
 * Returns a copy of `baseRowsPath` with the last segment's index replaced by `rowIndex`.
 *
 * @internal
 */
export function applyRowIndex(baseRowsPath: EntityInstancePath, rowIndex: number): EntityInstancePath {
	return baseRowsPath.map((segment, index) =>
		index === baseRowsPath.length - 1 ? { ...segment, index: rowIndex } : segment
	) as EntityInstancePath;
}
